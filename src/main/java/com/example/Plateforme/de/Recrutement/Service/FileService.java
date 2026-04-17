package com.example.Plateforme.de.Recrutement.Service;

import com.example.Plateforme.de.Recrutement.model.File;
import com.example.Plateforme.de.Recrutement.repository.FileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.UUID;

@Slf4j
@RequiredArgsConstructor
@Service
public class FileService {

    private final FileRepository fileRepository;

    private static final String BASE_DIR = "uploads/";

    /**
     * Sauvegarde un fichier uploadé sur disque et crée l'entrée en base.
     *
     * @param multipartFile  fichier reçu depuis le controller
     * @param typeFichier    "CV" | "DOCUMENT_VISA" | "PHOTO" | "AUTRE"
     * @return               entité File persistée
     */
    public File saveFile(MultipartFile multipartFile, String typeFichier) throws IOException {
        // ── Dossier cible selon le type ──
        String subDir = switch (typeFichier) {
            case "CV"            -> "cv/";
            case "DOCUMENT_VISA" -> "visa/";
            case "PHOTO"         -> "photos/";
            default              -> "autres/";
        };

        Path uploadDir = Paths.get(BASE_DIR + subDir);
        if (!Files.exists(uploadDir)) Files.createDirectories(uploadDir);

        // ── Nom unique sur disque ──
        // FIX : getOriginalFilename() peut retourner null OU "" selon le navigateur
        String rawName = multipartFile.getOriginalFilename();
        String originalName = (rawName != null && !rawName.isBlank()) ? rawName.trim() : "fichier";
        String extension = originalName.contains(".")
                ? originalName.substring(originalName.lastIndexOf("."))
                : "";
        String nomStockage = UUID.randomUUID() + extension;

        Path savedPath = uploadDir.resolve(nomStockage);
        Files.copy(multipartFile.getInputStream(), savedPath, StandardCopyOption.REPLACE_EXISTING);

        String absoluteUrl = savedPath.toAbsolutePath().toString();
        log.info("✅ Fichier sauvegardé — type={} path={}", typeFichier, absoluteUrl);

        // ── Entité File ──
        File file = File.builder()
                .nomFichier(originalName)
                .nomStockage(nomStockage)
                .url(absoluteUrl)
                .typeFichier(typeFichier)
                .tailleFichier(multipartFile.getSize())
                .contentType(multipartFile.getContentType())
                .build();

        return fileRepository.save(file);
    }

    /**
     * Lit les bytes d'un fichier depuis son url stockée en base.
     */
    public byte[] readBytes(File file) throws IOException {
        Path path = Paths.get(file.getUrl());
        if (!Files.exists(path))
            throw new RuntimeException("Fichier introuvable : " + file.getUrl());
        return Files.readAllBytes(path);
    }

    /**
     * Supprime le fichier du disque et de la base.
     */
    public void deleteFile(Long fileId) {
        fileRepository.findById(fileId).ifPresent(file -> {
            try {
                Files.deleteIfExists(Paths.get(file.getUrl()));
                log.info("🗑️ Fichier supprimé du disque — {}", file.getUrl());
            } catch (IOException e) {
                log.warn("⚠️ Impossible de supprimer le fichier physique : {}", e.getMessage());
            }
            fileRepository.delete(file);
        });
    }
}