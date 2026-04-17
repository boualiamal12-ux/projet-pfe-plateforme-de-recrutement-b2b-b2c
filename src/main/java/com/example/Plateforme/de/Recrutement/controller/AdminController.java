package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.enums.Role;
import com.example.Plateforme.de.Recrutement.model.Candidat;
import com.example.Plateforme.de.Recrutement.model.Entreprise;
import com.example.Plateforme.de.Recrutement.model.Utilisateur;
import com.example.Plateforme.de.Recrutement.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.*;

@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:3000")
public class AdminController {

    private final UserRepository         userRepository;
    private final EntrepriseRepository   entrepriseRepository;
    private final CandidatRepository     candidatRepository;
    private final OffreEmploiRepository  offreRepository;
    private final CandidatureRepository  candidatureRepository;

    // GET /api/admin/all
    @GetMapping("/all")
    public ResponseEntity<?> getAllEntreprises() {
        List<Utilisateur> users = userRepository.findByRole(Role.ENTREPRISE);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Utilisateur u : users) {
            Entreprise ent = entrepriseRepository.findByUserId(u.getId()).orElse(null);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id",            u.getId());
            row.put("email",         u.getEmail());
            row.put("validated",     u.isValidated());
            row.put("role",          u.getRole());
            row.put("nomEntreprise", ent != null ? ent.getNomEntreprise() : null);
            row.put("secteur",       ent != null ? ent.getSecteur()       : null);
            row.put("ville",         ent != null ? ent.getVille()         : null);
            row.put("telephone",     ent != null ? ent.getTelephone()     : null);
            row.put("siteWeb",       ent != null ? ent.getSiteWeb()       : null);
            row.put("description",   ent != null ? ent.getDescription()   : null);
            row.put("logoUrl",       ent != null ? ent.getLogoUrl()       : null);
            result.add(row);
        }
        return ResponseEntity.ok(result);
    }

    // GET /api/admin/candidats
    @GetMapping("/candidats")
    public ResponseEntity<?> getAllCandidats() {
        List<Utilisateur> users = userRepository.findByRole(Role.CANDIDAT);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Utilisateur u : users) {
            Candidat cand = candidatRepository.findByUser_Id(u.getId()).orElse(null);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id",        u.getId());
            row.put("email",     u.getEmail());
            row.put("validated", u.isValidated());
            row.put("role",      u.getRole());
            row.put("nom",       cand != null ? cand.getNom()       : u.getNom());
            row.put("prenom",    cand != null ? cand.getPrenom()    : u.getPrenom());
            row.put("telephone", cand != null ? cand.getTelephone() : null);
            row.put("ville",     cand != null ? cand.getVille()     : null);
            result.add(row);
        }
        return ResponseEntity.ok(result);
    }

    // ✅ GET /api/admin/candidats/{userId}/details — NOUVEAU
    @GetMapping("/candidats/{userId}/details")
    public ResponseEntity<?> getCandidatDetails(@PathVariable Long userId) {
        Utilisateur u = userRepository.findById(userId).orElse(null);
        if (u == null) return ResponseEntity.notFound().build();

        Candidat cand = candidatRepository.findByUser_Id(userId).orElse(null);

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id",          u.getId());
        row.put("email",       u.getEmail());
        row.put("validated",   u.isValidated());
        row.put("role",        u.getRole());
        row.put("nom",         cand != null ? cand.getNom()         : u.getNom());
        row.put("prenom",      cand != null ? cand.getPrenom()      : u.getPrenom());
        row.put("telephone",   cand != null ? cand.getTelephone()   : null);
        row.put("ville",       cand != null ? cand.getVille()       : null);
        row.put("nationalite", cand != null ? cand.getNationalite() : null);
        row.put("linkedin",    cand != null ? cand.getLinkedin()    : null);
        row.put("competences", cand != null ? cand.getCompetences() : null);
        row.put("photoUrl",    cand != null ? cand.getPhotoUrl()    : null);

        try {
            row.put("candidatures", candidatureRepository.findByCandidatId(userId));
        } catch (Exception ignored) {
            row.put("candidatures", List.of());
        }

        return ResponseEntity.ok(row);
    }

    // PUT /api/admin/validate/{userId}
    @PutMapping("/validate/{userId}")
    public ResponseEntity<?> validateEntreprise(@PathVariable Long userId) {
        return userRepository.findById(userId).map(u -> {
            u.setValidated(true);
            userRepository.save(u);
            return ResponseEntity.ok(Map.of("message", "Compte validé"));
        }).orElse(ResponseEntity.notFound().build());
    }

    // PUT /api/admin/update/{userId}
    @PutMapping("/update/{userId}")
    public ResponseEntity<?> updateUser(@PathVariable Long userId,
                                        @RequestBody Map<String, Object> body) {
        return userRepository.findById(userId).map(u -> {
            if (body.containsKey("validated"))
                u.setValidated(Boolean.TRUE.equals(body.get("validated")));
            if (body.containsKey("email"))
                u.setEmail((String) body.get("email"));
            userRepository.save(u);
            entrepriseRepository.findByUserId(userId).ifPresent(ent -> {
                if (body.containsKey("nomEntreprise")) ent.setNomEntreprise((String) body.get("nomEntreprise"));
                if (body.containsKey("secteur"))       ent.setSecteur((String) body.get("secteur"));
                if (body.containsKey("ville"))         ent.setVille((String) body.get("ville"));
                entrepriseRepository.save(ent);
            });
            return ResponseEntity.ok(Map.of("message", "Mis à jour"));
        }).orElse(ResponseEntity.notFound().build());
    }

    // DELETE /api/admin/delete/{userId}
    @DeleteMapping("/delete/{userId}")
    public ResponseEntity<?> deleteUser(@PathVariable Long userId) {
        if (!userRepository.existsById(userId))
            return ResponseEntity.notFound().build();
        userRepository.deleteById(userId);
        return ResponseEntity.ok(Map.of("message", "Supprimé"));
    }

    // GET /api/admin/stats
    @GetMapping("/stats")
    public ResponseEntity<?> getStats() {
        try {
            Map<String, Object> stats = new LinkedHashMap<>();

            stats.put("totalEntreprises",  userRepository.countByRole(Role.ENTREPRISE));
            stats.put("totalCandidats",    userRepository.countByRole(Role.CANDIDAT));
            stats.put("totalOffres",       offreRepository.count());
            stats.put("totalCandidatures", candidatureRepository.count());

            Map<String, Long> repartition = new LinkedHashMap<>();
            repartition.put("ACCEPTEE",   candidatureRepository.countByStatut("ACCEPTEE"));
            repartition.put("EN_ATTENTE", candidatureRepository.countByStatut("EN_ATTENTE"));
            repartition.put("REFUSEE",    candidatureRepository.countByStatut("REFUSEE"));
            stats.put("repartitionStatuts", repartition);

            List<Utilisateur> entUsers = userRepository.findByRole(Role.ENTREPRISE);
            List<Map<String, Object>> topEntreprises = new ArrayList<>();
            for (Utilisateur u : entUsers) {
                entrepriseRepository.findByUserId(u.getId()).ifPresent(ent -> {
                    long nbOffres = offreRepository.countByEntrepriseId(ent.getId());
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id",       ent.getId());
                    row.put("nom",      ent.getNomEntreprise() != null ? ent.getNomEntreprise() : u.getEmail());
                    row.put("nbOffres", nbOffres);
                    topEntreprises.add(row);
                });
            }
            topEntreprises.sort((a, b) -> Long.compare((Long) b.get("nbOffres"), (Long) a.get("nbOffres")));
            stats.put("topEntreprises", topEntreprises.stream().limit(5).toList());

            LocalDate dateMin = LocalDate.now().minusYears(1);
            List<Object[]> rawEnt  = userRepository.countInscriptionsByMonthAndRole(Role.ENTREPRISE, dateMin);
            List<Object[]> rawCand = userRepository.countInscriptionsByMonthAndRole(Role.CANDIDAT,   dateMin);

            Map<String, Map<String, Object>> evolMap = new LinkedHashMap<>();
            for (Object[] row : rawEnt) {
                String key = buildKey(row);
                evolMap.computeIfAbsent(key, k -> buildEntry(row)).put("entreprises", ((Number) row[2]).longValue());
            }
            for (Object[] row : rawCand) {
                String key = buildKey(row);
                evolMap.computeIfAbsent(key, k -> buildEntry(row)).put("candidats", ((Number) row[2]).longValue());
            }

            List<Map<String, Object>> evolution = new ArrayList<>(evolMap.values());
            evolution.forEach(e -> {
                e.putIfAbsent("entreprises", 0L);
                e.putIfAbsent("candidats",   0L);
            });
            stats.put("evolutionInscriptions", evolution);

            return ResponseEntity.ok(stats);

        } catch (Exception e) {
            log.error("Erreur /admin/stats : {}", e.getMessage(), e);
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "Erreur stats: " + e.getMessage()));
        }
    }

    private String buildKey(Object[] row) {
        int annee = ((Number) row[0]).intValue();
        int mois  = ((Number) row[1]).intValue();
        return annee + "-" + String.format("%02d", mois);
    }

    private Map<String, Object> buildEntry(Object[] row) {
        int annee = ((Number) row[0]).intValue();
        int mois  = ((Number) row[1]).intValue();
        String nomMois = Month.of(mois).getDisplayName(TextStyle.SHORT, Locale.FRENCH);
        Map<String, Object> entry = new LinkedHashMap<>();
        entry.put("mois",    nomMois);
        entry.put("annee",   annee);
        entry.put("moisNum", mois);
        return entry;
    }
}
