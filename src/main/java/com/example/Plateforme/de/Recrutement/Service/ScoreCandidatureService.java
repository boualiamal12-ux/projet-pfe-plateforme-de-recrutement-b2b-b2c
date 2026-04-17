package com.example.Plateforme.de.Recrutement.Service;

import com.example.Plateforme.de.Recrutement.model.*;
import com.example.Plateforme.de.Recrutement.repository.*;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Slf4j
@RequiredArgsConstructor
@Service
public class ScoreCandidatureService {

    private final ScoreCandidatureRepository scoreCandidatureRepository;
    private final MatchingIARepository       matchingIARepository;
    private final CandidatureRepository      candidatureRepository;
    private final OffreEmploiRepository      offreRepository;   // ✅ AJOUTÉ
    private final CandidatRepository         candidatRepository; // ✅ AJOUTÉ
    private final MatchingService            matchingService;
    private final ObjectMapper               objectMapper;

    // ══════════════════════════════════════════════════════
    //  Appelée par CandidatureService après postuler()
    // ══════════════════════════════════════════════════════
    @Transactional
    public ScoreCandidature calculerEtSauvegarderScore(Candidature candidature, String cvText) {
        return calculerScore(candidature.getId(), cvText);
    }

    // ══════════════════════════════════════════════════════
    //  Calcul principal
    // ══════════════════════════════════════════════════════
    @Transactional
    public ScoreCandidature calculerScore(Long candidatureId, String cvText) {

        Candidature candidature = candidatureRepository.findById(candidatureId)
                .orElseThrow(() -> new RuntimeException("Candidature introuvable: " + candidatureId));

        Long offreId    = candidature.getOffreId();
        Long candidatId = candidature.getCandidatId();

        if (offreId == null) {
            log.warn("⚠️ Offre ID null pour candidature #{}", candidatureId);
            return buildScoreErreur(candidature, "Offre ID manquant");
        }

        try {
            // 1. Désactiver les anciens scores
            scoreCandidatureRepository.desactiverTousLesScores(candidatureId);

            // 2. Appel IA
            Map<String, Object> aiResult = matchingService.getSmartAnalysis(cvText, offreId);

            double scoreGlobal                 = extractDouble(aiResult, "score_matching");
            List<String> competencesMatchees   = extractList(aiResult, "competences_matchees");
            List<String> competencesManquantes = extractList(aiResult, "competences_manquantes");
            List<String> pointsForts           = extractList(aiResult, "points_forts");
            String conseil = extractString(aiResult, "conseil");
            String resume  = extractString(aiResult, "resume_matching");

            String matcheesJson   = toJson(competencesMatchees);
            String manquantesJson = toJson(competencesManquantes);
            String fortsJson      = toJson(pointsForts);

            // ✅ FIX PRINCIPAL : charger les entités Candidat et OffreEmploi
            //    pour satisfaire les contraintes @NotNull sur MatchingIA
            Candidat candidat = candidatRepository.findById(candidatId)
                    .orElseThrow(() -> new RuntimeException("Candidat introuvable: " + candidatId));

            OffreEmploi offre = offreRepository.findById(offreId)
                    .orElseThrow(() -> new RuntimeException("Offre introuvable: " + offreId));

            // 3. Sauvegarder MatchingIA avec toutes les relations obligatoires
            MatchingIA matchingIA = MatchingIA.builder()
                    .candidat(candidat)           // ✅ relation @NotNull correctement assignée
                    .offre(offre)                 // ✅ relation @NotNull correctement assignée
                    .candidatureId(candidatureId)
                    .offreId(offreId)
                    .scoreMatching(scoreGlobal)
                    .resumeMatching(resume)
                    .conseilIa(conseil)
                    .competencesMatchees(matcheesJson)
                    .competencesManquantes(manquantesJson)
                    .pointsForts(fortsJson)
                    .typeRecommandation("CANDIDATURE")
                    .vue(false)
                    .ignoree(false)
                    .dejaPostule(true)
                    .build();

            matchingIARepository.save(matchingIA);

            // 4. Sauvegarder ScoreCandidature
            ScoreCandidature score = ScoreCandidature.builder()
                    .candidature(candidature)
                    .score(scoreGlobal)
                    .scoreGlobal(scoreGlobal)
                    .scoreCompetences(scoreGlobal * 0.5)
                    .scoreExperience(scoreGlobal * 0.3)
                    .scoreFormation(scoreGlobal * 0.2)
                    .estActif(true)
                    .statut("CALCULE")
                    .competencesMatchees(matcheesJson)
                    .competencesManquantes(manquantesJson)
                    .feedbackIa(conseil)
                    .build();

            ScoreCandidature saved = scoreCandidatureRepository.save(score);
            log.info("✅ Score calculé — candidatureId={} score={}", candidatureId, scoreGlobal);
            return saved;

        } catch (Exception e) {
            log.error("❌ Erreur calcul score candidatureId={}: {}", candidatureId, e.getMessage());
            return buildScoreErreur(candidature, e.getMessage());
        }
    }

    // ══════════════════════════════════════════════════════
    //  Méthodes appelées par ScoreCandidatureController
    // ══════════════════════════════════════════════════════

    public Optional<ScoreCandidature> getScoreActif(Long candidatureId) {
        return scoreCandidatureRepository.findByCandidature_IdAndEstActifTrue(candidatureId);
    }

    public List<ScoreCandidature> getHistorique(Long candidatureId) {
        return scoreCandidatureRepository.findByCandidature_IdOrderByDateCalculDesc(candidatureId);
    }

    public List<ScoreCandidature> getScoresPourOffre(Long offreId) {
        return scoreCandidatureRepository.findScoresActifsByOffreId(offreId);
    }

    public List<ScoreCandidature> getTopCandidats(Long offreId, int n) {
        return scoreCandidatureRepository.findTopNByOffreId(offreId, n);
    }

    public Double getScoreMoyen(Long offreId) {
        return scoreCandidatureRepository.findScoreMoyenByOffreId(offreId);
    }

    @Transactional
    public ScoreCandidature recalculerScore(Long candidatureId, String cvText) {
        return calculerScore(candidatureId, cvText);
    }

    public Optional<ScoreCandidature> getScoreByCandidatureId(Long candidatureId) {
        return scoreCandidatureRepository.findByCandidatureId(candidatureId);
    }

    public List<ScoreCandidature> getScoresByOffreId(Long offreId) {
        return scoreCandidatureRepository.findByOffreIdOrderByScoreGlobalDesc(offreId);
    }

    // ══════════════════════════════════════════════════════
    //  Helpers privés
    // ══════════════════════════════════════════════════════

    private ScoreCandidature buildScoreErreur(Candidature candidature, String raison) {
        ScoreCandidature erreur = ScoreCandidature.builder()
                .candidature(candidature)
                .statut("ERREUR")
                .estActif(false)
                .score(0.0)
                .feedbackIa("Erreur: " + raison)
                .build();
        return scoreCandidatureRepository.save(erreur);
    }

    private double extractDouble(Map<String, Object> map, String key) {
        Object val = map.get(key);
        if (val instanceof Number) return ((Number) val).doubleValue();
        if (val != null) {
            try { return Double.parseDouble(val.toString()); } catch (Exception ignored) {}
        }
        return 0.0;
    }

    @SuppressWarnings("unchecked")
    private List<String> extractList(Map<String, Object> map, String key) {
        Object val = map.get(key);
        if (val instanceof List) return (List<String>) val;
        return new ArrayList<>();
    }

    private String extractString(Map<String, Object> map, String key) {
        Object val = map.get(key);
        return val != null ? val.toString() : "";
    }

    private String toJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (JsonProcessingException e) {
            return "[]";
        }
    }
}