package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Set;

/**
 * Gestion de la langue préférée de l'utilisateur.
 *
 * GET  /api/utilisateurs/{id}/langue       → retourne { "langue": "fr" }
 * PUT  /api/utilisateurs/{id}/langue       → body { "langue": "en" }
 */
@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/utilisateurs")
@CrossOrigin(origins = "http://localhost:3000")
public class LangueController {

    private static final Set<String> LANGUES_SUPPORTEES = Set.of("fr", "en", "ar", "de", "es", "zh");

    private final UserRepository userRepository;

    @GetMapping("/{id}/langue")
    public ResponseEntity<?> getLangue(@PathVariable Long id) {
        return userRepository.findById(id)
                .map(u -> ResponseEntity.ok(
                        Map.of("langue", u.getLangue() != null ? u.getLangue() : "fr")
                ))
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/langue")
    public ResponseEntity<?> updateLangue(@PathVariable Long id,
                                          @RequestBody Map<String, String> body) {
        String langue = body.get("langue");

        if (langue == null || !LANGUES_SUPPORTEES.contains(langue)) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", "Langue invalide. Valeurs acceptées : " + LANGUES_SUPPORTEES)
            );
        }

        return userRepository.findById(id)
                .map(u -> {
                    u.setLangue(langue);
                    userRepository.save(u);
                    log.info("✅ Langue mise à jour — userId={} langue={}", id, langue);
                    return ResponseEntity.ok(Map.of("langue", langue));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
