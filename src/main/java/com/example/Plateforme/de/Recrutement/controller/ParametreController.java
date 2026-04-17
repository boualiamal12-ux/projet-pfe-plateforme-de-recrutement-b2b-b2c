package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.Service.ParametreService;
import com.example.Plateforme.de.Recrutement.model.Parametre;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * API Paramètres — accessible uniquement par l'ADMIN.
 * (sécurisé via SecurityConfig : /api/admin/** → hasRole("ADMIN"))
 */
@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/admin/parametres")
@CrossOrigin(origins = "http://localhost:3000")
public class ParametreController {

    private final ParametreService parametreService;

    /** GET tous les paramètres. */
    @GetMapping
    public ResponseEntity<List<Parametre>> getAll() {
        return ResponseEntity.ok(parametreService.getAll());
    }

    /** GET valeur d'une clé spécifique. */
    @GetMapping("/{cle}")
    public ResponseEntity<?> getByCle(@PathVariable String cle) {
        String valeur = parametreService.getValeur(cle, null);
        if (valeur == null)
            return ResponseEntity.notFound().build();
        return ResponseEntity.ok(Map.of("cle", cle, "valeur", valeur));
    }

    /** POST créer un nouveau paramètre. */
    @PostMapping
    public ResponseEntity<?> create(@RequestBody Parametre parametre) {
        try {
            return ResponseEntity.ok(parametreService.upsert(parametre));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /** PUT mettre à jour la valeur d'un paramètre par son id. */
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id,
                                    @RequestBody Map<String, String> body) {
        try {
            String nouvelleValeur = body.get("valeur");
            if (nouvelleValeur == null)
                return ResponseEntity.badRequest().body(Map.of("error", "Champ 'valeur' requis"));
            return ResponseEntity.ok(parametreService.updateValeur(id, nouvelleValeur));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * PUT mettre à jour plusieurs paramètres d'un coup.
     * Body : { "NOM_PLATEFORME": "RecruitPro", "EMAIL_SUPPORT": "..." }
     */
    @PutMapping("/bulk")
    public ResponseEntity<?> updateBulk(@RequestBody Map<String, String> updates) {
        try {
            parametreService.updateBulk(updates);
            return ResponseEntity.ok(Map.of("message", "Paramètres mis à jour"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /** DELETE supprimer un paramètre. */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        try {
            parametreService.delete(id);
            return ResponseEntity.ok(Map.of("message", "Paramètre supprimé"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}