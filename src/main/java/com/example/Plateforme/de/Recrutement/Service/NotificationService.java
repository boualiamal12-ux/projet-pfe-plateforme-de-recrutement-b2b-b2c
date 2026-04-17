package com.example.Plateforme.de.Recrutement.Service;

import com.example.Plateforme.de.Recrutement.enums.Role;
import com.example.Plateforme.de.Recrutement.model.Notification;
import com.example.Plateforme.de.Recrutement.repository.CandidatRepository;
import com.example.Plateforme.de.Recrutement.repository.NotificationRepository;
import com.example.Plateforme.de.Recrutement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository         userRepository;
    private final CandidatRepository     candidatRepository;
    private final EmailService           emailService;

    // ──────────────────────────────────────────────────────────────
    //  1. NOUVELLE OFFRE → notifier les candidats (opt-in)
    // ──────────────────────────────────────────────────────────────
    public void notifierTousLesCandidats(Long offreId,
                                         String titreOffre,
                                         String nomEntreprise) {
        try {
            List<Long> allCandidatUserIds =
                    userRepository.findUserIdsByRole(Role.CANDIDAT);

            if (allCandidatUserIds.isEmpty()) return;

            List<Long> filteredUserIds = allCandidatUserIds.stream()
                    .filter(userId -> {
                        try {
                            return candidatRepository.findByUser_Id(userId)
                                    .map(c -> c.isNotifNouvelleOffre())
                                    .orElse(true);
                        } catch (Exception e) {
                            return true;
                        }
                    })
                    .toList();

            if (filteredUserIds.isEmpty()) return;

            String titre = "Nouvelle offre : " + titreOffre;
            String message = (nomEntreprise != null && !nomEntreprise.isBlank())
                    ? nomEntreprise + " vient de publier : \"" + titreOffre + "\". Postulez maintenant !"
                    : "Nouvelle offre : \"" + titreOffre + "\". Postulez maintenant !";

            List<Notification> notifications = filteredUserIds.stream()
                    .map(userId -> Notification.builder()
                            .userId(userId)
                            .type("NOUVELLE_OFFRE")
                            .titre(titre)
                            .message(message)
                            .lienId(offreId)
                            .lu(false)
                            .build())
                    .toList();

            notificationRepository.saveAll(notifications);
            log.info("✅ {} notifications NOUVELLE_OFFRE → offreId={}", notifications.size(), offreId);

        } catch (Exception e) {
            log.error("❌ notifierTousLesCandidats offreId={}: {}", offreId, e.getMessage());
        }
    }

    // ──────────────────────────────────────────────────────────────
    //  2. NOUVELLE CANDIDATURE → notifier l'entreprise
    // ──────────────────────────────────────────────────────────────
    public void notifierEntreprise(Long entrepriseUserId,
                                   Long candidatureId,
                                   String candidatNom,
                                   String titreOffre) {
        try {
            if (entrepriseUserId == null) return;

            String nomAffiche = (candidatNom != null && !candidatNom.isBlank())
                    ? candidatNom : "Un candidat";

            Notification notification = Notification.builder()
                    .userId(entrepriseUserId)
                    .type("NOUVELLE_CANDIDATURE")
                    .titre("Nouvelle candidature reçue")
                    .message(nomAffiche + " a postulé à \"" + titreOffre
                            + "\". Consultez sa candidature dès maintenant.")
                    .lienId(candidatureId)
                    .lu(false)
                    .build();

            notificationRepository.save(notification);
            log.info("✅ Notification NOUVELLE_CANDIDATURE → entrepriseUserId={}", entrepriseUserId);

        } catch (Exception e) {
            log.error("❌ notifierEntreprise candidatureId={}: {}", candidatureId, e.getMessage());
        }
    }

    // ──────────────────────────────────────────────────────────────
    //  3. VISA CRÉÉ → notifier le candidat
    // ──────────────────────────────────────────────────────────────
    public void notifierCandidatVisaCreee(Long candidatUserId,
                                          Long demandeVisaId,
                                          String typeVisa,
                                          String pays,
                                          int nbDocuments) {
        try {
            if (candidatUserId == null) return;

            String message = String.format(
                    "✈️ Votre employeur a initié une demande de visa %s pour %s. " +
                            "Rendez-vous dans \"Mes Visas\" pour uploader vos %d document(s) requis.",
                    typeVisa != null ? typeVisa : "Travail",
                    pays     != null ? pays     : "destination",
                    nbDocuments
            );

            Notification notification = Notification.builder()
                    .userId(candidatUserId)
                    .type("DEMANDE_VISA")
                    .titre("✈️ Demande de visa initiée par votre employeur")
                    .message(message)
                    .lienId(demandeVisaId)
                    .lu(false)
                    .build();

            notificationRepository.save(notification);
            log.info("✅ Notification DEMANDE_VISA → candidatUserId={} demandeId={}",
                    candidatUserId, demandeVisaId);

        } catch (Exception e) {
            log.error("❌ notifierCandidatVisaCreee demandeId={}: {}", demandeVisaId, e.getMessage());
        }
    }

    // ──────────────────────────────────────────────────────────────
    //  4. UPLOAD DOC → notifier tous les admins
    // ──────────────────────────────────────────────────────────────
    public void notifierAdminsUploadDoc(Long demandeId,
                                        String candidatNom,
                                        String nomDocument) {
        try {
            List<Long> adminIds = userRepository.findUserIdsByRole(Role.ADMIN);

            if (adminIds.isEmpty()) {
                log.info("ℹ️ Aucun admin trouvé pour notification upload visa #{}", demandeId);
                return;
            }

            String nom = (candidatNom != null && !candidatNom.isBlank()) ? candidatNom : "Un candidat";
            String doc = (nomDocument != null && !nomDocument.isBlank()) ? nomDocument : "un document";

            String message = String.format(
                    "📄 %s a soumis \"%s\" pour la demande visa #%d. Vérifiez le dossier.",
                    nom, doc, demandeId
            );

            List<Notification> notifs = adminIds.stream()
                    .map(adminId -> Notification.builder()
                            .userId(adminId)
                            .type("UPLOAD_DOCUMENT_VISA")
                            .titre("📄 Nouveau document visa soumis")
                            .message(message)
                            .lienId(demandeId)
                            .lu(false)
                            .build())
                    .toList();

            notificationRepository.saveAll(notifs);
            log.info("✅ {} admin(s) notifié(s) — upload doc \"{}\" visa #{}", notifs.size(), doc, demandeId);

        } catch (Exception e) {
            log.error("❌ notifierAdminsUploadDoc demandeId={}: {}", demandeId, e.getMessage());
        }
    }

    // ──────────────────────────────────────────────────────────────
    //  5. OFFRE FERMÉE → notifier les candidats qui ont postulé
    // ──────────────────────────────────────────────────────────────
    public void notifierCandidatsOffreFermee(Long offreId,
                                             String titreOffre,
                                             java.util.List<Long> candidatUserIds) {
        try {
            if (candidatUserIds == null || candidatUserIds.isEmpty()) return;

            String message = String.format(
                    "L'offre \"%s\" a été clôturée. Consultez votre espace candidatures pour plus de détails.",
                    titreOffre
            );

            List<Notification> notifications = candidatUserIds.stream()
                    .map(userId -> Notification.builder()
                            .userId(userId)
                            .type("OFFRE_FERMEE")
                            .titre("🔒 Offre clôturée : " + titreOffre)
                            .message(message)
                            .lienId(offreId)
                            .lu(false)
                            .build())
                    .toList();

            notificationRepository.saveAll(notifications);
            log.info("✅ {} notifications OFFRE_FERMEE → offreId={}", notifications.size(), offreId);

        } catch (Exception e) {
            log.error("❌ notifierCandidatsOffreFermee offreId={}: {}", offreId, e.getMessage());
        }
    }

    // ──────────────────────────────────────────────────────────────
    //  6. COURS MANQUANT → notifier tous les admins
    //
    //  Appelé depuis NotificationController POST /notifications/admin
    //  après analyse IA du CV du candidat (CvAtsSection, OffreDetail).
    //
    //  ✅ FIX : cette méthode set le TITRE correctement dans le builder
    //     → le NotificationBell admin affiche bien le titre
    //
    //  @param candidatId       userId du candidat (stocké dans lienId)
    //  @param candidatNom      nom affiché dans la notif
    //  @param posteVise        poste analysé (peut être null)
    //  @param skillsManquants  liste des compétences à développer
    //  @return nombre d'admins notifiés
    // ──────────────────────────────────────────────────────────────
    public int notifierAdminsCoursManquant(Long candidatId,
                                           String candidatNom,
                                           String posteVise,
                                           List<String> skillsManquants) {
        try {
            List<Long> adminIds = userRepository.findUserIdsByRole(Role.ADMIN);
            if (adminIds.isEmpty()) {
                log.info("ℹ️ Aucun admin pour COURS_MANQUANT candidat={}", candidatNom);
                return 0;
            }

            String nom    = (candidatNom != null && !candidatNom.isBlank()) ? candidatNom : "Un candidat";
            String poste  = (posteVise   != null && !posteVise.isBlank())   ? posteVise   : null;
            String skills = (skillsManquants != null && !skillsManquants.isEmpty())
                    ? String.join(", ", skillsManquants.stream().limit(8).toList())
                    : "non précisées";

            // Message détaillé visible quand l'admin ouvre la notif
            String message = String.format(
                    "📊 Analyse CV — %s%s — Compétences manquantes : %s.",
                    nom,
                    poste != null ? " (poste : " + poste + ")" : "",
                    skills
            );

            // ✅ Titre court affiché dans le badge NotificationBell
            String titre = "📊 Analyse CV : compétences manquantes détectées";

            List<Notification> notifs = adminIds.stream()
                    .map(adminId -> Notification.builder()
                            .userId(adminId)
                            .type("COURS_MANQUANT")
                            .titre(titre)           // ✅ titre correctement rempli
                            .message(message)
                            .lienId(candidatId)     // lienId = candidatUserId
                            .lu(false)
                            .dateCreation(LocalDateTime.now())
                            .build())
                    .toList();

            notificationRepository.saveAll(notifs);
            log.info("✅ {} admin(s) notifié(s) COURS_MANQUANT — candidat={} skills={}",
                    notifs.size(), nom, skills);
            return notifs.size();

        } catch (Exception e) {
            log.error("❌ notifierAdminsCoursManquant candidat={}: {}", candidatNom, e.getMessage());
            return 0;
        }
    }

    // ──────────────────────────────────────────────────────────────
    //  7. GET notifications filtrées par type (pour l'admin)
    //
    //  Utilisé par NotificationController GET /notifications/admin
    //  Retourne les notifs du premier admin filtrées par type.
    // ──────────────────────────────────────────────────────────────
    public List<Notification> getNotificationsByType(String type) {
        try {
            List<Long> adminIds = userRepository.findUserIdsByRole(Role.ADMIN);
            if (adminIds.isEmpty()) return List.of();

            Long adminId = adminIds.get(0);
            return notificationRepository
                    .findByUserIdAndTypeOrderByDateCreationDesc(adminId, type);

        } catch (Exception e) {
            log.error("❌ getNotificationsByType type={}: {}", type, e.getMessage());
            return List.of();
        }
    }

    // ──────────────────────────────────────────────────────────────
    //  Lecture / gestion
    // ──────────────────────────────────────────────────────────────
    public List<Notification> getMesNotifications(Long userId) {
        return notificationRepository.findByUserIdOrderByDateCreationDesc(userId);
    }

    public List<Notification> getNonLues(Long userId) {
        return notificationRepository.findByUserIdAndLuFalseOrderByDateCreationDesc(userId);
    }

    public Map<String, Long> countNonLues(Long userId) {
        return Map.of("count", notificationRepository.countByUserIdAndLuFalse(userId));
    }

    public void marquerCommeLue(Long notifId) {
        notificationRepository.markAsRead(notifId);
    }

    public void marquerToutesCommeLues(Long userId) {
        notificationRepository.markAllAsRead(userId);
    }

    public void supprimerLues(Long userId) {
        notificationRepository.deleteByUserIdAndLuTrue(userId);
    }

    // ──────────────────────────────────────────────────────────────
    //  Helpers génériques
    // ──────────────────────────────────────────────────────────────

    /**
     * Crée une notification simple avec titre automatique selon le type.
     * ✅ FIX : ajout du titre dans le builder (était null avant)
     */
    public void creerNotification(Long userId, String message, String type) {
        try {
            if (userId == null) return;

            // ✅ FIX : titre automatique selon le type pour que NotificationBell l'affiche
            String titre = switch (type) {
                case "COURS_MANQUANT"       -> "📊 Analyse CV : compétences manquantes détectées";
                case "UPLOAD_DOCUMENT_VISA" -> "📄 Nouveau document visa soumis";
                case "NOUVELLE_OFFRE"       -> "Nouvelle offre disponible";
                case "NOUVELLE_CANDIDATURE" -> "Nouvelle candidature reçue";
                case "DEMANDE_VISA"         -> "✈️ Mise à jour de votre demande visa";
                case "OFFRE_FERMEE"         -> "🔒 Offre clôturée";
                default                     -> "Notification";
            };

            Notification notif = Notification.builder()
                    .userId(userId)
                    .type(type)
                    .titre(titre)           // ✅ titre correctement rempli
                    .message(message)
                    .lu(false)
                    .dateCreation(LocalDateTime.now())
                    .build();

            notificationRepository.save(notif);
            log.info("✅ Notification créée userId={} type={}", userId, type);

        } catch (Exception e) {
            log.error("❌ creerNotification userId={}: {}", userId, e.getMessage());
            throw e;
        }
    }

    /**
     * Envoie un email HTML + crée une notification plateforme.
     * Appelé par VisaEntrepriseController après changement de statut.
     */
    public void envoyerEmailEtNotification(Long userId, String sujet, String message) {
        // 1. Notification plateforme
        try {
            creerNotification(userId, message, "DEMANDE_VISA");
        } catch (Exception e) {
            log.warn("⚠️ Notification plateforme échouée userId={}: {}", userId, e.getMessage());
        }

        // 2. Email HTML
        try {
            userRepository.findById(userId).ifPresent(user -> {
                if (user.getEmail() != null && !user.getEmail().isBlank()) {
                    emailService.sendHtmlEmail(user.getEmail(), sujet, buildHtmlVisa(message));
                    log.info("✅ Email visa envoyé à {}", user.getEmail());
                }
            });
        } catch (Exception e) {
            log.warn("⚠️ Email échoué userId={}: {}", userId, e.getMessage());
        }
    }

    // ── Template HTML email visa ──
    private String buildHtmlVisa(String message) {
        String couleur = message.contains("approuvée") || message.contains("approuvé") ? "#059669"
                : message.contains("rejetée")   || message.contains("rejeté")   ? "#dc2626"
                : "#2563eb";
        String emoji   = message.contains("approuv") ? "✅"
                : message.contains("rejet")   ? "❌"
                : "⏱";
        String msgHtml = message.replace("\n", "<br>");

        return "<div style=\"font-family:Arial,sans-serif;padding:30px;background:#f0f4f8;\">"
                + "  <div style=\"background:#fff;border-radius:16px;padding:28px;max-width:540px;"
                +              "margin:auto;border-top:5px solid " + couleur + ";\">"
                + "    <h2 style=\"color:#0f172a;margin-top:0;\">" + emoji + " Mise à jour de votre demande de visa</h2>"
                + "    <p style=\"color:#334155;font-size:15px;line-height:1.6;\">" + msgHtml + "</p>"
                + "    <a href=\"http://localhost:3000/dashboard\" "
                +        "style=\"display:inline-block;margin-top:20px;background:" + couleur + ";"
                +              "color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;"
                +              "font-weight:700;font-size:14px;\">Voir mon tableau de bord</a>"
                + "    <p style=\"margin-top:28px;font-size:12px;color:#94a3b8;\">RecruitPro</p>"
                + "  </div>"
                + "</div>";
    }
}