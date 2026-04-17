package com.example.Plateforme.de.Recrutement.Service;

import com.example.Plateforme.de.Recrutement.model.*;
import com.example.Plateforme.de.Recrutement.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * MatchingIAService — Recommandations PROACTIVES candidats ↔ offres.
 *
 * DIFFÉRENCE AVEC ScoreCandidatureService :
 *   ScoreCandidature → score calculé APRÈS que le candidat postule
 *   MatchingIA       → recommandation calculée AVANT que le candidat postule
 *
 * 2 SENS :
 *   OFFRE_VERS_CANDIDAT  → "Quels candidats correspondent à cette offre ?"
 *                          Appelé par MatchingIAController (entreprise clique "Analyser")
 *                          Résultat visible dans TopCandidatsPanel (onglet "IA Matching")
 *
 *   CANDIDAT_VERS_OFFRE  → "Quelles offres correspondent à ce candidat ?"
 *                          Appelé en @Async à chaque nouvelle offre publiée
 *                          Résultat visible dans le dashboard candidat (offres recommandées)
 *
 * COMMENT L'IA COMPARE :
 *   Candidat.competences  vs  OffreEmploi.competencesRequises + description
 *   → score 0-100 + explication + compétences matchées/manquantes
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MatchingIAService {

    private final MatchingIARepository  matchingIARepository;
    private final CandidatRepository    candidatRepository;
    private final OffreEmploiRepository offreRepository;
    private final OpenRouterService     openRouterService;
    private final ObjectMapper          objectMapper;

    // Seuil minimum : on ne sauvegarde pas les matchings inutiles
    private static final double SEUIL_MIN = 35.0;

    // ══════════════════════════════════════════════════════
    //  1. OFFRE → CANDIDATS (sens entreprise)
    //  "Trouver les meilleurs candidats pour cette offre"
    //  Appelé depuis MatchingIAController quand l'entreprise clique "Analyser"
    // ══════════════════════════════════════════════════════

    @Transactional
    public List<MatchingIA> analyserCandidatsPourOffre(Long offreId) {

        OffreEmploi offre = offreRepository.findById(offreId)
                .orElseThrow(() -> new RuntimeException("Offre introuvable: " + offreId));

        if (!"ouverte".equals(offre.getStatut())) {
            log.warn("⚠️ Offre {} non ouverte — matching ignoré", offreId);
            return List.of();
        }

        List<Candidat> candidats = candidatRepository.findAll();
        if (candidats.isEmpty()) return List.of();

        String offreTexte = buildOffreTexte(offre);
        List<MatchingIA> resultats = new ArrayList<>();

        log.info("🔍 Analyse OFFRE#{} → {} candidats", offreId, candidats.size());

        for (Candidat candidat : candidats) {
            // Ignorer les candidats sans compétences renseignées
            if (candidat.getCompetences() == null || candidat.getCompetences().isBlank()) continue;

            try {
                MatchingIA m = analyserPaire(candidat, offre, offreTexte, "OFFRE_VERS_CANDIDAT");
                if (m != null) resultats.add(m);
            } catch (Exception e) {
                log.warn("⚠️ Erreur matching candidat#{}/offre#{}: {}", candidat.getId(), offreId, e.getMessage());
            }
        }

        resultats.sort(Comparator.comparingDouble(MatchingIA::getScoreMatching).reversed());
        log.info("✅ {} matchings OFFRE#{} sauvegardés", resultats.size(), offreId);
        return resultats;
    }

    // ══════════════════════════════════════════════════════
    //  2. CANDIDAT → OFFRES (sens candidat)
    //  "Trouver les offres qui correspondent à ce candidat"
    //  Appelé en @Async depuis OffreEmploiService quand une offre est publiée
    // ══════════════════════════════════════════════════════

    @Async
    @Transactional
    public void analyserOffresPourCandidat(Long candidatId) {

        Candidat candidat = candidatRepository.findById(candidatId).orElse(null);
        if (candidat == null || candidat.getCompetences() == null || candidat.getCompetences().isBlank()) {
            return;
        }

        List<OffreEmploi> offresOuvertes = offreRepository.findByStatut("ouverte");
        if (offresOuvertes.isEmpty()) return;

        log.info("🔍 Analyse CANDIDAT#{} → {} offres ouvertes", candidatId, offresOuvertes.size());

        for (OffreEmploi offre : offresOuvertes) {
            try {
                String offreTexte = buildOffreTexte(offre);
                analyserPaire(candidat, offre, offreTexte, "CANDIDAT_VERS_OFFRE");
            } catch (Exception e) {
                log.warn("⚠️ Erreur matching candidat#{}/offre#{}: {}", candidatId, offre.getId(), e.getMessage());
            }
        }
    }

    // ══════════════════════════════════════════════════════
    //  LECTURE — pour les controllers
    // ══════════════════════════════════════════════════════

    /** Recommandations pour un candidat (offres recommandées non expirées) */
    public List<MatchingIA> getRecommandationsPourCandidat(Long candidatId) {
        return matchingIARepository.findRecommandationsPourCandidat(candidatId, LocalDateTime.now());
    }

    /** Candidats recommandés pour une offre (pour le panneau entreprise) */
    public List<MatchingIA> getCandidatsRecommandésPourOffre(Long offreId) {
        return matchingIARepository.findCandidatsRecommandésPourOffre(offreId, LocalDateTime.now());
    }

    /** Top N candidats pour une offre */
    public List<MatchingIA> getTopCandidatsPourOffre(Long offreId, int n) {
        return matchingIARepository.findTopNCandidatsPourOffre(offreId, LocalDateTime.now(), n);
    }

    /** Marquer une recommandation comme vue */
    @Transactional
    public void marquerCommeVue(Long matchingId) {
        matchingIARepository.findById(matchingId).ifPresent(m -> {
            m.setVue(true);
            matchingIARepository.save(m);
        });
    }

    /** Ignorer une recommandation (ne plus l'afficher au candidat) */
    @Transactional
    public void ignorerRecommandation(Long matchingId) {
        matchingIARepository.ignorerRecommandation(matchingId);
    }

    /** Marquer dejaPostule=true quand un candidat postule effectivement */
    @Transactional
    public void marquerCommePostule(Long candidatId, Long offreId) {
        matchingIARepository.marquerCommePostule(candidatId, offreId);
    }

    /** Nettoyer les matchings expirés (à appeler depuis un @Scheduled job) */
    @Transactional
    public void nettoyerExpires() {
        matchingIARepository.supprimerMatchingsExpires(LocalDateTime.now());
        log.info("✅ Matchings expirés nettoyés");
    }

    // ══════════════════════════════════════════════════════
    //  CŒUR : analyser une paire candidat ↔ offre
    // ══════════════════════════════════════════════════════

    /**
     * Analyse IA d'une paire et sauvegarde le résultat.
     * Évite les doublons : si un matching existe déjà pour cette paire, on le met à jour.
     */
    private MatchingIA analyserPaire(Candidat candidat, OffreEmploi offre,
                                     String offreTexte, String typeReco) {

        String candidatTexte = buildCandidatTexte(candidat);

        // Prompt spécifique au matching proactif
        String prompt = buildPromptMatching(candidatTexte, offreTexte, offre.getCompetencesRequises());

        Map<String, Object> aiResult;
        try {
            aiResult = openRouterService.analyzeMatching(candidatTexte, offreTexte);
        } catch (Exception e) {
            log.warn("⚠️ IA échouée paire candidat#{}/offre#{}: {}", candidat.getId(), offre.getId(), e.getMessage());
            return null;
        }

        double score = extraireScore(aiResult);

        // Ignorer les matchings trop faibles
        if (score < SEUIL_MIN) {
            log.debug("Score {} trop faible (seuil {}%) — ignoré", score, SEUIL_MIN);
            return null;
        }

        String explication         = extraireFeedback(aiResult);
        String competMatcheesJson  = toJson(aiResult.get("points_forts"));
        String competManqJson      = toJson(aiResult.get("competences_manquantes"));

        // Vérifier si un matching existe déjà pour cette paire
        Optional<MatchingIA> existing = matchingIARepository
                .findByCandidatIdAndOffreIdAndTypeRecommandation(candidat.getId(), offre.getId(), typeReco);

        MatchingIA matching;
        if (existing.isPresent()) {
            // Mettre à jour l'existant
            matching = existing.get();
            matching.setScoreMatching(score);
            matching.setExplication(explication);
            matching.setCompetencesMatchees(competMatcheesJson);
            matching.setCompetencesManquantes(competManqJson);
            matching.setDateExpiration(LocalDateTime.now().plusDays(7));
            matching.setVue(false); // Remettre à non-vu car recalculé
        } else {
            // Créer un nouveau matching
            matching = MatchingIA.builder()
                    .candidat(candidat)
                    .offre(offre)
                    .scoreMatching(score)
                    .typeRecommandation(typeReco)
                    .explication(explication)
                    .competencesMatchees(competMatcheesJson)
                    .competencesManquantes(competManqJson)
                    .modeleIa(openRouterService.getModelName())
                    .dejaPostule(false)
                    .vue(false)
                    .ignoree(false)
                    .build();
        }

        return matchingIARepository.save(matching);
    }

    // ══════════════════════════════════════════════════════
    //  HELPERS PRIVÉS
    // ══════════════════════════════════════════════════════

    private String buildCandidatTexte(Candidat c) {
        StringBuilder sb = new StringBuilder();
        if (c.getNom()         != null) sb.append("Nom: ").append(c.getNom()).append("\n");
        if (c.getPrenom()      != null) sb.append("Prénom: ").append(c.getPrenom()).append("\n");
        if (c.getVille()       != null) sb.append("Ville: ").append(c.getVille()).append("\n");
        if (c.getNationalite() != null) sb.append("Nationalité: ").append(c.getNationalite()).append("\n");
        if (c.getCompetences() != null) sb.append("Compétences: ").append(c.getCompetences()).append("\n");
        return sb.toString().trim();
    }

    private String buildOffreTexte(OffreEmploi o) {
        StringBuilder sb = new StringBuilder();
        if (o.getTitre()               != null) sb.append("Titre: ").append(o.getTitre()).append("\n");
        if (o.getDescription()         != null) sb.append("Description: ").append(o.getDescription()).append("\n");
        if (o.getCompetencesRequises() != null) sb.append("Compétences requises: ").append(o.getCompetencesRequises()).append("\n");
        if (o.getLocalisation()        != null) sb.append("Lieu: ").append(o.getLocalisation()).append("\n");
        return sb.toString().trim();
    }

    private String buildPromptMatching(String candidat, String offre, String competRequises) {
        // On réutilise analyzeMatching qui a déjà le bon prompt
        // Ce prompt est passé directement à OpenRouterService
        return candidat; // analyzeMatching prend cvText + offreText séparément
    }

    private double extraireScore(Map<String, Object> ai) {
        Object raw = ai.getOrDefault("score_matching", ai.getOrDefault("score", 0.0));
        if (raw instanceof Number) return Math.min(100.0, Math.max(0.0, ((Number) raw).doubleValue()));
        try { return Double.parseDouble(raw.toString()); } catch (Exception e) { return 0.0; }
    }

    private String extraireFeedback(Map<String, Object> ai) {
        for (String key : List.of("conseil", "resume_matching", "feedback")) {
            Object v = ai.get(key);
            if (v != null && !v.toString().isBlank()) return v.toString();
        }
        return "";
    }

    private String toJson(Object obj) {
        if (obj == null) return "[]";
        try { return objectMapper.writeValueAsString(obj); } catch (Exception e) { return "[]"; }
    }
}