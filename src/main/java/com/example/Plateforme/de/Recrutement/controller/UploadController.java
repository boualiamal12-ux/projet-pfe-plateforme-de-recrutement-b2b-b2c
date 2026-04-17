package com.example.Plateforme.de.Recrutement.controller;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.*;
import java.util.Map;
import java.util.UUID;

/**
 * UploadController — Gestion de l'upload des documents.
 *
 * POST /api/upload/document  → reçoit un fichier multipart et retourne son URL.
 *
 * Appelé par VisaEntrepriseDemandeForm.jsx avant la soumission de la demande.
 * Le fichier est sauvegardé dans uploads/documents/ et l'URL retournée
 * est utilisée dans le payload envoyé à /api/visa-entreprise/demande.
 */
@Slf4j
@RestController
@RequestMapping("/api/upload")
@CrossOrigin(origins = "http://localhost:3000")
public class UploadController {

    private static final String UPLOAD_DIR   = "uploads/documents/";
    private static final long   MAX_SIZE_MB  = 10;
    private static final long   MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

    /**
     * POST /api/upload/document
     *
     * Paramètre : file (MultipartFile)
     * Réponse   : { "url": "/api/upload/document/view/nom_fichier.pdf" }
     *             ou { "error": "..." }
     */
    @PostMapping(value = "/document", consumes = "multipart/form-data")
    public ResponseEntity<?> uploadDocument(@RequestParam("file") MultipartFile file) {
        try {
            // ── Validation ──────────────────────────────────────
            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Fichier vide ou manquant"));
            }

            if (file.getSize() > MAX_SIZE_BYTES) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error",
                                "Fichier trop volumineux (max " + MAX_SIZE_MB + " MB)"));
            }

            String originalName = file.getOriginalFilename() != null
                    ? file.getOriginalFilename() : "document";

            // Vérifier l'extension
            String ext = "";
            if (originalName.contains(".")) {
                ext = originalName.substring(originalName.lastIndexOf(".")).toLowerCase();
            }
            if (!ext.matches("\\.(pdf|jpg|jpeg|png|gif|webp)")) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error",
                                "Format non supporté. Formats acceptés : PDF, JPG, PNG"));
            }

            // ── Sauvegarde ──────────────────────────────────────
            Path uploadPath = Paths.get(UPLOAD_DIR);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            // Nom unique pour éviter les conflits
            String fileName = UUID.randomUUID() + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path savedPath  = uploadPath.resolve(fileName);
            Files.copy(file.getInputStream(), savedPath, StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = "/api/upload/document/view/" + fileName;

            log.info("✅ Document uploadé : {} ({} KB)", fileName, file.getSize() / 1024);
            return ResponseEntity.ok(Map.of(
                    "url",      fileUrl,
                    "fileUrl",  fileUrl,
                    "fileName", fileName,
                    "size",     file.getSize()
            ));

        } catch (Exception e) {
            log.error("❌ Erreur upload document: {}", e.getMessage());
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "Erreur lors de l'upload: " + e.getMessage()));
        }
    }

    /**
     * GET /api/upload/document/view/{fileName}
     *
     * Sert le fichier uploadé — utilisé par l'admin pour visualiser/télécharger.
     */
    @GetMapping("/document/view/{fileName}")
    public ResponseEntity<byte[]> viewDocument(@PathVariable String fileName) {
        try {
            // Sécurité : interdire les path traversal (../)
            if (fileName.contains("..") || fileName.contains("/") || fileName.contains("\\")) {
                return ResponseEntity.badRequest().build();
            }

            Path filePath = Paths.get(UPLOAD_DIR).resolve(fileName);
            if (!Files.exists(filePath)) {
                return ResponseEntity.notFound().build();
            }

            byte[] bytes       = Files.readAllBytes(filePath);
            String contentType = detectContentType(fileName);

            return ResponseEntity.ok()
                    .header("Content-Type", contentType)
                    .header("Content-Disposition", "inline; filename=\"" + fileName + "\"")
                    .header("Cache-Control", "max-age=3600")
                    .body(bytes);

        } catch (Exception e) {
            log.error("❌ Erreur lecture document {}: {}", fileName, e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    /** Détecte le Content-Type depuis l'extension du fichier. */
    private String detectContentType(String fileName) {
        String lower = fileName.toLowerCase();
        if (lower.endsWith(".pdf"))  return "application/pdf";
        if (lower.endsWith(".png"))  return "image/png";
        if (lower.endsWith(".gif"))  return "image/gif";
        if (lower.endsWith(".webp")) return "image/webp";
        return "image/jpeg"; // par défaut pour .jpg/.jpeg
    }
}