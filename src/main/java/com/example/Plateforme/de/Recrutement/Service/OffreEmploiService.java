package com.example.Plateforme.de.Recrutement.Service;

import com.example.Plateforme.de.Recrutement.exception.OffreNotFoundException;
import com.example.Plateforme.de.Recrutement.model.OffreEmploi;
import com.example.Plateforme.de.Recrutement.repository.CandidatureRepository;
import com.example.Plateforme.de.Recrutement.repository.EntrepriseRepository;
import com.example.Plateforme.de.Recrutement.repository.OffreEmploiRepository;
import com.example.Plateforme.de.Recrutement.repository.UserRepository;
import com.example.Plateforme.de.Recrutement.model.Entreprise;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@AllArgsConstructor
@Service
public class OffreEmploiService {

    private final OffreEmploiRepository repository;
    private final EntrepriseRepository entrepriseRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final CandidatureRepository candidatureRepository;

    private static final int QUOTA_GRATUIT = 20;

    private String resolveNomEntreprise(Long entrepriseId) {
        if (entrepriseId == null) return null;
        return entrepriseRepository.findById(entrepriseId)
                .map(e -> e.getNomEntreprise())
                .filter(nom -> nom != null && !nom.isBlank())
                .orElseGet(() ->
                        entrepriseRepository.findByUserId(entrepriseId)
                                .map(e -> e.getNomEntreprise())
                                .filter(nom -> nom != null && !nom.isBlank())
                                .orElse(null)
                );
    }

    private boolean verifierQuota(Long entrepriseId) {
        try {
            Entreprise entreprise = entrepriseRepository.findById(entrepriseId)
                    .orElseThrow(() -> new RuntimeException("Entreprise introuvable"));
            int quotaExtra = entreprise.getQuotaExtra() != null ? entreprise.getQuotaExtra() : 0;
            int quotaTotal = quotaExtra >= 9999 ? 9999 : QUOTA_GRATUIT + quotaExtra;
            long nombreOffresActuelles = repository.countByEntrepriseId(entrepriseId);
            log.info("📊 Vérification quota: actuel={}, quotaTotal={}, extra={}",
                    nombreOffresActuelles, quotaTotal, quotaExtra);
            return nombreOffresActuelles < quotaTotal;
        } catch (Exception e) {
            log.error("❌ Erreur vérification quota: {}", e.getMessage());
            return true;
        }
    }

    public OffreEmploi createOffre(OffreEmploi offre) {
        if (!verifierQuota(offre.getEntrepriseId())) {
            throw new RuntimeException("Quota d'offres atteint. Veuillez souscrire à un plan pour publier plus d'offres.");
        }
        offre.setNomEntreprise(resolveNomEntreprise(offre.getEntrepriseId()));
        OffreEmploi saved = repository.save(offre);
        try {
            notificationService.notifierTousLesCandidats(
                    saved.getId(),
                    saved.getTitre(),
                    saved.getNomEntreprise()
            );
        } catch (Exception e) {
            log.warn("⚠️ Notification nouvelle offre échouée : {}", e.getMessage());
        }
        return saved;
    }

    public List<OffreEmploi> getOffresByEntreprise(Long id) {
        List<OffreEmploi> offres = repository.findByEntrepriseId(id);
        fillNomEntreprise(offres);
        return offres;
    }

    public List<OffreEmploi> getOffresOuvertes() {
        List<OffreEmploi> offres = repository.findByStatutOrderByDateCreationDesc("ouverte");
        fillNomEntreprise(offres);
        return offres;
    }

    public void deleteOffre(Long id) {
        if (!repository.existsById(id)) {
            throw new OffreNotFoundException(id);
        }
        repository.deleteById(id);
    }

    public OffreEmploi updateOffre(Long id, OffreEmploi updated) {
        OffreEmploi offre = repository.findById(id)
                .orElseThrow(() -> new OffreNotFoundException(id));

        boolean wasClosed = !"fermée".equals(offre.getStatut())
                && "fermée".equals(updated.getStatut());

        offre.setStatut(updated.getStatut());
        offre.setTitre(updated.getTitre());
        offre.setDescription(updated.getDescription());
        offre.setLocalisation(updated.getLocalisation());
        offre.setTypeContrat(updated.getTypeContrat());
        offre.setSalaireMin(updated.getSalaireMin());
        offre.setSalaireMax(updated.getSalaireMax());
        offre.setDateExpiration(updated.getDateExpiration());
        offre.setNombrePostes(updated.getNombrePostes());

        String nomResolu = resolveNomEntreprise(offre.getEntrepriseId());
        if (nomResolu != null) {
            offre.setNomEntreprise(nomResolu);
        }

        OffreEmploi saved = repository.save(offre);

        if (wasClosed) {
            try {
                List<Long> candidatUserIds = candidatureRepository
                        .findByOffreId(id)
                        .stream()
                        .map(c -> c.getCandidat() != null ? c.getCandidat().getUser().getId() : null)
                        .filter(uid -> uid != null)
                        .distinct()
                        .toList();
                notificationService.notifierCandidatsOffreFermee(
                        id,
                        saved.getTitre(),
                        candidatUserIds
                );
            } catch (Exception e) {
                log.warn("⚠️ Notification offre fermée échouée : {}", e.getMessage());
            }
        }
        return saved;
    }

    private void fillNomEntreprise(List<OffreEmploi> offres) {
        offres.forEach(o -> {
            String nomResolu = resolveNomEntreprise(o.getEntrepriseId());
            if (nomResolu != null && !nomResolu.equals(o.getNomEntreprise())) {
                o.setNomEntreprise(nomResolu);
                repository.save(o);
            }
        });
    }

    public OffreEmploi updateGeocode(Long id, String adresse) {
        OffreEmploi offre = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Offre introuvable"));
        offre.setAdresseGeocodee(adresse);
        return repository.save(offre);
    }
}