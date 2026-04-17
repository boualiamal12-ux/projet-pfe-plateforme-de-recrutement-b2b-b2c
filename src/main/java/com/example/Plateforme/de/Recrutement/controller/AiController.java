package com.example.Plateforme.de.Recrutement.Controller;

import com.example.Plateforme.de.Recrutement.Service.EntretienService;
import com.example.Plateforme.de.Recrutement.Service.OpenRouterService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@Slf4j
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiController {

    private final EntretienService  entretienService;
    private final OpenRouterService openRouterService;

    // ══════════════════════════════════════════════════════════════
    // POST /api/ai/questions-entretien
    // Body: { poste, entreprise, typeEntretien, notes }
    // Retourne: 5 questions personnalisées (Technique, Expérience, Comportementale, Motivation, Projet)
    // ══════════════════════════════════════════════════════════════
    @PostMapping("/questions-entretien")
    public ResponseEntity<?> genererQuestions(@RequestBody Map<String, String> body) {

        String poste         = body.getOrDefault("poste", "").trim();
        String entreprise    = body.getOrDefault("entreprise", "").trim();
        String typeEntretien = body.getOrDefault("typeEntretien", "VISIO");
        String notes         = body.getOrDefault("notes", "").trim();

        if (poste.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Le poste est obligatoire"));
        }

        try {
            String typeLabel = switch (typeEntretien) {
                case "PRESENTIEL" -> "en présentiel";
                case "TELEPHONE"  -> "téléphonique";
                default           -> "en visioconférence";
            };

            // ✅ NOUVEAU PROMPT : 5 questions spécifiques au poste
            String prompt = """
                Tu es un expert RH et coach en entretien d'embauche.
                Génère EXACTEMENT 5 questions d'entretien personnalisées pour ce candidat.

                Poste visé    : %s
                Entreprise    : %s
                Type          : %s
                Notes         : %s

                Réponds UNIQUEMENT en JSON valide, sans markdown, sans backticks :
                {
                  "questions": [
                    {
                      "id": 1,
                      "categorie": "Technique",
                      "question": "<question technique spécifique au poste>",
                      "conseil": "<conseil pour bien répondre>",
                      "mots_cles": ["mot1", "mot2", "mot3"]
                    },
                    {
                      "id": 2,
                      "categorie": "Experience",
                      "question": "<question sur l'expérience du candidat>",
                      "conseil": "<conseil pour bien répondre>",
                      "mots_cles": ["mot1", "mot2"]
                    },
                    {
                      "id": 3,
                      "categorie": "Comportementale",
                      "question": "<question sur une situation passée (méthode STAR)>",
                      "conseil": "<conseil pour bien répondre>",
                      "mots_cles": ["mot1", "mot2"]
                    },
                    {
                      "id": 4,
                      "categorie": "Motivation",
                      "question": "<question sur la motivation pour ce poste/entreprise>",
                      "conseil": "<conseil pour bien répondre>",
                      "mots_cles": ["mot1", "mot2"]
                    },
                    {
                      "id": 5,
                      "categorie": "Projet",
                      "question": "<question sur un projet ou défi à relever>",
                      "conseil": "<conseil pour bien répondre>",
                      "mots_cles": ["mot1", "mot2"]
                    }
                  ],
                  "conseils": [
                    "<conseil général 1>",
                    "<conseil général 2>",
                    "<conseil général 3>"
                  ]
                }

                Règles importantes :
                1. Question Technique : très spécifique au poste "%s" (framework, langage, outil)
                2. Question Expérience : basée sur le parcours typique d'un candidat pour ce poste
                3. Question Comportementale : utilise la méthode STAR (Situation, Tâche, Action, Résultat)
                4. Question Motivation : pourquoi ce poste et cette entreprise
                5. Question Projet : comment le candidat aborderait un défi lié au poste
                6. Chaque question doit être en FRANÇAIS, professionnelle et précise
                7. Les conseils doivent être actionnables et personnalisés
                8. Les mots-clés sont les termes attendus dans la réponse
                """.formatted(
                    poste,
                    entreprise.isBlank() ? "non spécifiée" : entreprise,
                    typeLabel,
                    notes.isBlank() ? "aucune" : notes,
                    poste
            );

            Map<String, Object> result = openRouterService.callAi(prompt);

            // ✅ Vérifier et compléter les 5 questions si nécessaire
            result = ensureFiveQuestions(result, poste, entreprise);

            // Garantir que toutes les listes existent
            if (!(result.get("questions") instanceof List)) {
                result.put("questions", new ArrayList<>());
            }
            if (!(result.get("conseils") instanceof List)) {
                result.put("conseils", new ArrayList<>());
            }

            return ResponseEntity.ok(result);

        } catch (Exception e) {
            log.error("❌ /ai/questions-entretien: {}", e.getMessage(), e);
            // Retourner des questions par défaut en cas d'erreur
            return ResponseEntity.ok(getDefaultQuestions(poste, entreprise));
        }
    }

    // ✅ Méthode pour garantir qu'on a exactement 5 questions
    private Map<String, Object> ensureFiveQuestions(Map<String, Object> result, String poste, String entreprise) {
        Object questionsObj = result.get("questions");
        List<Map<String, Object>> questions = new ArrayList<>();

        if (questionsObj instanceof List) {
            for (Object q : (List<?>) questionsObj) {
                if (q instanceof Map) {
                    questions.add((Map<String, Object>) q);
                }
            }
        }

        // Si on n'a pas 5 questions, compléter avec des questions par défaut
        if (questions.size() < 5) {
            List<Map<String, Object>> defaultQuestions = getDefaultQuestionsList(poste, entreprise);
            for (int i = questions.size(); i < 5 && i < defaultQuestions.size(); i++) {
                questions.add(defaultQuestions.get(i));
            }
        }

        result.put("questions", questions);
        return result;
    }

    // ✅ Questions par défaut (fallback)
    private Map<String, Object> getDefaultQuestions(String poste, String entreprise) {
        Map<String, Object> result = new HashMap<>();
        result.put("questions", getDefaultQuestionsList(poste, entreprise));
        result.put("conseils", List.of(
                "Préparez des exemples concrets pour chaque réponse",
                "Entraînez-vous à voix haute avant l'entretien",
                "Préparez aussi 2-3 questions à poser au recruteur"
        ));
        return result;
    }

    private List<Map<String, Object>> getDefaultQuestionsList(String poste, String entreprise) {
        String company = (entreprise != null && !entreprise.isBlank()) ? entreprise : "notre entreprise";
        return List.of(
                Map.of(
                        "id", 1, "categorie", "Technique",
                        "question", String.format("Quelles sont vos compétences techniques pour le poste de %s ?", poste),
                        "conseil", "Listez vos compétences clés et donnez des exemples concrets de projets.",
                        "mots_cles", List.of("compétences", "technologies", "projets", "expérience")
                ),
                Map.of(
                        "id", 2, "categorie", "Experience",
                        "question", "Pouvez-vous décrire votre expérience la plus pertinente pour ce poste ?",
                        "conseil", "Parlez de vos réalisations et de l'impact que vous avez eu (chiffres, résultats).",
                        "mots_cles", List.of("réalisations", "responsabilités", "impact", "résultats")
                ),
                Map.of(
                        "id", 3, "categorie", "Comportementale",
                        "question", "Décrivez une situation où vous avez dû résoudre un problème complexe.",
                        "conseil", "Utilisez la méthode STAR : Situation, Tâche, Action, Résultat.",
                        "mots_cles", List.of("problème", "solution", "équipe", "résultat")
                ),
                Map.of(
                        "id", 4, "categorie", "Motivation",
                        "question", String.format("Pourquoi souhaitez-vous rejoindre %s et pour ce poste ?", company),
                        "conseil", "Montrez que vous avez fait des recherches sur l'entreprise et ses valeurs.",
                        "mots_cles", List.of("motivation", "valeurs", "objectifs", "entreprise")
                ),
                Map.of(
                        "id", 5, "categorie", "Projet",
                        "question", "Comment abordez-vous un nouveau projet technique ?",
                        "conseil", "Parlez de votre méthodologie, des outils et des étapes que vous suivez.",
                        "mots_cles", List.of("méthodologie", "organisation", "outils", "équipe")
                )
        );
    }

    // ══════════════════════════════════════════════════════════════
    // POST /api/ai/chat-entretien (inchangé)
    // ══════════════════════════════════════════════════════════════
    @PostMapping("/chat-entretien")
    public ResponseEntity<?> chatEntretien(@RequestBody Map<String, Object> body) {

        String poste         = ((String) body.getOrDefault("poste",         "")).trim();
        String entreprise    = ((String) body.getOrDefault("entreprise",    "")).trim();
        String typeEntretien = ((String) body.getOrDefault("typeEntretien", "VISIO"));
        String message       = ((String) body.getOrDefault("message",       "")).trim();

        if (message.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Message vide"));
        }

        try {
            @SuppressWarnings("unchecked")
            List<Map<String, String>> historique =
                    (List<Map<String, String>>) body.getOrDefault("historique", new ArrayList<>());

            String typeLabel = switch (typeEntretien) {
                case "PRESENTIEL" -> "en présentiel";
                case "TELEPHONE"  -> "téléphonique";
                default           -> "en visioconférence";
            };

            // ── Construire le prompt conversationnel ──
            StringBuilder sb = new StringBuilder();
            sb.append("Tu es un coach expert en entretien d'embauche, bienveillant et professionnel.\n");
            sb.append("Le candidat prépare un entretien ").append(typeLabel);
            sb.append(" pour le poste : ").append(poste.isBlank() ? "non précisé" : poste).append("\n");
            if (!entreprise.isBlank()) sb.append("Entreprise : ").append(entreprise).append("\n");
            sb.append("Réponds en français, de façon concise et pratique (max 120 mots).\n\n");

            // Historique — max 6 derniers échanges
            int start = Math.max(0, historique.size() - 6);
            for (int i = start; i < historique.size(); i++) {
                Map<String, String> msg = historique.get(i);
                String role    = msg.getOrDefault("role", "user");
                String content = msg.getOrDefault("content", "");
                sb.append("user".equals(role) ? "Candidat: " : "Coach: ")
                        .append(content).append("\n");
            }
            sb.append("Candidat: ").append(message).append("\nCoach:");

            String reponse = openRouterService.chatSimple(sb.toString());
            return ResponseEntity.ok(Map.of("reponse", reponse));

        } catch (Exception e) {
            log.error("❌ /ai/chat-entretien: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "Erreur IA"));
        }
    }
}