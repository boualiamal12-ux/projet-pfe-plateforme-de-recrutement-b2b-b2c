package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.model.Entreprise;
import com.example.Plateforme.de.Recrutement.model.Paiement;
import com.example.Plateforme.de.Recrutement.repository.EntrepriseRepository;
import com.example.Plateforme.de.Recrutement.repository.PaiementRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

@Slf4j
@RequiredArgsConstructor
@RestController
@CrossOrigin(origins = "http://localhost:3000")
public class PaiementController {

    private static final int QUOTA_GRATUIT = 20;
    private static final Map<String, Integer> PLAN_OFFRES = Map.of(
            "starter", 10,
            "pro", 30,
            "enterprise", 9999
    );

    private final EntrepriseRepository entrepriseRepository;
    private final PaiementRepository paiementRepository;

    // GET /api/entreprises/quota
    @GetMapping("/api/entreprises/quota")
    public ResponseEntity<?> getQuota(@RequestHeader("X-User-Id") Long userId) {
        try {
            Entreprise entreprise = entrepriseRepository.findByUserId(userId)
                    .orElseThrow(() -> new RuntimeException("Entreprise introuvable"));
            int quotaExtra = entreprise.getQuotaExtra() != null ? entreprise.getQuotaExtra() : 0;
            int quotaTotal = quotaExtra >= 9999 ? 9999 : QUOTA_GRATUIT + quotaExtra;
            return ResponseEntity.ok(Map.of(
                    "quotaGratuit", QUOTA_GRATUIT,
                    "quotaExtra", quotaExtra,
                    "quotaTotal", quotaTotal
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // POST /api/paiements/valider (simulation)
    @PostMapping("/api/paiements/valider")
    public ResponseEntity<?> validerPaiement(@RequestHeader("X-User-Id") Long userId,
                                             @RequestBody Map<String, Object> body) {
        try {
            String planId = body.get("planId").toString().toLowerCase();
            if (!PLAN_OFFRES.containsKey(planId))
                return ResponseEntity.badRequest().body(Map.of("error", "Plan invalide"));

            int offresAjouter = PLAN_OFFRES.get(planId);
            Entreprise entreprise = entrepriseRepository.findByUserId(userId)
                    .orElseThrow(() -> new RuntimeException("Entreprise introuvable"));

            // Enregistrer paiement
            Paiement p = new Paiement();
            p.setEntrepriseId(entreprise.getId());
            p.setUserId(userId);
            p.setPlanId(planId);
            p.setOffresAjoutees(offresAjouter == 9999 ? null : offresAjouter);
            p.setDatePaiement(LocalDateTime.now());
            p.setStatut("VALIDE");
            p.setReferenceGateway("SIMU_" + System.currentTimeMillis());
            paiementRepository.save(p);

            // Mettre à jour quota
            int ancienExtra = entreprise.getQuotaExtra() != null ? entreprise.getQuotaExtra() : 0;
            int nouvelExtra = offresAjouter == 9999 ? 9999 : ancienExtra + offresAjouter;
            entreprise.setQuotaExtra(nouvelExtra);
            entrepriseRepository.save(entreprise);

            int quotaTotal = nouvelExtra == 9999 ? 9999 : QUOTA_GRATUIT + nouvelExtra;
            return ResponseEntity.ok(Map.of(
                    "message", "Paiement validé",
                    "quotaTotal", quotaTotal,
                    "success", true
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}