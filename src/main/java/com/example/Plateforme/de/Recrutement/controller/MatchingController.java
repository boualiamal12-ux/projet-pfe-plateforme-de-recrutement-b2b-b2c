package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.Service.MatchingService;
import com.example.Plateforme.de.Recrutement.Service.OpenRouterService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.nio.file.*;
import java.util.*;

@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/matching")
@CrossOrigin(origins = "http://localhost:3000")
public class MatchingController {

    private final OpenRouterService openRouterService;
    private final MatchingService matchingService;

    // ── Endpoint ATS : analyse CV sans offre spécifique ──
    @PostMapping(value = "/ats", consumes = "multipart/form-data")
    public ResponseEntity<?> analyseAts(
            @RequestParam("cv") MultipartFile cvFile,
            @RequestParam(value = "posteVise", required = false, defaultValue = "") String posteVise) {
        try {
            Path tmpDir = Paths.get("uploads/tmp/");
            if (!Files.exists(tmpDir)) Files.createDirectories(tmpDir);
            String fileName = UUID.randomUUID() + "_" + cvFile.getOriginalFilename();
            Path saved = tmpDir.resolve(fileName);
            Files.copy(cvFile.getInputStream(), saved, StandardCopyOption.REPLACE_EXISTING);

            String cvText = "";
            try {
                File f = saved.toFile();
                if (f.exists() && cvFile.getOriginalFilename() != null
                        && cvFile.getOriginalFilename().toLowerCase().endsWith(".pdf")) {
                    try (PDDocument doc = Loader.loadPDF(f)) {
                        cvText = new PDFTextStripper().getText(doc);
                    }
                }
            } catch (Exception e) {
                log.warn("⚠️ Extraction PDF échouée: {}", e.getMessage());
            }

            if (cvText.trim().length() < 30) {
                cvText = "CV professionnel soumis. Fichier: " + cvFile.getOriginalFilename();
            }

            Map<String, Object> result = openRouterService.analyseAts(cvText, posteVise);
            try { Files.deleteIfExists(saved); } catch (Exception ignored) {}

            return ResponseEntity.ok(result);

        } catch (Exception e) {
            log.error("❌ Erreur analyse ATS: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── Endpoint Analyze : matching CV + offre ──
    @PostMapping("/analyze")
    public ResponseEntity<?> analyze(@RequestBody Map<String, Object> body) {
        try {
            String cvText = (String) body.get("cvText");
            Long offreId = Long.valueOf(body.get("offreId").toString());

            if (cvText == null || cvText.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "cvText vide"));
            }

            Map<String, Object> result = matchingService.getSmartAnalysis(cvText, offreId);
            return ResponseEntity.ok(result);

        } catch (Exception e) {
            log.error("❌ Erreur analyze: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── Endpoint Lettre : génération lettre de motivation ──
    @PostMapping("/lettre")
    public ResponseEntity<?> genererLettre(@RequestBody Map<String, Object> body) {
        try {
            String cvText = (String) body.get("cvText");
            Long offreId = Long.valueOf(body.get("offreId").toString());
            String candidatNom = (String) body.getOrDefault("candidatNom", "");

            if (cvText == null || cvText.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "cvText vide"));
            }

            String lettre = matchingService.genererLettreMotivation(cvText, offreId, candidatNom);
            return ResponseEntity.ok(Map.of("lettre", lettre));

        } catch (Exception e) {
            log.error("❌ Erreur lettre: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}