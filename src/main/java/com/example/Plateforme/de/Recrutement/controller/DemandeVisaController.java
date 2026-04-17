package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.Service.DemandevisaService;
import com.example.Plateforme.de.Recrutement.Service.NotificationService;
import com.example.Plateforme.de.Recrutement.enums.StatutVisa;
import com.example.Plateforme.de.Recrutement.model.Demandevisa;
import com.example.Plateforme.de.Recrutement.model.Documentvisa;
import com.example.Plateforme.de.Recrutement.model.File;
import com.example.Plateforme.de.Recrutement.repository.CandidatRepository;
import com.example.Plateforme.de.Recrutement.repository.FileRepository;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.*;
import java.util.Map;
import java.util.UUID;

@Slf4j
@AllArgsConstructor
@RestController
@RequestMapping("/api/visa")
@CrossOrigin(origins = "http://localhost:3000")
public class DemandeVisaController {

    private final DemandevisaService  demandevisaService;
    private final FileRepository      fileRepository;
    private final NotificationService notificationService;
    private final CandidatRepository  candidatRepository;

    @GetMapping
    public ResponseEntity<?> getAll() {
        return ResponseEntity.ok(demandevisaService.getAllDemandes());
    }

    @GetMapping("/candidat/{candidatId}")
    public ResponseEntity<?> getByCandidatId(@PathVariable Long candidatId) {
        return ResponseEntity.ok(demandevisaService.getDemandesByCandidatId(candidatId));
    }

    @GetMapping("/candidature/{candidatureId}")
    public ResponseEntity<?> getByCandidatureId(@PathVariable Long candidatureId) {
        try {
            return ResponseEntity.ok(demandevisaService.getDemandesByCandidatureId(candidatureId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(demandevisaService.getDemandeAvecDocs(id));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Demandevisa demande) {
        try {
            return ResponseEntity.ok(demandevisaService.createDemande(demande));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}/statut")
    public ResponseEntity<?> updateStatut(@PathVariable Long id,
                                          @RequestBody Map<String, String> body) {
        try {
            String statutStr = body.get("statut");
            String statutValide = resolveStatutVisa(statutStr);
            return ResponseEntity.ok(demandevisaService.updateStatut(id, statutValide));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        try {
            demandevisaService.deleteDemande(id);
            return ResponseEntity.ok(Map.of("message", "Demande supprimée"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/stats")
    public ResponseEntity<?> getStats() {
        return ResponseEntity.ok(demandevisaService.getStats());
    }

    @GetMapping("/{id}/documents")
    public ResponseEntity<?> getDocuments(@PathVariable Long id) {
        return ResponseEntity.ok(demandevisaService.getDocumentsByDemandeId(id));
    }

    @GetMapping("/visas")
    public ResponseEntity<?> getAllVisas() {
        return ResponseEntity.ok(demandevisaService.getAllVisas());
    }

    @PutMapping(value = "/documents/{docId}", consumes = "multipart/form-data")
    public ResponseEntity<?> updateDocumentMultipart(
            @PathVariable Long docId,
            @RequestParam(value = "file",       required = false) MultipartFile file,
            @RequestParam(value = "statut",     required = false) String statutParam,
            @RequestParam(value = "fichierUrl", required = false) String fichierUrlParam) {
        try {
            boolean hasFile = (file != null && !file.isEmpty());
            String statut = resolveStatutDocument(statutParam, hasFile);

            String fileUrl = fichierUrlParam;

            if (hasFile) {
                if (file.getSize() > 10 * 1024 * 1024)
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "Fichier trop volumineux (max 10 MB)"));

                String originalName = file.getOriginalFilename() != null
                        ? file.getOriginalFilename() : "document";
                String ext = originalName.contains(".")
                        ? originalName.substring(originalName.lastIndexOf(".")).toLowerCase() : "";
                if (!ext.matches("\\.(pdf|jpg|jpeg|png|gif|webp)"))
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "Format non supporté. Formats acceptés : PDF, JPG, PNG"));

                Path uploadPath = Paths.get("uploads/documents/");
                if (!Files.exists(uploadPath)) Files.createDirectories(uploadPath);
                String fileName = UUID.randomUUID() + "_"
                        + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
                Files.copy(file.getInputStream(), uploadPath.resolve(fileName),
                        StandardCopyOption.REPLACE_EXISTING);
                fileUrl = "/api/upload/document/view/" + fileName;
            }

            File fileEntity = null;
            if (fileUrl != null) {
                fileEntity = File.builder()
                        .nomFichier(file != null && file.getOriginalFilename() != null
                                ? file.getOriginalFilename() : "document")
                        .nomStockage(fileUrl.substring(fileUrl.lastIndexOf("/") + 1))
                        .url(fileUrl)
                        .typeFichier("DOCUMENT_VISA")
                        .tailleFichier(file != null ? file.getSize() : 0L)
                        .contentType(file != null ? file.getContentType() : "application/octet-stream")
                        .build();
                fileEntity = fileRepository.save(fileEntity);
            }

            Documentvisa doc = (fileEntity != null)
                    ? demandevisaService.updateDocumentWithFile(docId, statut, fileEntity)
                    : demandevisaService.updateDocumentStatut(docId, statut, null);

            try {
                notifierAdmins(doc);
            } catch (Exception ex) {
                log.warn("⚠️ Notif admin upload non bloquante docId={}: {}", docId, ex.getMessage());
            }

            return ResponseEntity.ok(doc);

        } catch (Exception e) {
            log.error("❌ Upload document visa docId={}: {}", docId, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/documents/{docId}/json")
    public ResponseEntity<?> updateDocumentJson(@PathVariable Long docId,
                                                @RequestBody Map<String, String> body) {
        try {
            String statut = resolveStatutDocument(body.get("statut"), false);
            Documentvisa doc = demandevisaService.updateDocumentStatut(
                    docId, statut, body.get("fichierUrl"));
            return ResponseEntity.ok(doc);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private void notifierAdmins(Documentvisa doc) {
        if (doc == null) return;

        String nomDocument = doc.getNomDocument() != null ? doc.getNomDocument() : "document";
        String candidatNom = "Un candidat";
        Long   demandeId   = null;

        try {
            if (doc.getDemandeVisa() != null) {
                Demandevisa demande = doc.getDemandeVisa();
                demandeId = demande.getId();

                if (demande.getCandidatNom() != null && !demande.getCandidatNom().isBlank()) {
                    candidatNom = demande.getCandidatNom();
                } else if (demande.getCandidatId() != null) {
                    String nomBdd = candidatRepository.findById(demande.getCandidatId())
                            .map(c -> {
                                String p = c.getPrenom() != null ? c.getPrenom() : "";
                                String n = c.getNom()    != null ? c.getNom()    : "";
                                return (p + " " + n).trim();
                            })
                            .orElse("");
                    if (!nomBdd.isBlank()) candidatNom = nomBdd;
                }
            }
        } catch (Exception e) {
            log.warn("⚠️ Résolution demande doc#{} échouée: {}", doc.getId(), e.getMessage());
        }

        notificationService.notifierAdminsUploadDoc(
                demandeId != null ? demandeId : doc.getId(),
                candidatNom,
                nomDocument
        );
    }

    private String resolveStatutVisa(String statutStr) {
        if (statutStr == null || statutStr.isBlank()) return StatutVisa.EN_COURS.name();
        try {
            return StatutVisa.valueOf(statutStr.toUpperCase()).name();
        } catch (IllegalArgumentException e) {
            log.warn("⚠️ Statut visa inconnu '{}' → fallback {}", statutStr, StatutVisa.EN_COURS);
            return StatutVisa.EN_COURS.name();
        }
    }

    // ✅ CORRIGÉ : logique correcte
    private String resolveStatutDocument(String statutParam, boolean hasFile) {
        if (statutParam != null && !statutParam.isBlank()) {
            String up = statutParam.toUpperCase();
            if (up.equals("FOURNI") || up.equals("VALIDE") || up.equals("MANQUANT") || up.equals("SOUMIS")) {
                return up;
            }
        }
        // hasFile = true → le candidat a uploadé → SOUMIS
        // hasFile = false → garder MANQUANT par défaut
        return hasFile ? "SOUMIS" : "MANQUANT";
    }
}