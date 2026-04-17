package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.model.Blog;
import com.example.Plateforme.de.Recrutement.model.Utilisateur;
import com.example.Plateforme.de.Recrutement.repository.BlogRepository;
import com.example.Plateforme.de.Recrutement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/blog")
@CrossOrigin(origins = "http://localhost:3000")
public class BlogController {

    private final BlogRepository blogRepository;
    private final UserRepository userRepository;

    // ── GET public — sans token (LandingPage + BlogCandidat) ──
    @GetMapping("/public")
    public ResponseEntity<List<Blog>> getPublic() {
        return ResponseEntity.ok(
                blogRepository.findByPublieTrueOrderByDateCreationDesc()
        );
    }

    // ── GET tous — admin seulement (publiés + brouillons) ──
    @GetMapping
    public ResponseEntity<List<Blog>> getAll() {
        return ResponseEntity.ok(
                blogRepository.findAllByOrderByDateCreationDesc()
        );
    }

    // ── GET un article par id ──
    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        return blogRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ── POST créer — admin seulement ──
    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, Object> body) {
        try {
            Blog blog = new Blog();
            blog.setTitre(body.get("titre").toString());
            blog.setContenu(body.getOrDefault("contenu", "").toString());
            blog.setResume(body.getOrDefault("resume", "").toString());
            blog.setImageUrl(body.getOrDefault("imageUrl", "").toString());
            blog.setCategorie(body.getOrDefault("categorie", "").toString());
            blog.setPublie(Boolean.parseBoolean(
                    body.getOrDefault("publie", "false").toString()
            ));

            // Lier à l'admin auteur (Utilisateur, comme Course.publiePar)
            if (body.get("adminId") != null) {
                Long adminId = Long.valueOf(body.get("adminId").toString());
                userRepository.findById(adminId)
                        .ifPresent(blog::setAuteur);
            }

            log.info("✅ Article créé: {}", blog.getTitre());
            return ResponseEntity.ok(blogRepository.save(blog));

        } catch (Exception e) {
            log.error("❌ Erreur création article: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── PUT modifier ──
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id,
                                    @RequestBody Map<String, Object> body) {
        return blogRepository.findById(id).map(blog -> {
            if (body.containsKey("titre"))
                blog.setTitre(body.get("titre").toString());
            if (body.containsKey("contenu"))
                blog.setContenu(body.get("contenu").toString());
            if (body.containsKey("resume"))
                blog.setResume(body.get("resume").toString());
            if (body.containsKey("imageUrl"))
                blog.setImageUrl(body.get("imageUrl").toString());
            if (body.containsKey("categorie"))
                blog.setCategorie(body.get("categorie").toString());
            if (body.containsKey("publie"))
                blog.setPublie(Boolean.parseBoolean(body.get("publie").toString()));

            log.info("✅ Article mis à jour id={}", id);
            return ResponseEntity.ok(blogRepository.save(blog));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ── DELETE supprimer ──
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!blogRepository.existsById(id))
            return ResponseEntity.notFound().build();
        blogRepository.deleteById(id);
        log.info("✅ Article supprimé id={}", id);
        return ResponseEntity.ok(Map.of("message", "Article supprimé"));
    }
}