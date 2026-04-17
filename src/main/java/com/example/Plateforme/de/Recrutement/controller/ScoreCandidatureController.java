package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.Service.ScoreCandidatureService;
import com.example.Plateforme.de.Recrutement.model.ScoreCandidature;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * ScoreCandidatureController — API pour les scores IA des candidatures.
 *
 * ENDPOINTS :
 *   GET  /api/scores/candidature/{candidatureId}        → score actif
 *   GET  /api/scores/candidature/{candidatureId}/historique → historique
 *   GET  /api/scores/offre/{offreId}                   → tous les scores d'une offre
 *   GET  /api/scores/offre/{offreId}/top?n=5           → top N candidats
 *   GET  /api/scores/offre/{offreId}/moyen             → score moyen
 *   POST /api/scores/candidature/{candidatureId}/recalculer → recalcul IA
 *
 * Utilisé par :
 *   - TopCandidatsPanel.jsx (onglet "Par score")
 *   - CandidatDetailPage.jsx (affichage détail score)
 */
@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/scores")
@CrossOrigin(origins = "http://localhost:3000")
public class ScoreCandidatureController {

    private final ScoreCandidatureService scoreCandidatureService;

    // ── GET score actif d'une candidature ──────────────────────────
    // Utilisé dans CandidatDetailPage pour afficher le détail par catégorie
    @GetMapping("/candidature/{candidatureId}")
    public ResponseEntity<?> getScoreActif(@PathVariable Long candidatureId) {
        return scoreCandidatureService.getScoreActif(candidatureId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ── GET historique des scores d'une candidature ────────────────
    // Montre l'évolution si le candidat a recalculé plusieurs fois
    @GetMapping("/candidature/{candidatureId}/historique")
    public ResponseEntity<List<ScoreCandidature>> getHistorique(@PathVariable Long candidatureId) {
        return ResponseEntity.ok(scoreCandidatureService.getHistorique(candidatureId));
    }

    // ── GET tous les scores actifs d'une offre ─────────────────────
    // Utilisé pour le classement complet côté entreprise
    @GetMapping("/offre/{offreId}")
    public ResponseEntity<List<ScoreCandidature>> getScoresPourOffre(@PathVariable Long offreId) {
        return ResponseEntity.ok(scoreCandidatureService.getScoresPourOffre(offreId));
    }

    // ── GET top N candidats pour une offre ─────────────────────────
    // Appelé par TopCandidatsPanel.jsx : GET /api/scores/offre/5/top?n=10
    @GetMapping("/offre/{offreId}/top")
    public ResponseEntity<List<ScoreCandidature>> getTopCandidats(
            @PathVariable Long offreId,
            @RequestParam(defaultValue = "5") int n) {
        return ResponseEntity.ok(scoreCandidatureService.getTopCandidats(offreId, n));
    }

    // ── GET score moyen d'une offre ────────────────────────────────
    // Affiché dans les stats de l'entreprise
    @GetMapping("/offre/{offreId}/moyen")
    public ResponseEntity<?> getScoreMoyen(@PathVariable Long offreId) {
        Double moyen = scoreCandidatureService.getScoreMoyen(offreId);
        return ResponseEntity.ok(Map.of(
                "offreId", offreId,
                "scoreMoyen", moyen != null ? Math.round(moyen) : null
        ));
    }

    // ── POST recalculer le score d'une candidature ─────────────────
    // Body: { "cvText": "..." }
    // Utile si le candidat a mis à jour son CV après avoir postulé
    @PostMapping("/candidature/{candidatureId}/recalculer")
    public ResponseEntity<?> recalculer(
            @PathVariable Long candidatureId,
            @RequestBody Map<String, String> body) {
        try {
            String cvText = body.get("cvText");
            if (cvText == null || cvText.isBlank())
                return ResponseEntity.badRequest().body(Map.of("error", "cvText requis"));

            ScoreCandidature sc = scoreCandidatureService.recalculerScore(candidatureId, cvText);
            if (sc == null)
                return ResponseEntity.ok(Map.of("message", "Recalcul échoué — offre introuvable ou IA indisponible"));

            log.info("✅ Score recalculé — candidature={} nouveau_score={}", candidatureId, sc.getScore());
            return ResponseEntity.ok(sc);
        } catch (Exception e) {
            log.error("❌ Erreur recalcul score candidature#{}: {}", candidatureId, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}