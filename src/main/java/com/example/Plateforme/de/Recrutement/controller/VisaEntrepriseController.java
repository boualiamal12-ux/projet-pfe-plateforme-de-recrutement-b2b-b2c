package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.Service.DemandevisaService;
import com.example.Plateforme.de.Recrutement.Service.NotificationService;
import com.example.Plateforme.de.Recrutement.model.Demandevisa;
import com.example.Plateforme.de.Recrutement.repository.CandidatRepository;
import com.example.Plateforme.de.Recrutement.repository.UserRepository;
import com.example.Plateforme.de.Recrutement.enums.Role;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * VisaEntrepriseController — ENRICHI ✅
 *
 * Nouvelles fonctionnalités :
 *   • POST /api/visa-entreprise/{id}/notifier-upload
 *       → Appelé par DemandeVisaController après upload d'un doc candidat
 *       → Envoie notification aux admins : "Le candidat X a uploadé un document"
 *
 *   • GET /api/visa-entreprise/admin/stats
 *       → Stats consolidées pour le panneau admin
 *
 *   • PUT /api/visa-entreprise/{id}/statut
 *       → Enrichi : notifications automatiques candidat (existant) +
 *         log de l'historique des notifications
 */
@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/visa-entreprise")
@CrossOrigin(origins = "http://localhost:3000")
public class VisaEntrepriseController {

    private final DemandevisaService  demandevisaService;
    private final NotificationService notificationService;
    private final CandidatRepository  candidatRepository;
    private final UserRepository      userRepository;

    // ─────────────────────────────────────────────────────────────
    // GET /api/visa-entreprise/admin/all
    // ─────────────────────────────────────────────────────────────
    @GetMapping("/admin/all")
    public ResponseEntity<?> getAllForAdmin() {
        try {
            List<?> raw = demandevisaService.getAllDemandes();
            List<Map<String, Object>> result = new ArrayList<>();

            for (Object obj : raw) {
                if (obj instanceof Demandevisa demande) {
                    result.add(toAdminMap(demande));
                } else if (obj instanceof Map) {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> m = new HashMap<>((Map<String, Object>) obj);
                    enrichWithCandidatUserId(m);
                    result.add(m);
                }
            }

            log.info("✅ /visa-entreprise/admin/all → {} demandes", result.size());
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("❌ getAllForAdmin: {}", e.getMessage());
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ─────────────────────────────────────────────────────────────
    // GET /api/visa-entreprise/admin/stats
    // Retourne les compteurs pour le dashboard admin
    // ─────────────────────────────────────────────────────────────
    @GetMapping("/admin/stats")
    public ResponseEntity<?> getStats() {
        try {
            List<?> raw = demandevisaService.getAllDemandes();
            long total      = raw.size();
            long enAttente  = raw.stream().filter(o -> "EN_ATTENTE".equals(getStatut(o))).count();
            long enCours    = raw.stream().filter(o -> "EN_COURS".equals(getStatut(o))).count();
            long approuvees = raw.stream().filter(o -> "APPROUVEE".equals(getStatut(o))).count();
            long rejetees   = raw.stream().filter(o -> "REJETEE".equals(getStatut(o))).count();

            return ResponseEntity.ok(Map.of(
                    "total",      total,
                    "enAttente",  enAttente,
                    "enCours",    enCours,
                    "approuvees", approuvees,
                    "rejetees",   rejetees
            ));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ─────────────────────────────────────────────────────────────
    // PUT /api/visa-entreprise/{id}/statut
    // Body : { "statut": "APPROUVEE", "noteAdmin": "..." }
    // ✅ Envoie notification + email au candidat automatiquement
    // ─────────────────────────────────────────────────────────────
    @PutMapping("/{id}/statut")
    public ResponseEntity<?> updateStatut(@PathVariable Long id,
                                          @RequestBody Map<String, String> body) {
        try {
            String nouveauStatut = body.get("statut");
            String noteAdmin     = body.getOrDefault("noteAdmin", "");

            // 1. Mise à jour BDD
            Object updated = demandevisaService.updateStatutAvecNote(id, nouveauStatut, noteAdmin);

            // 2. Notifications candidat (non bloquant)
            try {
                sendVisaNotificationsToCandidat(id, nouveauStatut, noteAdmin);
            } catch (Exception notifEx) {
                log.warn("⚠️ Notification candidat échouée (non bloquant): {}", notifEx.getMessage());
            }

            log.info("✅ Statut visa {} → {} | note={}", id, nouveauStatut, noteAdmin);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            log.error("❌ updateStatut visa {}: {}", id, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ─────────────────────────────────────────────────────────────
    // ✅ NOUVEAU — POST /api/visa-entreprise/{id}/notifier-upload
    //
    // Appelé automatiquement depuis DemandeVisaController quand un
    // candidat uploade un document (PUT /api/visa/documents/{docId}).
    //
    // Body : { "candidatNom": "Amine C.", "nomDocument": "Passeport" }
    //
    // → Envoie une notification à TOUS les admins de la plateforme
    //   pour qu'ils sachent qu'un dossier est prêt à traiter.
    // ─────────────────────────────────────────────────────────────
    @PostMapping("/{id}/notifier-upload")
    public ResponseEntity<?> notifierUploadAdmin(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        try {
            String candidatNom  = body.getOrDefault("candidatNom", "Un candidat");
            String nomDocument  = body.getOrDefault("nomDocument", "un document");

            String message = String.format(
                    "📄 %s a uploadé \"%s\" pour la demande de visa #%d — dossier à vérifier.",
                    candidatNom, nomDocument, id
            );

            // Notifier tous les utilisateurs ayant le rôle ADMIN
            int nbNotifies = 0;
            try {
                List<?> admins = userRepository.findByRole(Role.ADMIN);
                for (Object adminObj : admins) {
                    try {
                        // Utilise reflection ou cast selon votre modèle Utilisateur
                        Long adminUserId = getIdFromUser(adminObj);
                        if (adminUserId != null) {
                            notificationService.creerNotification(adminUserId, message, "UPLOAD_DOCUMENT_VISA");
                            nbNotifies++;
                        }
                    } catch (Exception ignored) {}
                }
            } catch (Exception e) {
                log.warn("⚠️ Impossible de charger les admins: {}", e.getMessage());
            }

            log.info("✅ {} admin(s) notifié(s) — upload doc visa #{}: {}", nbNotifies, id, nomDocument);
            return ResponseEntity.ok(Map.of(
                    "message",     "Admins notifiés",
                    "nbNotifies",  nbNotifies,
                    "notification", message
            ));
        } catch (Exception e) {
            log.error("❌ notifierUploadAdmin visa#{}: {}", id, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ─────────────────────────────────────────────────────────────
    // POST /api/visa-entreprise/demande
    // ─────────────────────────────────────────────────────────────
    @PostMapping("/demande")
    public ResponseEntity<?> creerDemande(@RequestBody Map<String, Object> body) {
        try {
            Demandevisa demande = new Demandevisa();

            if (body.get("candidatId") != null)
                demande.setCandidatId(Long.valueOf(body.get("candidatId").toString()));
            if (body.get("pays") != null)
                demande.setPays(body.get("pays").toString());
            if (body.get("entrepriseNom") != null)
                demande.setCandidatPoste(body.get("entrepriseNom").toString());
            if (body.get("poste") != null)
                demande.setCandidatPoste(
                        (body.get("entrepriseNom") != null ? body.get("entrepriseNom") + " — " : "")
                                + body.get("poste").toString()
                );
            if (body.get("message") != null)
                demande.setNoteEntreprise(body.get("message").toString());

            if (demande.getCandidatId() != null) {
                candidatRepository.findById(demande.getCandidatId()).ifPresent(c -> {
                    String nom = ((c.getPrenom() != null ? c.getPrenom() : "") + " "
                            + (c.getNom() != null ? c.getNom() : "")).trim();
                    demande.setCandidatNom(nom.isBlank() ? "Candidat #" + c.getId() : nom);
                });
            }

            demande.setStatut(body.getOrDefault("statut", "EN_ATTENTE").toString());

            if (body.get("dateDebut") != null && !body.get("dateDebut").toString().isBlank()) {
                try { demande.setDateDebut(LocalDate.parse(body.get("dateDebut").toString())); }
                catch (Exception ignored) {}
            }

            Object saved = demandevisaService.createDemande(demande);
            log.info("✅ Demande visa entreprise créée — candidatId={} pays={}", demande.getCandidatId(), demande.getPays());
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            log.error("❌ creerDemande visa-entreprise: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ─────────────────────────────────────────────────────────────
    // Helpers privés
    // ─────────────────────────────────────────────────────────────

    private Map<String, Object> toAdminMap(Demandevisa d) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id",             d.getId());
        m.put("candidatNom",    d.getCandidatNom()    != null ? d.getCandidatNom()   : "—");
        m.put("candidatPoste",  d.getCandidatPoste()  != null ? d.getCandidatPoste() : "—");
        m.put("entrepriseNom",  d.getCandidatPoste()  != null ? d.getCandidatPoste() : "—");
        m.put("pays",           d.getPays()            != null ? d.getPays()          : "—");
        m.put("statut",         d.getStatut()          != null ? d.getStatut()        : "EN_ATTENTE");
        m.put("noteAdmin",      d.getNoteEntreprise()  != null ? d.getNoteEntreprise() : "");
        m.put("dateCreation",   d.getDateCreation()    != null
                ? d.getDateCreation().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")) : "—");
        m.put("documents",      new HashMap<>());
        m.put("autresDocuments", new ArrayList<>());

        Long candidatUserId = null;
        if (d.getCandidatId() != null) {
            try {
                candidatUserId = candidatRepository.findById(d.getCandidatId())
                        .map(c -> c.getUser() != null ? c.getUser().getId() : null)
                        .orElse(null);
            } catch (Exception ignored) {}
        }
        m.put("candidatUserId", candidatUserId);
        return m;
    }

    private void enrichWithCandidatUserId(Map<String, Object> m) {
        if (m.containsKey("candidatUserId")) return;
        Object candidatIdObj = m.get("candidatId");
        if (candidatIdObj == null) { m.put("candidatUserId", null); return; }
        try {
            Long candidatId = Long.valueOf(candidatIdObj.toString());
            Long userId = candidatRepository.findById(candidatId)
                    .map(c -> c.getUser() != null ? c.getUser().getId() : null).orElse(null);
            m.put("candidatUserId", userId);
        } catch (Exception e) {
            m.put("candidatUserId", null);
        }
    }

    /**
     * Envoie notification plateforme + email au CANDIDAT selon le nouveau statut.
     */
    private void sendVisaNotificationsToCandidat(Long demandeId, String statut, String noteAdmin) {
        demandevisaService.getAllDemandes().stream()
                .filter(obj -> {
                    if (obj instanceof Demandevisa d) return demandeId.equals(d.getId());
                    if (obj instanceof Map<?, ?> m) {
                        Object id = m.get("id");
                        return id != null && demandeId.equals(Long.valueOf(id.toString()));
                    }
                    return false;
                })
                .findFirst()
                .ifPresent(obj -> {
                    Long   candidatId    = null;
                    String entrepriseNom = "";

                    if (obj instanceof Demandevisa d) {
                        candidatId    = d.getCandidatId();
                        entrepriseNom = d.getCandidatPoste() != null ? d.getCandidatPoste() : "";
                    } else if (obj instanceof Map<?, ?> m) {
                        Object cid = m.get("candidatId");
                        if (cid != null) candidatId = Long.valueOf(cid.toString());
                        Object enom = m.get("entrepriseNom");
                        if (enom != null) entrepriseNom = enom.toString();
                    }

                    if (candidatId == null) return;

                    final Long   finalCandidatId    = candidatId;
                    final String finalEntrepriseNom = entrepriseNom;

                    Long userId = null;
                    try {
                        userId = candidatRepository.findById(finalCandidatId)
                                .map(c -> c.getUser() != null ? c.getUser().getId() : null).orElse(null);
                    } catch (Exception ignored) {}

                    if (userId == null) return;

                    // Message selon statut
                    String entLabel = finalEntrepriseNom.isBlank()
                            ? "" : " pour \"" + finalEntrepriseNom + "\"";

                    String msg = switch (statut) {
                        case "EN_COURS"  -> "⏱ Votre demande de visa" + entLabel + " est en cours de traitement par l'administration."
                                + (noteAdmin.isBlank() ? "" : "\n📝 Note : " + noteAdmin);
                        case "APPROUVEE" -> "🎉 Bonne nouvelle ! Votre demande de visa" + entLabel + " a été approuvée !"
                                + (noteAdmin.isBlank() ? "" : "\n📝 Note : " + noteAdmin);
                        case "REJETEE"   -> "❌ Votre demande de visa" + entLabel + " a été rejetée."
                                + (noteAdmin.isBlank() ? "" : "\n📝 Motif : " + noteAdmin);
                        case "EN_ATTENTE" -> "📋 Votre demande de visa" + entLabel + " a été reçue. Elle sera traitée prochainement.";
                        default -> null;
                    };

                    if (msg == null) return;

                    final Long   finalUserId = userId;
                    final String finalMsg    = msg;

                    // Notification plateforme
                    try {
                        notificationService.creerNotification(finalUserId, finalMsg, "DEMANDE_VISA");
                    } catch (Exception e) {
                        log.warn("⚠️ Notif plateforme visa userId={}: {}", finalUserId, e.getMessage());
                    }

                    // Email
                    try {
                        String sujet = switch (statut) {
                            case "APPROUVEE"  -> "✅ Visa approuvé — RecruitPro";
                            case "REJETEE"    -> "❌ Visa rejeté — RecruitPro";
                            case "EN_COURS"   -> "⏱ Visa en cours de traitement — RecruitPro";
                            default           -> "📋 Mise à jour de votre demande de visa — RecruitPro";
                        };
                        notificationService.envoyerEmailEtNotification(finalUserId, sujet, finalMsg);
                    } catch (Exception e) {
                        log.warn("⚠️ Email visa userId={}: {}", finalUserId, e.getMessage());
                    }
                });
    }

    private String getStatut(Object obj) {
        if (obj instanceof Demandevisa d) return d.getStatut();
        if (obj instanceof Map<?, ?> m) {
            Object s = m.get("statut");
            return s != null ? s.toString() : null;
        }
        return null;
    }

    /** Extrait l'id d'un objet Utilisateur via reflection (évite la dépendance directe). */
    @SuppressWarnings("unchecked")
    private Long getIdFromUser(Object userObj) {
        try {
            return (Long) userObj.getClass().getMethod("getId").invoke(userObj);
        } catch (Exception e) {
            if (userObj instanceof Map<?, ?> m) {
                Object id = m.get("id");
                return id != null ? Long.valueOf(id.toString()) : null;
            }
            return null;
        }
    }
}