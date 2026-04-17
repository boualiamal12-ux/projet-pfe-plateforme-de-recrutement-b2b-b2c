package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.Service.EntretienService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/entretien")
@CrossOrigin(origins = "http://localhost:3000")
public class EntretienController {

    private final EntretienService entretienService;

    // ─────────────────────────────────────────────────────────────
    //  POST /api/entretien/questions
    //  Génère 8 questions d'entretien basées sur l'offre + CV
    //
    //  Body : { "offreId": 5, "cvText": "..." }
    //  cvText est optionnel (candidat peut n'avoir pas encore de CV)
    // ─────────────────────────────────────────────────────────────
    @PostMapping("/questions")
    public ResponseEntity<?> genererQuestions(@RequestBody Map<String, Object> body) {
        try {
            Long offreId = Long.valueOf(body.get("offreId").toString());
            String cvText = body.getOrDefault("cvText", "").toString();

            log.info("🎤 Génération questions entretien — offreId={}", offreId);
            Map<String, Object> result = entretienService.genererQuestions(offreId, cvText);
            return ResponseEntity.ok(result);

        } catch (Exception e) {
            log.error("❌ Erreur /entretien/questions: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ─────────────────────────────────────────────────────────────
    //  POST /api/entretien/evaluer
    //  Évalue les réponses du candidat et retourne un feedback détaillé
    //
    //  Body :
    //  {
    //    "offreId": 5,
    //    "questions": ["Parlez-moi de vous", "..."],
    //    "reponses":  ["Je suis développeur...", "..."]
    //  }
    // ─────────────────────────────────────────────────────────────
    @PostMapping("/evaluer")
    public ResponseEntity<?> evaluerReponses(@RequestBody Map<String, Object> body) {
        try {
            Long offreId = Long.valueOf(body.get("offreId").toString());

            @SuppressWarnings("unchecked")
            List<String> questions = (List<String>) body.get("questions");

            @SuppressWarnings("unchecked")
            List<String> reponses = (List<String>) body.get("reponses");

            if (questions == null || questions.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "La liste de questions est vide"));
            }
            if (reponses == null || reponses.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "La liste de réponses est vide"));
            }

            log.info("📊 Évaluation entretien — offreId={} nbQuestions={}",
                    offreId, questions.size());

            Map<String, Object> result = entretienService.evaluerReponses(offreId, questions, reponses);
            return ResponseEntity.ok(result);

        } catch (Exception e) {
            log.error("❌ Erreur /entretien/evaluer: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}