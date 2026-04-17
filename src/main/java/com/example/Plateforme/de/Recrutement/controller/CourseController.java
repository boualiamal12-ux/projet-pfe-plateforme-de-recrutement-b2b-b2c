package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.model.Candidat;
import com.example.Plateforme.de.Recrutement.model.Course;
import com.example.Plateforme.de.Recrutement.model.Utilisateur;
import com.example.Plateforme.de.Recrutement.repository.CandidatRepository;
import com.example.Plateforme.de.Recrutement.repository.CourseRepository;
import com.example.Plateforme.de.Recrutement.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@AllArgsConstructor
@RestController
@RequestMapping("/api/cours")
@CrossOrigin(origins = "http://localhost:3000")
public class CourseController {

    private final CourseRepository courseRepository;
    private final CandidatRepository candidatRepository;
    private final UserRepository userRepository;

    // ── GET tous les cours publiés ──
    @GetMapping
    public ResponseEntity<List<Course>> getAllCours() {
        return ResponseEntity.ok(courseRepository.findByPublieTrue());
    }

    // ── GET par catégorie ──
    @GetMapping("/categorie/{cat}")
    public ResponseEntity<List<Course>> getByCategorie(@PathVariable String cat) {
        return ResponseEntity.ok(courseRepository.findByPublieTrueAndCategorie(cat));
    }

    // ── GET par niveau ──
    @GetMapping("/niveau/{niveau}")
    public ResponseEntity<List<Course>> getByNiveau(@PathVariable String niveau) {
        return ResponseEntity.ok(courseRepository.findByPublieTrueAndNiveau(niveau));
    }

    // ── GET cours d'un candidat (ses inscriptions) ──
    @GetMapping("/candidat/{candidatId}")
    public ResponseEntity<?> getCoursByCandidat(@PathVariable Long candidatId) {
        return ResponseEntity.ok(courseRepository.findByCandidat(candidatId));
    }

    @GetMapping("/admin/{adminId}")
    public ResponseEntity<?> getCoursByAdmin(@PathVariable Long adminId) {
        // ✅ FIX: retourne TOUS les cours (publiés + brouillons) pour l'admin
        // findByPubliePar_Id retourne tous sans filtre publie
        return ResponseEntity.ok(courseRepository.findByPubliePar_Id(adminId));
    }

    // ── POST créer un cours — admin seulement ──
    // Body doit contenir : { ..., "adminId": 1 }
    @PostMapping
    public ResponseEntity<?> createCours(@RequestBody Map<String, Object> body) {
        try {
            Long adminId = Long.valueOf(body.get("adminId").toString());
            Utilisateur admin = userRepository.findById(adminId)
                    .orElseThrow(() -> new RuntimeException("Admin introuvable"));

            Course course = new Course();
            course.setTitre(body.get("titre").toString());
            course.setDescription(body.getOrDefault("description", "").toString());
            course.setCategorie(body.get("categorie").toString());
            course.setNiveau(body.get("niveau").toString());
            course.setSkillsCibles(body.getOrDefault("skillsCibles", "").toString());
            course.setInstructeurNom(body.getOrDefault("instructeurNom", "").toString());
            course.setUrlVideo(body.getOrDefault("urlVideo", "").toString());
            course.setUrlRessource(body.getOrDefault("urlRessource", "").toString());
            course.setImageUrl(body.getOrDefault("imageUrl", "").toString());
            if (body.get("dureeMinutes") != null)
                course.setDureeMinutes(Integer.parseInt(body.get("dureeMinutes").toString()));
            course.setPublie(true);
            course.setPubliePar(admin);  // ✅ relation admin

            return ResponseEntity.ok(courseRepository.save(course));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── PUT update cours ──
    @PutMapping("/{id}")
    public ResponseEntity<?> updateCours(@PathVariable Long id,
                                         @RequestBody Map<String, Object> body) {
        return courseRepository.findById(id).map(c -> {
            if (body.containsKey("titre"))        c.setTitre(body.get("titre").toString());
            if (body.containsKey("description"))  c.setDescription(body.get("description").toString());
            if (body.containsKey("categorie"))    c.setCategorie(body.get("categorie").toString());
            if (body.containsKey("niveau"))       c.setNiveau(body.get("niveau").toString());
            if (body.containsKey("urlVideo"))     c.setUrlVideo(body.get("urlVideo").toString());
            if (body.containsKey("urlRessource")) c.setUrlRessource(body.get("urlRessource").toString());
            if (body.containsKey("dureeMinutes")) c.setDureeMinutes(Integer.parseInt(body.get("dureeMinutes").toString()));
            if (body.containsKey("imageUrl"))     c.setImageUrl(body.get("imageUrl").toString());
            if (body.containsKey("skillsCibles")) c.setSkillsCibles(body.get("skillsCibles").toString());
            if (body.containsKey("instructeurNom")) c.setInstructeurNom(body.get("instructeurNom").toString());
            if (body.containsKey("publie"))       c.setPublie(Boolean.parseBoolean(body.get("publie").toString()));
            return ResponseEntity.ok(courseRepository.save(c));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ── DELETE cours ──
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCours(@PathVariable Long id) {
        if (!courseRepository.existsById(id))
            return ResponseEntity.notFound().build();
        courseRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Cours supprimé"));
    }

    // ─────────────────────────────────────────────
    //  Gestion des inscriptions candidats
    // ─────────────────────────────────────────────

    /** POST /api/cours/{coursId}/inscrire/{candidatId} */
    @PostMapping("/{coursId}/inscrire/{candidatId}")
    public ResponseEntity<?> inscrire(@PathVariable Long coursId,
                                      @PathVariable Long candidatId) {
        try {
            Course cours = courseRepository.findById(coursId)
                    .orElseThrow(() -> new RuntimeException("Cours introuvable"));
            Candidat candidat = candidatRepository.findById(candidatId)
                    .orElseThrow(() -> new RuntimeException("Candidat introuvable"));

            if (courseRepository.isInscrit(coursId, candidatId))
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Candidat déjà inscrit à ce cours"));

            cours.inscrire(candidat);
            courseRepository.save(cours);
            return ResponseEntity.ok(Map.of(
                    "message", "Inscription réussie",
                    "inscrits", cours.getNombreInscrits()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /** DELETE /api/cours/{coursId}/desinscrire/{candidatId} */
    @DeleteMapping("/{coursId}/desinscrire/{candidatId}")
    public ResponseEntity<?> desinscrire(@PathVariable Long coursId,
                                         @PathVariable Long candidatId) {
        try {
            Course cours = courseRepository.findById(coursId)
                    .orElseThrow(() -> new RuntimeException("Cours introuvable"));
            Candidat candidat = candidatRepository.findById(candidatId)
                    .orElseThrow(() -> new RuntimeException("Candidat introuvable"));

            cours.desinscrire(candidat);
            courseRepository.save(cours);
            return ResponseEntity.ok(Map.of("message", "Désinscription réussie"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /** GET /api/cours/{coursId}/inscrits — liste des candidats inscrits */
    @GetMapping("/{coursId}/inscrits")
    public ResponseEntity<?> getInscrits(@PathVariable Long coursId) {
        return courseRepository.findById(coursId)
                .map(c -> ResponseEntity.ok(c.getCandidats()))
                .orElse(ResponseEntity.notFound().build());
    }
}