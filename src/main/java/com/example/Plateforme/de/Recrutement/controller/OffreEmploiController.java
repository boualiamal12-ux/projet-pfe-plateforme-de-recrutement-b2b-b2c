package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.Service.NotificationService;
import com.example.Plateforme.de.Recrutement.Service.OffreEmploiService;
import com.example.Plateforme.de.Recrutement.model.Entreprise;
import com.example.Plateforme.de.Recrutement.model.OffreEmploi;
import com.example.Plateforme.de.Recrutement.repository.EntrepriseRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequestMapping("/api/offres")
@CrossOrigin(origins = "http://localhost:3000")
public class OffreEmploiController {

    @Autowired
    private OffreEmploiService service;

    @Autowired
    private EntrepriseRepository entrepriseRepository;

    @Autowired
    private NotificationService notificationService;

    // ─────────────────────────────────────────────────────────────
    //  POST — créer une offre
    // ─────────────────────────────────────────────────────────────
    @PostMapping
    public ResponseEntity<?> createOffre(@RequestBody Map<String, Object> body) {
        try {
            Long userId = Long.valueOf(body.get("entrepriseId").toString());

            Entreprise entreprise = entrepriseRepository.findByUserId(userId)
                    .orElseThrow(() -> new RuntimeException("Profil entreprise introuvable pour userId=" + userId));

            OffreEmploi offre = new OffreEmploi();
            offre.setTitre(body.get("titre").toString());
            offre.setLocalisation(body.get("localisation").toString());
            offre.setStatut(body.getOrDefault("statut", "ouverte").toString());
            if (body.get("description") != null) offre.setDescription(body.get("description").toString());
            if (body.get("typeContrat") != null) {
                try {
                    offre.setTypeContrat(com.example.Plateforme.de.Recrutement.enums.TypeContrat
                            .valueOf(body.get("typeContrat").toString()));
                } catch (Exception ignored) {}
            }
            if (body.get("salaireMin") != null && !body.get("salaireMin").toString().isBlank())
                offre.setSalaireMin(Double.parseDouble(body.get("salaireMin").toString()));
            if (body.get("salaireMax") != null && !body.get("salaireMax").toString().isBlank())
                offre.setSalaireMax(Double.parseDouble(body.get("salaireMax").toString()));
            if (body.get("nombrePostes") != null)
                offre.setNombrePostes(Integer.parseInt(body.get("nombrePostes").toString()));
            if (body.get("dateExpiration") != null && !body.get("dateExpiration").toString().isBlank())
                offre.setDateExpiration(java.time.LocalDate.parse(body.get("dateExpiration").toString()));
            if (body.get("competencesRequises") != null)
                offre.setCompetencesRequises(body.get("competencesRequises").toString());

            offre.setEntrepriseId(entreprise.getId());   // ✅ PK de la table entreprise
            offre.setNomEntreprise(entreprise.getNomEntreprise());

            OffreEmploi saved = service.createOffre(offre);

            notificationService.notifierTousLesCandidats(
                    saved.getId(),
                    saved.getTitre(),
                    saved.getNomEntreprise()
            );

            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (Exception e) {
            log.error("❌ Erreur création offre: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ─────────────────────────────────────────────────────────────
    //  GET /entreprise/{userId}
    // ─────────────────────────────────────────────────────────────
    @GetMapping("/entreprise/{userId}")
    public ResponseEntity<?> getOffresParEntreprise(@PathVariable Long userId) {
        try {
            Entreprise entreprise = entrepriseRepository.findByUserId(userId)
                    .orElseThrow(() -> new RuntimeException("Profil entreprise introuvable pour userId=" + userId));

            List<OffreEmploi> offres = service.getOffresByEntreprise(entreprise.getId());
            return ResponseEntity.ok(offres);
        } catch (Exception e) {
            log.error("❌ Erreur chargement offres entreprise userId={}: {}", userId, e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Erreur de chargement: " + e.getMessage());
        }
    }

    // ─────────────────────────────────────────────────────────────
    //  GET /ouvertes — toutes les offres ouvertes (candidats) avec filtrage
    // ─────────────────────────────────────────────────────────────
    @GetMapping("/ouvertes")
    public ResponseEntity<?> getOuvertes() {
        try {
            List<OffreEmploi> offres = service.getOffresOuvertes();

            // Filtrer les offres qui ont une entreprise valide
            List<Map<String, Object>> result = offres.stream()
                    .filter(offre -> {
                        try {
                            // Vérifier si l'entreprise existe toujours
                            if (offre.getEntrepriseId() == null) {
                                log.warn("⚠️ Offre {} a un entrepriseId null, ignorée", offre.getId());
                                return false;
                            }
                            // Tenter d'accéder à l'entreprise pour vérifier son existence
                            if (offre.getEntreprise() != null) {
                                offre.getEntreprise().getId(); // Force la vérification
                                return true;
                            }
                            return false;
                        } catch (Exception e) {
                            log.warn("⚠️ Offre {} référence une entreprise inexistante (id={}), ignorée: {}",
                                    offre.getId(), offre.getEntrepriseId(), e.getMessage());
                            return false;
                        }
                    })
                    .map(o -> {
                        Map<String, Object> map = new LinkedHashMap<>();
                        map.put("id",            o.getId());
                        map.put("titre",         o.getTitre());
                        map.put("localisation",  o.getLocalisation());
                        map.put("typeContrat",   o.getTypeContrat());
                        map.put("statut",        o.getStatut());
                        map.put("salaireMin",    o.getSalaireMin());
                        map.put("salaireMax",    o.getSalaireMax());
                        map.put("dateExpiration",o.getDateExpiration());
                        map.put("nombrePostes",  o.getNombrePostes());
                        map.put("description",   o.getDescription());
                        map.put("entrepriseId",  o.getEntrepriseId());

                        // ✅ FIX: toujours récupérer le nomEntreprise depuis la table entreprise
                        // pour éviter que le nom de l'admin s'affiche à la place
                        String nomEntreprise = null;
                        try {
                            if (o.getEntreprise() != null && o.getEntreprise().getNomEntreprise() != null
                                    && !o.getEntreprise().getNomEntreprise().isBlank()) {
                                nomEntreprise = o.getEntreprise().getNomEntreprise();
                            } else if (o.getEntrepriseId() != null) {
                                nomEntreprise = entrepriseRepository.findById(o.getEntrepriseId())
                                        .map(Entreprise::getNomEntreprise)
                                        .orElse(o.getNomEntreprise());
                            }
                        } catch (Exception e) {
                            nomEntreprise = o.getNomEntreprise();
                        }
                        // Fallback sur le champ stocké si toujours null
                        if (nomEntreprise == null || nomEntreprise.isBlank()) {
                            nomEntreprise = o.getNomEntreprise();
                        }
                        map.put("nomEntreprise", nomEntreprise);

                        // Ajouter l'userId de l'entreprise si disponible
                        try {
                            if (o.getEntreprise() != null && o.getEntreprise().getUser() != null) {
                                map.put("entrepriseUserId", o.getEntreprise().getUser().getId());
                            }
                        } catch (Exception ignored) {
                            // Ignorer les erreurs d'accès à l'utilisateur
                        }
                        return map;
                    })
                    .collect(Collectors.toList());

            log.info("✅ {} offres ouvertes retournées (sur {} totales)", result.size(), offres.size());
            return ResponseEntity.ok(result);

        } catch (Exception e) {
            log.error("❌ Erreur récupération offres ouvertes: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Erreur lors du chargement des offres: " + e.getMessage()));
        }
    }

    // ─────────────────────────────────────────────────────────────
    //  PUT /{id} — update offre
    // ─────────────────────────────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<?> updateOffre(@PathVariable Long id, @RequestBody OffreEmploi offre) {
        try {
            // ✅ FIX: si nomEntreprise absent ou vide, le récupérer depuis la table entreprise
            if ((offre.getNomEntreprise() == null || offre.getNomEntreprise().isBlank())
                    && offre.getEntrepriseId() != null) {
                entrepriseRepository.findById(offre.getEntrepriseId())
                        .ifPresent(e -> offre.setNomEntreprise(e.getNomEntreprise()));
            }
            OffreEmploi updated = service.updateOffre(id, offre);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            log.error("❌ Erreur mise à jour offre {}: {}", id, e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    // ─────────────────────────────────────────────────────────────
    //  DELETE /{id}
    // ─────────────────────────────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteOffre(@PathVariable Long id) {
        try {
            service.deleteOffre(id);
            log.info("✅ Offre {} supprimée avec succès", id);
            return ResponseEntity.ok(Map.of("message", "Offre supprimée avec succès"));
        } catch (Exception e) {
            log.error("❌ Erreur suppression offre {}: {}", id, e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", e.getMessage()));
        }
    }
}