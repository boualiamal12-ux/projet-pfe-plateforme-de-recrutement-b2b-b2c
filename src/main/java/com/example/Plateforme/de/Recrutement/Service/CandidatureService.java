package com.example.Plateforme.de.Recrutement.Service;

import com.example.Plateforme.de.Recrutement.model.*;
import com.example.Plateforme.de.Recrutement.repository.*;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@AllArgsConstructor
@Service
public class CandidatureService {

    private final CandidatureRepository candidatureRepository;
    private final CVRepository cvRepository;
    private final OffreEmploiRepository offreRepository;
    private final EmailService emailService;
    private final UserRepository userRepository;
    private final CandidatRepository candidatRepository;
    private final FileRepository fileRepository;
    private final OpenRouterService openRouterService;
    private final DemandevisaService demandevisaService;
    private final NotificationService notificationService;
    private final ScoreCandidatureService scoreCandidatureService; // ✅ Injecté via @AllArgsConstructor

    private static final String UPLOAD_DIR = "uploads/cv/";

    // --- 1. POSTULER (AVEC ANALYSE IA ET SCORE DÉTAILLÉ) ---
    @Transactional
    public Candidature postuler(Long candidatId, Long offreId, String lettre, MultipartFile file) throws IOException {

        // Vérification existence candidat
        if (!candidatRepository.existsById(candidatId)) {
            log.error("❌ Erreur FK: Candidat ID {} introuvable.", candidatId);
            throw new RuntimeException("Profil candidat inexistant. Veuillez compléter votre profil avant de postuler.");
        }

        // Vérification existence offre
        OffreEmploi offre = offreRepository.findById(offreId)
                .orElseThrow(() -> new RuntimeException("Offre d'emploi introuvable !"));

        // Vérification doublon
        if (candidatureRepository.existsByOffreIdAndCandidatId(offreId, candidatId)) {
            throw new RuntimeException("Vous avez déjà postulé à cette offre !");
        }

        // Sauvegarde physique du CV
        // FIX : getOriginalFilename() peut retourner null OU "" selon le navigateur
        String originalName = (file.getOriginalFilename() != null && !file.getOriginalFilename().isBlank())
                ? file.getOriginalFilename().trim() : "cv.pdf";
        String extension = originalName.contains(".") ? originalName.substring(originalName.lastIndexOf(".")) : ".pdf";
        String fileName = UUID.randomUUID() + extension;

        Path uploadPath = Paths.get(UPLOAD_DIR);
        if (!Files.exists(uploadPath)) Files.createDirectories(uploadPath);
        Path savedPath = uploadPath.resolve(fileName);
        Files.copy(file.getInputStream(), savedPath, StandardCopyOption.REPLACE_EXISTING);

        String absolutePath = savedPath.toAbsolutePath().toString();

        // Création de l'entité File
        File cvFile = File.builder()
                .nomFichier(originalName)
                .nomStockage(fileName)
                .url(absolutePath)
                .typeFichier("CV")
                .tailleFichier(file.getSize())
                .contentType(file.getContentType())
                .dateDepot(LocalDateTime.now())
                .build();

        File savedFile = fileRepository.save(cvFile);

        // Création du CV lié
        CV cv = new CV();
        cv.setCandidatId(candidatId);
        cv.setFile(savedFile);
        CV savedCv = cvRepository.save(cv);

        // Extraction texte & Analyse IA Initiale
        String cvText = extractTextFromPdf(absolutePath);
        double initialScore = 0.0;
        String aiFeedback = "Analyse en cours...";

        try {
            String jobDesc = (offre.getDescription() != null && !offre.getDescription().isBlank())
                    ? offre.getDescription() : offre.getTitre();

            Map<String, Object> aiResult = openRouterService.analyzeMatching(cvText, jobDesc);
            initialScore = extractScore(aiResult);
            aiFeedback = extractFeedback(aiResult);
        } catch (Exception e) {
            log.warn("⚠️ Analyse IA préliminaire échouée : {}", e.getMessage());
        }

        // Création de la candidature
        Candidature candidature = new Candidature();
        candidature.setCandidatId(candidatId);
        candidature.setOffreId(offreId);
        candidature.setCvId(savedCv.getId());
        candidature.setLettreMotivation(lettre);
        candidature.setStatut("EN_ATTENTE");
        candidature.setScore(initialScore);
        candidature.setAiFeedback(aiFeedback);
        candidature.setDateEnvoi(LocalDate.now());

        Candidature savedCandidature = candidatureRepository.save(candidature);

        // ✅ SAUVEGARDE DU SCORE DÉTAILLÉ (PATCH)
        try {
            scoreCandidatureService.calculerEtSauvegarderScore(savedCandidature, cvText);
        } catch (Exception e) {
            log.warn("⚠️ ScoreCandidatureService échoué (non bloquant): {}", e.getMessage());
        }

        return savedCandidature;
    }

    // --- 2. UPDATE STATUT + EMAIL ---
    public ResponseEntity<?> updateStatut(Long id, String statut) {
        return candidatureRepository.findById(id).map(c -> {
            c.setStatut(statut);
            candidatureRepository.save(c);

            if ("ACCEPTEE".equals(statut)) {
                envoyerEmailAcceptation(c);
            }

            return ResponseEntity.ok(Map.of("message", "Statut mis à jour", "statut", statut));
        }).orElse(ResponseEntity.notFound().build());
    }

    private void envoyerEmailAcceptation(Candidature c) {
        try {
            String offreTitre = offreRepository.findById(c.getOffreId())
                    .map(OffreEmploi::getTitre).orElse("un poste");

            candidatRepository.findById(c.getCandidatId()).ifPresent(candidat -> {
                if (candidat.getUser() != null) {
                    String prenom = candidat.getPrenom() != null ? candidat.getPrenom() : "Candidat";
                    String html = getTemplateEmail(offreTitre, prenom);
                    emailService.sendHtmlEmail(
                            candidat.getUser().getEmail(),
                            "🎉 Votre candidature a été acceptée — RecruitPro",
                            html
                    );
                }
            });
        } catch (Exception e) {
            log.error("❌ Erreur email acceptation: {}", e.getMessage());
        }
    }

    // --- 3. GESTION VISA ---
    @Transactional
    public Demandevisa createVisaForCandidature(Long candidatureId, Map<String, Object> body) {
        Candidature candidature = candidatureRepository.findById(candidatureId)
                .orElseThrow(() -> new RuntimeException("Candidature introuvable"));

        String pays = getString(body, "pays", "À définir");
        String typeVisa = getString(body, "typeVisa", "Visa Travail");
        String dateDebutStr = getString(body, "dateDebut", null);

        // Documents personnalisés
        List<String> docsRequis = new ArrayList<>();
        Object docsRaw = body.get("documentsRequis");
        if (docsRaw instanceof List<?> list) {
            list.forEach(item -> {
                if (item instanceof String s) docsRequis.add(s);
                else if (item instanceof Map<?,?> m && m.get("nomDocument") != null) {
                    docsRequis.add(m.get("nomDocument").toString());
                }
            });
        }

        Demandevisa demande = new Demandevisa();
        demande.setCandidature(candidature);
        demande.setCandidatId(candidature.getCandidatId());
        demande.setPays(pays);
        demande.setTypeVisa(typeVisa);
        demande.setDateDebut(dateDebutStr != null ? LocalDate.parse(dateDebutStr) : LocalDate.now());

        Demandevisa saved = demandevisaService.createDemandeWithDocs(demande, docsRequis);

        // Notifications
        candidatRepository.findById(candidature.getCandidatId()).ifPresent(candidat -> {
            if (candidat.getUser() != null) {
                notificationService.notifierCandidatVisaCreee(
                        candidat.getUser().getId(),
                        saved.getId(),
                        typeVisa,
                        pays,
                        docsRequis.size()
                );

                try {
                    String emailBody = buildVisaEmailHtml(candidat.getPrenom(), typeVisa, pays, docsRequis);
                    emailService.sendHtmlEmail(candidat.getUser().getEmail(), "✈️ Dossier visa : " + pays, emailBody);
                } catch (Exception e) { log.warn("Email visa échoué"); }
            }
        });

        return saved;
    }

    // --- HELPERS ---
    private String extractTextFromPdf(String pdfPath) {
        try (PDDocument document = Loader.loadPDF(new java.io.File(pdfPath))) {
            return new PDFTextStripper().getText(document);
        } catch (Exception e) {
            return "Contenu PDF illisible.";
        }
    }

    private double extractScore(Map<String, Object> aiResult) {
        Object raw = aiResult.getOrDefault("score_matching", aiResult.getOrDefault("score", 0.0));
        if (raw instanceof Number n) return n.doubleValue();
        try { return Double.parseDouble(raw.toString()); } catch (Exception e) { return 0.0; }
    }

    private String extractFeedback(Map<String, Object> aiResult) {
        return aiResult.getOrDefault("conseil", aiResult.getOrDefault("feedback", "Analyse terminée.")).toString();
    }

    private String getString(Map<String, Object> map, String key, String def) {
        Object v = map.get(key);
        return (v != null && !v.toString().isBlank()) ? v.toString() : def;
    }

    private String getTemplateEmail(String titre, String prenom) {
        return """
            <div style="font-family:Arial;max-width:540px;margin:0 auto;padding:20px;">
                <h2>Félicitations %s !</h2>
                <p>Votre candidature pour le poste <strong>%s</strong> a été acceptée.</p>
                <a href="http://localhost:3000/dashboard">Voir mon espace</a>
            </div>
            """.formatted(prenom, titre);
    }

    private String buildVisaEmailHtml(String prenom, String type, String pays, List<String> docs) {
        StringBuilder sb = new StringBuilder("<ul>");
        docs.forEach(d -> sb.append("<li>").append(d).append("</li>"));
        sb.append("</ul>");
        return "<h3>Bonjour %s, un dossier visa (%s) est ouvert pour %s.</h3> Documents : %s"
                .formatted(prenom, type, pays, sb.toString());
    }

    public List<Candidature> getMesCandidatures(Long candidatId) {
        return candidatureRepository.findByCandidatId(candidatId);
    }

    public List<Candidature> getCandidaturesByEntreprise(Long offreId) {
        return candidatureRepository.findByOffreId(offreId);
    }
}