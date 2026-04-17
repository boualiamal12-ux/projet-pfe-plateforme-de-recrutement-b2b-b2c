package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.Service.CandidatureService;
import com.example.Plateforme.de.Recrutement.Service.DemandevisaService;
import com.example.Plateforme.de.Recrutement.Service.NotificationService;
import com.example.Plateforme.de.Recrutement.model.Candidat;
import com.example.Plateforme.de.Recrutement.model.Demandevisa;
import com.example.Plateforme.de.Recrutement.repository.CandidatRepository;
import com.example.Plateforme.de.Recrutement.repository.CandidatureRepository;
import com.example.Plateforme.de.Recrutement.repository.CVRepository;
import com.example.Plateforme.de.Recrutement.repository.EntrepriseRepository;
import com.example.Plateforme.de.Recrutement.repository.OffreEmploiRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.*;

@Slf4j
@AllArgsConstructor
@RestController
@RequestMapping("/api/candidatures")
@CrossOrigin(origins = "http://localhost:3000")
public class CandidatureController {

    private final CandidatureService    candidatureService;
    private final CandidatureRepository candidatureRepository;
    private final CVRepository          cvRepository;
    private final DemandevisaService    demandevisaService;
    private final CandidatRepository    candidatRepository;
    private final EntrepriseRepository  entrepriseRepository;
    private final NotificationService   notificationService;
    private final OffreEmploiRepository offreEmploiRepository; // ✅ FIX: champ manquant ajouté

    // ── POST postuler ──
    @PostMapping(consumes = "multipart/form-data")
    public ResponseEntity<?> postuler(
            @RequestParam Long candidatId,
            @RequestParam Long offreId,
            @RequestParam(required = false) String lettreMotivation,
            @RequestParam("cv") MultipartFile cvFile) {
        try {
            Object candidature = candidatureService.postuler(candidatId, offreId, lettreMotivation, cvFile);

            String titreOffreFinal      = "cette offre";
            String nomEntrepriseFinal   = "";
            Long   entrepriseUserIdFinal = null;

            Optional<com.example.Plateforme.de.Recrutement.model.OffreEmploi> offreOpt =
                    offreEmploiRepository.findById(offreId);
            if (offreOpt.isPresent()) {
                com.example.Plateforme.de.Recrutement.model.OffreEmploi offre = offreOpt.get();
                if (offre.getTitre()         != null) titreOffreFinal   = offre.getTitre();
                if (offre.getNomEntreprise() != null) nomEntrepriseFinal = offre.getNomEntreprise();
                if (offre.getEntrepriseId()  != null) {
                    entrepriseUserIdFinal = entrepriseRepository.findById(offre.getEntrepriseId())
                            .map(ent -> ent.getUser() != null ? ent.getUser().getId() : null)
                            .orElse(null);
                }
            }

            final String titreOffre      = titreOffreFinal;
            final String nomEntreprise   = nomEntrepriseFinal;
            final Long   entrepriseUserId = entrepriseUserIdFinal;

            // ✅ NOTIFICATION candidat — confirmation dépôt de candidature
            try {
                Long candidatUserId = candidatRepository.findById(candidatId)
                        .map(c -> c.getUser() != null ? c.getUser().getId() : null)
                        .orElse(null);

                if (candidatUserId != null) {
                    String msgCandidat = String.format(
                            "📤 Votre candidature pour \"%s\"%s a bien été envoyée. Vous serez notifié(e) dès qu'elle sera traitée.",
                            titreOffre,
                            nomEntreprise.isBlank() ? "" : " chez " + nomEntreprise
                    );
                    notificationService.creerNotification(candidatUserId, msgCandidat, "NOUVELLE_CANDIDATURE");
                }
            } catch (Exception notifCandidatEx) {
                log.warn("⚠️ Notification candidat échouée (non bloquant): {}", notifCandidatEx.getMessage());
            }

            // ✅ NOTIFICATION entreprise — nouvelle candidature reçue
            try {
                Map<String, Object> cMap = objectToMap(candidature);
                Long   candidatureId = cMap.get("id") != null ? Long.valueOf(cMap.get("id").toString()) : null;
                String candidatNom   = "";

                Optional<Candidat> candidatOpt = candidatRepository.findById(candidatId);
                if (candidatOpt.isPresent()) {
                    Candidat c = candidatOpt.get();
                    candidatNom = ((c.getPrenom() != null ? c.getPrenom() : "") + " "
                            + (c.getNom() != null ? c.getNom() : "")).trim();
                }

                notificationService.notifierEntreprise(
                        entrepriseUserId,
                        candidatureId,
                        candidatNom,
                        titreOffre
                );
            } catch (Exception notifEx) {
                log.warn("⚠️ Notification entreprise échouée (non bloquant): {}", notifEx.getMessage());
            }

            return ResponseEntity.ok(candidature);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private Object getOffreInfo(Long offreId) {
        try {
            return candidatureRepository.findFirstByOffreId(offreId)
                    .map(c -> {
                        Map<String, Object> m = new HashMap<>();
                        if (c.getOffre() != null) {
                            m.put("titre",        c.getOffre().getTitre());
                            m.put("entrepriseId", c.getOffre().getEntrepriseId());
                        }
                        return (Object) m;
                    })
                    .orElseGet(() -> {
                        Map<String, Object> m = new HashMap<>();
                        m.put("titre", "une offre");
                        return m;
                    });
        } catch (Exception e) {
            log.warn("⚠️ getOffreInfo offreId={}: {}", offreId, e.getMessage());
            return new HashMap<>();
        }
    }

    // ── GET candidatures d'un candidat ──
    @GetMapping("/candidat/{candidatId}")
    public ResponseEntity<?> getMesCandidatures(@PathVariable Long candidatId) {
        return ResponseEntity.ok(candidatureService.getMesCandidatures(candidatId));
    }

    // ── GET candidatures par offre (pour l'entreprise) ──
    @GetMapping("/entreprise/{offreId}")
    public ResponseEntity<?> getByOffre(@PathVariable Long offreId) {
        try {
            List<?> candidatures = candidatureService.getCandidaturesByEntreprise(offreId);
            List<Map<String, Object>> enriched = new ArrayList<>();
            for (Object cObj : candidatures) {
                @SuppressWarnings("unchecked")
                Map<String, Object> cMap = objectToMap(cObj);
                Object candidatIdObj = cMap.get("candidatId");
                if (candidatIdObj != null) {
                    try {
                        Long candidatId = Long.valueOf(candidatIdObj.toString());
                        Optional<Candidat> candidatOpt = candidatRepository.findById(candidatId);
                        if (candidatOpt.isPresent()) {
                            Candidat candidat = candidatOpt.get();
                            cMap.put("candidatPrenom", candidat.getPrenom() != null ? candidat.getPrenom() : "");
                            cMap.put("candidatNom",    candidat.getNom()    != null ? candidat.getNom()    : "");
                            String email = "";
                            try {
                                if (candidat.getUser() != null && candidat.getUser().getEmail() != null)
                                    email = candidat.getUser().getEmail();
                            } catch (Exception ignored) {}
                            cMap.put("candidatEmail", email);
                        }
                    } catch (Exception e) {
                        log.warn("⚠️ Candidat #{} introuvable: {}", candidatIdObj, e.getMessage());
                    }
                }
                enriched.add(cMap);
            }
            return ResponseEntity.ok(enriched);
        } catch (Exception e) {
            log.error("❌ Erreur getByOffre #{}: {}", offreId, e.getMessage());
            return ResponseEntity.ok(candidatureService.getCandidaturesByEntreprise(offreId));
        }
    }

    // ── PUT changer statut candidature ──
    @PutMapping("/{id}/statut")
    public ResponseEntity<?> updateStatut(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return candidatureService.updateStatut(id, body.get("statut"));
    }

    @PostMapping("/{id}/visa")
    public ResponseEntity<?> creerVisa(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {  // ✅ BUG 1 FIX : Object pas String

        try {
            return candidatureRepository.findById(id).map(c -> {
                try {
                    // ✅ BUG 2 FIX : récupérer candidatId de façon sûre
                    Long candidatId = null;
                    try {
                        if (c.getCandidat() != null) {
                            candidatId = c.getCandidat().getId();
                        }
                    } catch (Exception e) {
                        // lazy init exception possible → fallback sur getCandidatId()
                        candidatId = c.getCandidatId();
                    }

                    if (candidatId == null) {
                        return ResponseEntity.badRequest()
                                .body(Map.of("error", "Candidat introuvable sur cette candidature (id=" + id + ")"));
                    }

                    Demandevisa visa = new Demandevisa();

                    // Lier la candidature (pour suivi via /visa/candidature/{id})
                    visa.setCandidatureId(c.getId());

                    // Lier le candidat (FK non-nullable)
                    visa.setCandidatId(candidatId);

                    // Champs principaux depuis le body
                    visa.setPays(body.getOrDefault("pays", "").toString());
                    visa.setTypeVisa(body.getOrDefault("typeVisa", "Visa Travail").toString());

                    Object dateDeb = body.get("dateDebut");
                    if (dateDeb != null && !dateDeb.toString().isBlank()) {
                        try {
                            visa.setDateDebut(LocalDate.parse(dateDeb.toString()));
                        } catch (Exception ignored) {}
                    }

                    visa.setStatut("EN_COURS");

                    // Infos dénormalisées pour affichage rapide
                    try {
                        if (c.getCandidat() != null) {
                            String prenom = c.getCandidat().getPrenom() != null ? c.getCandidat().getPrenom() : "";
                            String nom    = c.getCandidat().getNom()    != null ? c.getCandidat().getNom()    : "";
                            String full   = (prenom + " " + nom).trim();
                            visa.setCandidatNom(full.isBlank() ? null : full);
                        }
                        if (c.getOffre() != null) {
                            visa.setCandidatPoste(c.getOffre().getTitre());
                        }
                    } catch (Exception ignored) {}

                    // ✅ BUG 1 FIX : lire documentsRequis comme List<String>
                    Object docsObj = body.get("documentsRequis");
                    if (docsObj instanceof List<?> docsList) {
                        List<String> docs = docsList.stream()
                                .filter(d -> d != null)
                                .map(Object::toString)
                                .toList();
                        visa.setDocumentsRequis(docs);
                    }

                    // Note entreprise (optionnel)
                    Object note = body.get("noteEntreprise");
                    if (note != null && !note.toString().isBlank()) {
                        visa.setNoteEntreprise(note.toString());
                    }

                    return ResponseEntity.ok(demandevisaService.createDemande(visa));

                } catch (Exception ex) {
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "Erreur création visa : " + ex.getMessage()));
                }
            }).orElse(ResponseEntity.status(404).body(Map.of("error", "Candidature #" + id + " introuvable")));

        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }
    // ── GET télécharger le CV d'une candidature ──
    @GetMapping("/{id}/cv")
    public ResponseEntity<?> downloadCv(@PathVariable Long id) {
        return candidatureRepository.findById(id).map(c -> {
            if (c.getCvId() == null) return ResponseEntity.notFound().build();
            return cvRepository.findById(c.getCvId()).map(cv -> {
                try {
                    Path path = Paths.get(cv.getUrl());

                    if (!Files.exists(path)) {
                        String fileName = Paths.get(cv.getUrl()).getFileName().toString();
                        path = Paths.get("uploads/cv/", fileName);
                    }

                    if (!Files.exists(path)) {
                        String url = cv.getUrl().replace("\\", "/");
                        String fileName = url.contains("/") ? url.substring(url.lastIndexOf("/") + 1) : url;
                        path = Paths.get("uploads/cv/", fileName);
                    }

                    if (!Files.exists(path)) {
                        log.error("❌ CV introuvable — url={}", cv.getUrl());
                        return ResponseEntity.notFound().build();
                    }

                    byte[] bytes = Files.readAllBytes(path);
                    String nom = cv.getNom() != null ? cv.getNom() : "cv.pdf";

                    String contentType = "application/pdf";
                    if (nom.toLowerCase().endsWith(".doc"))
                        contentType = "application/msword";
                    else if (nom.toLowerCase().endsWith(".docx"))
                        contentType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

                    log.info("✅ CV téléchargé — id={} fichier={} taille={}o", id, nom, bytes.length);

                    return ResponseEntity.ok()
                            .header("Content-Disposition", "attachment; filename=\"" + nom + "\"")
                            .header("Access-Control-Expose-Headers", "Content-Disposition")
                            .contentType(MediaType.parseMediaType(contentType))
                            .body(bytes);

                } catch (Exception e) {
                    log.error("❌ Erreur lecture CV id={}: {}", id, e.getMessage());
                    return ResponseEntity.internalServerError().build();
                }
            }).orElse(ResponseEntity.notFound().build());
        }).orElse(ResponseEntity.notFound().build());
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> objectToMap(Object obj) {
        if (obj instanceof Map) return new HashMap<>((Map<String, Object>) obj);
        try {
            ObjectMapper mapper = new ObjectMapper();
            mapper.registerModule(new JavaTimeModule());
            mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
            return mapper.readValue(mapper.writeValueAsString(obj), Map.class);
        } catch (Exception e) {
            log.error("❌ objectToMap error: {}", e.getMessage());
            return new HashMap<>();
        }
    }
}