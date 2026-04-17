package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.model.Candidat;
import com.example.Plateforme.de.Recrutement.model.Utilisateur;
import com.example.Plateforme.de.Recrutement.repository.CandidatRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.*;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/candidats")
@CrossOrigin(origins = "http://localhost:3000")
public class CandidatController {

    private final CandidatRepository candidatRepository;
    private static final String PHOTO_DIR = "uploads/photos/";

    // ── GET par candidat.id (fallback anciens comptes) ──
    @GetMapping("/by-id/{candidatId}")
    public ResponseEntity<?> getProfilByCandidatId(@PathVariable Long candidatId) {
        return candidatRepository.findById(candidatId)
                .map(c -> ResponseEntity.ok(toMap(c)))
                .orElse(ResponseEntity.notFound().build());
    }

    // ── GET par user.id ──
    @GetMapping("/{userId}")
    public ResponseEntity<?> getProfil(@PathVariable Long userId) {
        Candidat candidat = candidatRepository.findByUser_Id(userId)
                .orElseGet(() -> createEmptyCandidat(userId));
        return ResponseEntity.ok(toMap(candidat));
    }

    // ── PUT par user.id ──
    @PutMapping("/{userId}")
    public ResponseEntity<?> updateProfil(@PathVariable Long userId,
                                          @RequestBody Map<String, String> body) {
        Candidat candidat = candidatRepository.findByUser_Id(userId)
                .orElseGet(() -> createEmptyCandidat(userId));
        applyUpdates(candidat, body);
        return ResponseEntity.ok(toMap(candidatRepository.save(candidat)));
    }

    // ── PUT par candidat.id (migration / admin) ──
    @PutMapping("/by-id/{candidatId}")
    public ResponseEntity<?> updateByCandidatId(@PathVariable Long candidatId,
                                                @RequestBody Map<String, String> body) {
        return candidatRepository.findById(candidatId)
                .map(c -> {
                    applyUpdates(c, body);
                    return ResponseEntity.ok(toMap(candidatRepository.save(c)));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // ── POST photo ──
    @PostMapping("/{userId}/photo")
    public ResponseEntity<?> uploadPhoto(@PathVariable Long userId,
                                         @RequestParam("file") MultipartFile file) {
        try {
            Path uploadPath = Paths.get(PHOTO_DIR);
            if (!Files.exists(uploadPath)) Files.createDirectories(uploadPath);

            String ext = (file.getOriginalFilename() != null && file.getOriginalFilename().contains("."))
                    ? file.getOriginalFilename().substring(file.getOriginalFilename().lastIndexOf("."))
                    : ".jpg";
            String fileName = "photo_" + userId + "_" + UUID.randomUUID() + ext;
            Path savedPath = uploadPath.resolve(fileName);
            Files.copy(file.getInputStream(), savedPath, StandardCopyOption.REPLACE_EXISTING);

            Candidat candidat = candidatRepository.findByUser_Id(userId)
                    .orElseGet(() -> createEmptyCandidat(userId));
            candidat.setPhotoUrl(savedPath.toAbsolutePath().toString());
            candidatRepository.save(candidat);

            log.info("✅ Photo uploadée pour userId={}", userId);
            return ResponseEntity.ok(Map.of("message", "Photo uploadée", "photoUrl", fileName));
        } catch (Exception e) {
            log.error("❌ Erreur upload photo userId={}: {}", userId, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── GET photo ──
    @GetMapping("/{userId}/photo")
    public ResponseEntity<?> getPhoto(@PathVariable Long userId) {
        try {
            Candidat candidat = candidatRepository.findByUser_Id(userId).orElse(null);
            if (candidat == null || candidat.getPhotoUrl() == null)
                return ResponseEntity.notFound().build();

            Path path = Paths.get(candidat.getPhotoUrl());
            if (!Files.exists(path)) return ResponseEntity.notFound().build();

            byte[] bytes = Files.readAllBytes(path);
            String contentType = path.toString().toLowerCase().endsWith(".png")
                    ? "image/png" : "image/jpeg";
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .body(bytes);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    // ── Helpers privés ──

    /** Crée un candidat vide rattaché à un userId et le persiste. */
    private Candidat createEmptyCandidat(Long userId) {
        Candidat c = new Candidat();
        Utilisateur u = new Utilisateur();
        u.setId(userId);
        c.setUser(u);
        return candidatRepository.save(c);
    }

    /** Applique les champs du body sur le candidat (null-safe). */
    private void applyUpdates(Candidat c, Map<String, String> body) {
        if (body.containsKey("nom"))         c.setNom(body.get("nom"));
        if (body.containsKey("prenom"))      c.setPrenom(body.get("prenom"));
        if (body.containsKey("telephone"))   c.setTelephone(body.get("telephone"));
        if (body.containsKey("ville"))       c.setVille(body.get("ville"));
        if (body.containsKey("nationalite")) c.setNationalite(body.get("nationalite"));
        if (body.containsKey("linkedin"))    c.setLinkedin(body.get("linkedin"));
        if (body.containsKey("competences")) c.setCompetences(body.get("competences"));
    }

    /** Sérialise un Candidat en Map sans objets imbriqués (évite les cycles JSON). */
    private Map<String, Object> toMap(Candidat c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id",          c.getId());
        m.put("userId",      c.getUser() != null ? c.getUser().getId()    : null);
        m.put("email",       c.getUser() != null ? c.getUser().getEmail() : "");  // ← une seule fois
        m.put("nom",         nvl(c.getNom()));
        m.put("prenom",      nvl(c.getPrenom()));
        m.put("telephone",   nvl(c.getTelephone()));
        m.put("ville",       nvl(c.getVille()));
        m.put("nationalite", nvl(c.getNationalite()));
        m.put("linkedin",    nvl(c.getLinkedin()));
        m.put("competences", nvl(c.getCompetences()));
        return m;
    }

    private String nvl(String val) { return val != null ? val : ""; }
    // ── GET / PUT préférence notification nouvelles offres ──
    @GetMapping("/{userId}/notif-offres")
    public ResponseEntity<?> getNotifOffres(@PathVariable Long userId) {
        return candidatRepository.findByUser_Id(userId)
                .map(c -> ResponseEntity.ok(
                        Map.of("notifNouvelleOffre", c.isNotifNouvelleOffre())
                ))
                .orElse(ResponseEntity.ok(Map.of("notifNouvelleOffre", true)));
    }

    @PutMapping("/{userId}/notif-offres")
    public ResponseEntity<?> updateNotifOffres(
            @PathVariable Long userId,
            @RequestBody Map<String, Boolean> body) {
        Boolean val = body.get("notifNouvelleOffre");
        if (val == null)
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Champ 'notifNouvelleOffre' requis"));

        Candidat candidat = candidatRepository.findByUser_Id(userId)
                .orElseGet(() -> createEmptyCandidat(userId));
        candidat.setNotifNouvelleOffre(val);
        candidatRepository.save(candidat);

        log.info("✅ notifNouvelleOffre={} pour userId={}", val, userId);
        return ResponseEntity.ok(Map.of("notifNouvelleOffre", val));
    }
}

