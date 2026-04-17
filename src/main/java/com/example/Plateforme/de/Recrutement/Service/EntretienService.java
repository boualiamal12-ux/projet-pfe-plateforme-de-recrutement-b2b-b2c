package com.example.Plateforme.de.Recrutement.Service;

import com.example.Plateforme.de.Recrutement.model.OffreEmploi;
import com.example.Plateforme.de.Recrutement.repository.OffreEmploiRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;

@Slf4j
@Service
public class EntretienService {

    @Autowired
    private OpenRouterService openRouterService;

    @Autowired
    private OffreEmploiRepository offreRepository;

    // ─────────────────────────────────────────────────────────────
    //  1. Générer 5 questions d'entretien personnalisées selon le poste
    // ─────────────────────────────────────────────────────────────
    public Map<String, Object> genererQuestions(Long offreId, String cvText) {

        OffreEmploi offre = offreRepository.findById(offreId)
                .orElseThrow(() -> new RuntimeException("Offre introuvable: " + offreId));

        String titre       = offre.getTitre()       != null ? offre.getTitre()       : "ce poste";
        String description = offre.getDescription() != null ? offre.getDescription() : titre;
        String competences = offre.getCompetencesRequises() != null ? offre.getCompetencesRequises() : "";
        String localisation = offre.getLocalisation() != null ? offre.getLocalisation() : "";
        String typeContrat = offre.getTypeContrat() != null ? offre.getTypeContrat().toString() : "";

        String cvResume = (cvText != null && !cvText.isBlank())
                ? cvText.substring(0, Math.min(cvText.length(), 1500))
                : "Pas de CV fourni.";

        // ✅ Nouveau prompt : 5 questions personnalisées selon le poste
        String prompt = """
            Tu es un recruteur RH senior spécialisé dans le recrutement technique.
            Génère EXACTEMENT 5 questions d'entretien personnalisées pour ce poste.
            
            Réponds UNIQUEMENT en JSON valide, sans markdown, sans backticks, sans texte avant ou après :
            {
              "questions": [
                {
                  "id": 1,
                  "categorie": "Technique",
                  "question": "<question spécifique au poste>",
                  "conseil": "<conseil pour bien répondre>",
                  "mots_cles": ["mot1", "mot2"]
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
                  "question": "<question sur une situation passée>",
                  "conseil": "<conseil pour bien répondre>",
                  "mots_cles": ["mot1", "mot2"]
                },
                {
                  "id": 4,
                  "categorie": "Motivation",
                  "question": "<question sur la motivation pour ce poste>",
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
              ]
            }
            
            📌 INFORMATIONS DU POSTE :
            - Titre : %s
            - Description : %s
            - Compétences requises : %s
            - Localisation : %s
            - Type de contrat : %s
            
            📌 PROFIL DU CANDIDAT (CV) :
            %s
            
            🎯 RÈGLES IMPORTANTES :
            1. Adapte les questions SPECIFIQUEMENT au poste "%s"
            2. Pour la catégorie "Technique" : question très précise sur les compétences requises
            3. Pour la catégorie "Experience" : question sur l'expérience passée du candidat
            4. Pour la catégorie "Comportementale" : utilise la méthode STAR (Situation, Tâche, Action, Résultat)
            5. Pour la catégorie "Motivation" : pourquoi ce poste et cette entreprise
            6. Pour la catégorie "Projet" : comment le candidat aborderait un défi lié au poste
            7. Les conseils doivent être ACTIONNABLES et PERSONNALISÉS
            8. Chaque question doit être en FRANÇAIS, professionnelle mais pas trop formelle
            """.formatted(
                titre, description, competences, localisation, typeContrat,
                cvResume,
                titre
        );

        try {
            Map<String, Object> result = openRouterService.callAi(prompt);

            // Garantir la liste de questions
            Object questionsObj = result.get("questions");
            if (!(questionsObj instanceof List)) {
                result.put("questions", new ArrayList<>());
            }

            // Vérifier qu'on a bien 5 questions
            List<?> questions = (List<?>) result.get("questions");
            if (questions.size() != 5) {
                log.warn("⚠️ L'IA a généré {} questions au lieu de 5", questions.size());
                // Ajouter des questions par défaut si nécessaire
                result.put("questions", completeWithDefaultQuestions(questions, titre));
            }

            result.put("offreTitre", titre);
            result.put("offreDescription", description);
            result.put("competencesRequises", competences);
            result.put("totalQuestions", ((List<?>) result.get("questions")).size());

            return result;

        } catch (Exception e) {
            log.error("❌ Erreur genererQuestions offreId={}: {}", offreId, e.getMessage());
            Map<String, Object> fallback = new HashMap<>();
            fallback.put("questions", getDefaultQuestions(titre));
            fallback.put("offreTitre", titre);
            fallback.put("offreDescription", description);
            fallback.put("competencesRequises", competences);
            fallback.put("totalQuestions", 5);
            fallback.put("erreur", "Génération indisponible pour le moment.");
            return fallback;
        }
    }

    // ── Compléter avec des questions par défaut si l'IA en donne moins ──
    private List<Map<String, Object>> completeWithDefaultQuestions(List<?> existing, String titre) {
        List<Map<String, Object>> result = new ArrayList<>();

        // Ajouter les questions existantes
        for (Object obj : existing) {
            if (obj instanceof Map) {
                result.add((Map<String, Object>) obj);
            }
        }

        // Ajouter des questions par défaut si besoin
        List<Map<String, Object>> defaults = getDefaultQuestions(titre);
        while (result.size() < 5 && result.size() < defaults.size()) {
            result.add(defaults.get(result.size()));
        }

        return result;
    }

    // ── Questions par défaut (fallback) ──
    private List<Map<String, Object>> getDefaultQuestions(String titre) {
        return List.of(
                Map.of("id", 1, "categorie", "Présentation",
                        "question", "Pouvez-vous vous présenter et nous parler de votre parcours ?",
                        "conseil", "Préparez un pitch de 2 minutes max. Parlez de vos réalisations clés.",
                        "mots_cles", List.of("parcours", "compétences", "objectifs")),
                Map.of("id", 2, "categorie", "Technique",
                        "question", String.format("Quelles sont vos compétences techniques pour le poste de %s ?", titre),
                        "conseil", "Donnez des exemples concrets de projets où vous avez utilisé ces compétences.",
                        "mots_cles", List.of("compétences", "technique", "projets")),
                Map.of("id", 3, "categorie", "Experience",
                        "question", "Décrivez une situation où vous avez résolu un problème complexe.",
                        "conseil", "Utilisez la méthode STAR : Situation, Tâche, Action, Résultat.",
                        "mots_cles", List.of("problème", "solution", "résultat")),
                Map.of("id", 4, "categorie", "Motivation",
                        "question", "Pourquoi souhaitez-vous rejoindre notre entreprise ?",
                        "conseil", "Faites des recherches sur l'entreprise avant l'entretien.",
                        "mots_cles", List.of("motivation", "entreprise", "objectifs")),
                Map.of("id", 5, "categorie", "Perspectives",
                        "question", "Où vous voyez-vous dans 3 à 5 ans ?",
                        "conseil", "Montrez de l'ambition mais restez réaliste et aligné avec le poste.",
                        "mots_cles", List.of("carrière", "évolution", "objectifs"))
        );
    }

    // ─────────────────────────────────────────────────────────────
    //  2. Évaluer les réponses du candidat
    // ─────────────────────────────────────────────────────────────
    public Map<String, Object> evaluerReponses(Long offreId,
                                               List<String> questions,
                                               List<String> reponses) {

        OffreEmploi offre = offreRepository.findById(offreId)
                .orElseThrow(() -> new RuntimeException("Offre introuvable: " + offreId));

        String titre = offre.getTitre() != null ? offre.getTitre() : "ce poste";
        String competences = offre.getCompetencesRequises() != null ? offre.getCompetencesRequises() : "";

        // Construire le bloc Q&R pour le prompt
        StringBuilder qr = new StringBuilder();
        for (int i = 0; i < questions.size(); i++) {
            String reponse = (i < reponses.size() && reponses.get(i) != null)
                    ? reponses.get(i).trim()
                    : "(pas de réponse)";
            qr.append("Question ").append(i + 1).append(": ").append(questions.get(i)).append("\n");
            qr.append("Réponse   ").append(i + 1).append(": ").append(reponse).append("\n\n");
        }

        String prompt = """
            Tu es un recruteur RH expert. Évalue les réponses de ce candidat à son entretien pour le poste de %s.
            
            Réponds UNIQUEMENT en JSON valide, sans markdown, sans backticks, sans texte avant ou après :
            {
              "score_global": <entier 0-100>,
              "mention": "<Excellent|Très bien|Bien|Passable|Insuffisant>",
              "resume_general": "<2 phrases résumant la performance globale>",
              "points_forts": ["<point1>", "<point2>", "<point3>"],
              "axes_amelioration": ["<axe1>", "<axe2>"],
              "conseil_final": "<conseil personnalisé et bienveillant pour progresser>",
              "details": [
                {
                  "numero": 1,
                  "question": "<question>",
                  "note": <entier 0-10>,
                  "commentaire": "<évaluation courte et constructive de cette réponse>"
                }
              ]
            }
            
            Critères d'évaluation :
            - Clarté et structure de la réponse
            - Pertinence par rapport au poste
            - Exemples concrets (méthode STAR pour les comportementales)
            - Confiance et professionnalisme perçus
            - Utilisation des mots-clés techniques du poste
            
            Poste : %s
            Compétences requises : %s
            
            Questions et Réponses du candidat :
            %s
            """.formatted(titre, titre, competences, qr.toString());

        try {
            Map<String, Object> result = openRouterService.callAi(prompt);

            // Normaliser le score global
            Object rawScore = result.get("score_global");
            int score = 0;
            if (rawScore instanceof Number) {
                score = ((Number) rawScore).intValue();
            } else if (rawScore != null) {
                try { score = Integer.parseInt(rawScore.toString()); } catch (Exception ignored) {}
            }
            result.put("score_global", Math.min(100, Math.max(0, score)));

            // Garantir les listes
            for (String key : List.of("points_forts", "axes_amelioration", "details")) {
                if (!(result.get(key) instanceof List)) result.put(key, new ArrayList<>());
            }

            // Garantir les strings
            for (String key : List.of("mention", "resume_general", "conseil_final")) {
                Object v = result.get(key);
                result.put(key, v != null ? v.toString() : "");
            }

            result.put("offreTitre", titre);
            return result;

        } catch (Exception e) {
            log.error("❌ Erreur evaluerReponses offreId={}: {}", offreId, e.getMessage());
            Map<String, Object> fallback = new HashMap<>();
            fallback.put("score_global", 0);
            fallback.put("mention", "");
            fallback.put("resume_general", "Évaluation indisponible pour le moment.");
            fallback.put("points_forts", new ArrayList<>());
            fallback.put("axes_amelioration", new ArrayList<>());
            fallback.put("conseil_final", "");
            fallback.put("details", new ArrayList<>());
            fallback.put("offreTitre", titre);
            return fallback;
        }
    }
}