package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.Service.NotificationService;
import com.example.Plateforme.de.Recrutement.enums.Role;
import com.example.Plateforme.de.Recrutement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "http://localhost:3000")
public class NotificationController {

    private final NotificationService notificationService;
    private final UserRepository      userRepository;

    // ── GET toutes les notifications d'un utilisateur ──
    @GetMapping("/{userId}")
    public ResponseEntity<?> getMesNotifications(@PathVariable Long userId) {
        try {
            return ResponseEntity.ok(notificationService.getMesNotifications(userId));
        } catch (Exception e) {
            log.error("❌ getMesNotifications userId={}: {}", userId, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── GET notifications non lues seulement ──
    @GetMapping("/{userId}/non-lues")
    public ResponseEntity<?> getNonLues(@PathVariable Long userId) {
        try {
            return ResponseEntity.ok(notificationService.getNonLues(userId));
        } catch (Exception e) {
            log.error("❌ getNonLues userId={}: {}", userId, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── GET count non lues → badge cloche ──
    @GetMapping("/{userId}/count")
    public ResponseEntity<?> countNonLues(@PathVariable Long userId) {
        try {
            return ResponseEntity.ok(notificationService.countNonLues(userId));
        } catch (Exception e) {
            log.error("❌ countNonLues userId={}: {}", userId, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── PUT marquer UNE notification comme lue ──
    @PutMapping("/{id}/lire")
    public ResponseEntity<?> marquerCommeLue(@PathVariable Long id) {
        try {
            notificationService.marquerCommeLue(id);
            return ResponseEntity.ok(Map.of("message", "Notification marquée comme lue"));
        } catch (Exception e) {
            log.error("❌ marquerCommeLue id={}: {}", id, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── PUT marquer TOUTES les notifications d'un user comme lues ──
    @PutMapping("/{userId}/lire-tout")
    public ResponseEntity<?> marquerToutesCommeLues(@PathVariable Long userId) {
        try {
            notificationService.marquerToutesCommeLues(userId);
            return ResponseEntity.ok(Map.of("message", "Toutes les notifications marquées comme lues"));
        } catch (Exception e) {
            log.error("❌ marquerToutesCommeLues userId={}: {}", userId, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── DELETE supprimer les notifications déjà lues ──
    @DeleteMapping("/{userId}/lues")
    public ResponseEntity<?> supprimerLues(@PathVariable Long userId) {
        try {
            notificationService.supprimerLues(userId);
            return ResponseEntity.ok(Map.of("message", "Notifications lues supprimées"));
        } catch (Exception e) {
            log.error("❌ supprimerLues userId={}: {}", userId, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── POST créer une notification simple ──
    @PostMapping
    public ResponseEntity<?> creerNotification(@RequestBody Map<String, Object> body) {
        try {
            Object userIdObj = body.get("userId");
            Object message   = body.get("message");
            Object type      = body.get("type");
            if (userIdObj == null || message == null)
                return ResponseEntity.badRequest().body(Map.of("error", "userId et message requis"));
            Long userId = Long.valueOf(userIdObj.toString());
            notificationService.creerNotification(
                    userId,
                    message.toString(),
                    type != null ? type.toString() : "INFO"
            );
            return ResponseEntity.ok(Map.of("message", "Notification créée"));
        } catch (Exception e) {
            log.error("❌ creerNotification: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── POST envoyer un email + notification ──
    @PostMapping("/send-email")
    public ResponseEntity<?> sendEmail(@RequestBody Map<String, Object> body) {
        try {
            Object userIdObj = body.get("userId");
            Object sujet     = body.get("sujet");
            Object message   = body.get("message");
            if (userIdObj == null || sujet == null || message == null)
                return ResponseEntity.badRequest().body(Map.of("error", "userId, sujet et message requis"));
            Long userId = Long.valueOf(userIdObj.toString());
            notificationService.envoyerEmailEtNotification(
                    userId,
                    sujet.toString(),
                    message.toString()
            );
            return ResponseEntity.ok(Map.of("message", "Email envoyé"));
        } catch (Exception e) {
            log.error("❌ sendEmail: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ══════════════════════════════════════════════════════════════════
    // POST /api/notifications/admin
    //
    // Appelé par CvAtsSection.jsx et OffreDetail.jsx après analyse IA.
    // Notifie TOUS les admins avec type COURS_MANQUANT + titre correct.
    //
    // Body attendu :
    //   {
    //     "type"           : "COURS_MANQUANT",
    //     "candidatId"     : 42,          ← userId du candidat
    //     "candidatNom"    : "Amine C.",
    //     "posteVise"      : "Dev React",
    //     "skillsManquants": ["React", "TypeScript"]
    //   }
    //
    // Réponse : { "nbAdminsNotifies": N }
    // ══════════════════════════════════════════════════════════════════
    @PostMapping("/admin")
    public ResponseEntity<?> notifierAdminsCoursManquant(@RequestBody Map<String, Object> body) {
        try {
            String candidatNom = body.getOrDefault("candidatNom", "Un candidat").toString();
            String posteVise   = body.getOrDefault("posteVise",   "").toString();

            // Récupérer candidatId (Long) — peut être int ou long selon Jackson
            Long candidatId = null;
            Object cidObj = body.get("candidatId");
            if (cidObj != null) {
                try { candidatId = Long.valueOf(cidObj.toString()); } catch (Exception ignored) {}
            }

            // Extraire la liste des skills manquants
            List<String> skillsList = new ArrayList<>();
            Object skillsObj = body.get("skillsManquants");
            if (skillsObj instanceof List<?> list) {
                skillsList = list.stream()
                        .filter(s -> s != null)
                        .map(Object::toString)
                        .collect(Collectors.toList());
            }

            // ✅ FIX : utiliser notifierAdminsCoursManquant() du service
            //    → cette méthode crée la notif AVEC le titre correctement rempli
            //    → l'ancienne version utilisait creerNotification() qui laissait titre=null
            int nbNotifies = notificationService.notifierAdminsCoursManquant(
                    candidatId,
                    candidatNom,
                    posteVise.isBlank() ? null : posteVise,
                    skillsList
            );

            log.info("✅ {} admin(s) notifié(s) — COURS_MANQUANT candidat={}", nbNotifies, candidatNom);

            return ResponseEntity.ok(Map.of(
                    "message",          "Admins notifiés",
                    "nbAdminsNotifies", nbNotifies
            ));

        } catch (Exception e) {
            log.error("❌ notifierAdminsCoursManquant: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ══════════════════════════════════════════════════════════════════
    // GET /api/notifications/admin?type=COURS_MANQUANT
    //
    // Retourne les notifications COURS_MANQUANT pour l'AdminCoursPage.
    // Utilise getNotificationsByType() du service (propre, sans reflection).
    // ══════════════════════════════════════════════════════════════════
    @GetMapping("/admin")
    public ResponseEntity<?> getAdminNotifications(
            @RequestParam(value = "type", defaultValue = "COURS_MANQUANT") String type) {
        try {
            // ✅ FIX : utiliser getNotificationsByType() du service
            //    → plus propre, pas de reflection, utilise findUserIdsByRole
            var notifs = notificationService.getNotificationsByType(type);

            // Enrichir chaque notif avec les champs parsés du message
            List<Map<String, Object>> result = new ArrayList<>();
            for (var n : notifs) {
                String message = n.getMessage() != null ? n.getMessage() : "";

                // Parser candidatNom, posteVise, skills depuis le message formaté
                // Format : "📊 Analyse CV — NOM (poste : POSTE) — Compétences manquantes : sk1, sk2."
                String      candidatNom = "";
                String      posteVise   = "";
                List<String> skills     = new ArrayList<>();

                try {
                    var mNom = java.util.regex.Pattern
                            .compile("Analyse CV[^—]*—\\s*([^(—]+?)(?:\\s*\\(poste|\\s*—)")
                            .matcher(message);
                    if (mNom.find()) candidatNom = mNom.group(1).trim();

                    var mPoste = java.util.regex.Pattern
                            .compile("\\(poste : ([^)]+)\\)")
                            .matcher(message);
                    if (mPoste.find()) posteVise = mPoste.group(1).trim();

                    var mSkills = java.util.regex.Pattern
                            .compile("Comp[^:]+:\\s*([^.]+)\\.")
                            .matcher(message);
                    if (mSkills.find()) {
                        for (String sk : mSkills.group(1).split(",")) {
                            String t = sk.trim();
                            if (!t.isBlank() && !t.equals("non précisées")) skills.add(t);
                        }
                    }
                } catch (Exception ignored) {}

                Map<String, Object> row = new java.util.LinkedHashMap<>();
                row.put("id",             n.getId());
                row.put("titre",          n.getTitre());
                row.put("message",        message);
                row.put("type",           n.getType());
                row.put("lu",             n.isLu());
                row.put("dateCreation",   n.getDateCreation() != null ? n.getDateCreation().toString() : null);
                row.put("lienId",         n.getLienId());   // = candidatUserId
                row.put("candidatId",     n.getLienId());   // alias pratique pour le frontend
                row.put("candidatNom",    candidatNom);
                row.put("posteVise",      posteVise);
                row.put("skillsManquants", skills);
                result.add(row);
            }

            return ResponseEntity.ok(result);

        } catch (Exception e) {
            log.error("❌ getAdminNotifications type={}: {}", type, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}