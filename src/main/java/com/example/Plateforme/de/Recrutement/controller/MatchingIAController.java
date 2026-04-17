package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.Service.MatchingIAService;
import com.example.Plateforme.de.Recrutement.model.MatchingIA;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * MatchingIAController — API pour les recommandations proactives IA.
 *
 * ENDPOINTS :
 *   POST /api/matching-ia/offre/{offreId}/analyser       → lance l'analyse IA pour cette offre
 *   GET  /api/matching-ia/offre/{offreId}                → liste les candidats recommandés
 *   GET  /api/matching-ia/offre/{offreId}/top?n=5        → top N candidats
 *   GET  /api/matching-ia/candidat/{candidatId}          → offres recommandées pour ce candidat
 *   PUT  /api/matching-ia/{id}/vue                       → marquer comme vu
 *   PUT  /api/matching-ia/{id}/ignorer                   → ignorer la recommandation
 *
 * Utilisé par :
 *   - TopCandidatsPanel.jsx (onglet "IA Matching") → GET /api/matching-ia/offre/{offreId}
 *   - Dashboard candidat (offres recommandées)     → GET /api/matching-ia/candidat/{candidatId}
 */
@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/matching-ia")
@CrossOrigin(origins = "http://localhost:3000")
public class MatchingIAController {

    private final MatchingIAService matchingIAService;

    // ── POST lancer l'analyse IA pour une offre ────────────────────
    // Appelé quand l'entreprise clique "Analyser" dans TopCandidatsPanel
    // ATTENTION : peut prendre du temps si beaucoup de candidats
    @PostMapping("/offre/{offreId}/analyser")
    public ResponseEntity<?> analyserPourOffre(@PathVariable Long offreId) {
        try {
            log.info("🚀 Lancement analyse matching IA pour offre#{}", offreId);
            List<MatchingIA> resultats = matchingIAService.analyserCandidatsPourOffre(offreId);
            return ResponseEntity.ok(Map.of(
                    "message", resultats.size() + " candidats analysés",
                    "nbMatchings", resultats.size(),
                    "matchings", resultats
            ));
        } catch (Exception e) {
            log.error("❌ Erreur analyse matching offre#{}: {}", offreId, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── GET candidats recommandés pour une offre ───────────────────
    // Utilisé par TopCandidatsPanel.jsx (onglet "IA Matching")
    // URL appelée : GET /api/matching-ia/offre/{offreId}
    @GetMapping("/offre/{offreId}")
    public ResponseEntity<List<MatchingIA>> getCandidatsPourOffre(@PathVariable Long offreId) {
        return ResponseEntity.ok(matchingIAService.getCandidatsRecommandésPourOffre(offreId));
    }

    // ── GET top N candidats pour une offre ─────────────────────────
    @GetMapping("/offre/{offreId}/top")
    public ResponseEntity<List<MatchingIA>> getTopCandidats(
            @PathVariable Long offreId,
            @RequestParam(defaultValue = "5") int n) {
        return ResponseEntity.ok(matchingIAService.getTopCandidatsPourOffre(offreId, n));
    }

    // ── GET offres recommandées pour un candidat ───────────────────
    // Utilisé dans le dashboard candidat pour les "offres suggérées"
    @GetMapping("/candidat/{candidatId}")
    public ResponseEntity<List<MatchingIA>> getRecommandationsPourCandidat(@PathVariable Long candidatId) {
        return ResponseEntity.ok(matchingIAService.getRecommandationsPourCandidat(candidatId));
    }

    // ── PUT marquer comme vu ───────────────────────────────────────
    @PutMapping("/{id}/vue")
    public ResponseEntity<?> marquerVue(@PathVariable Long id) {
        try {
            matchingIAService.marquerCommeVue(id);
            return ResponseEntity.ok(Map.of("message", "Recommandation marquée comme vue"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── PUT ignorer une recommandation ────────────────────────────
    // Le candidat ne veut plus voir cette recommandation
    @PutMapping("/{id}/ignorer")
    public ResponseEntity<?> ignorer(@PathVariable Long id) {
        try {
            matchingIAService.ignorerRecommandation(id);
            return ResponseEntity.ok(Map.of("message", "Recommandation ignorée"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── POST nettoyer les matchings expirés (admin) ─────────────────
    @PostMapping("/nettoyer")
    public ResponseEntity<?> nettoyer() {
        try {
            matchingIAService.nettoyerExpires();
            return ResponseEntity.ok(Map.of("message", "Matchings expirés supprimés"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}