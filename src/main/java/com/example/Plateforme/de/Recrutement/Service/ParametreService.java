package com.example.Plateforme.de.Recrutement.Service;

import com.example.Plateforme.de.Recrutement.model.Parametre;
import com.example.Plateforme.de.Recrutement.repository.ParametreRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Slf4j
@RequiredArgsConstructor
@Service
public class ParametreService {

    private final ParametreRepository parametreRepository;

    /** Retourne tous les paramètres. */
    public List<Parametre> getAll() {
        return parametreRepository.findAll();
    }

    /** Retourne la valeur d'une clé (ou valeur par défaut si introuvable). */
    public String getValeur(String cle, String defaultValue) {
        return parametreRepository.findByCle(cle)
                .map(Parametre::getValeur)
                .orElse(defaultValue);
    }

    /** Retourne la valeur d'une clé en Integer. */
    public int getInt(String cle, int defaultValue) {
        try {
            return Integer.parseInt(getValeur(cle, String.valueOf(defaultValue)));
        } catch (NumberFormatException e) {
            return defaultValue;
        }
    }

    /** Retourne la valeur d'une clé en Boolean. */
    public boolean getBoolean(String cle, boolean defaultValue) {
        return Boolean.parseBoolean(getValeur(cle, String.valueOf(defaultValue)));
    }

    /** Créer ou mettre à jour un paramètre. */
    public Parametre upsert(Parametre parametre) {
        return parametreRepository.findByCle(parametre.getCle())
                .map(existing -> {
                    existing.setValeur(parametre.getValeur());
                    existing.setType(parametre.getType());
                    existing.setLangue(parametre.getLangue());
                    existing.setDescription(parametre.getDescription());
                    log.info("✅ Paramètre mis à jour — clé={}", parametre.getCle());
                    return parametreRepository.save(existing);
                })
                .orElseGet(() -> {
                    log.info("✅ Nouveau paramètre créé — clé={}", parametre.getCle());
                    return parametreRepository.save(parametre);
                });
    }

    /** Mettre à jour uniquement la valeur d'une clé existante. */
    public Parametre updateValeur(Long id, String nouvelleValeur) {
        Parametre p = parametreRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Paramètre #" + id + " introuvable"));
        p.setValeur(nouvelleValeur);
        log.info("✅ Valeur mise à jour — clé={} valeur={}", p.getCle(), nouvelleValeur);
        return parametreRepository.save(p);
    }

    /** Mettre à jour plusieurs paramètres d'un coup (Map clé → valeur). */
    public void updateBulk(Map<String, String> updates) {
        updates.forEach((cle, valeur) ->
                parametreRepository.findByCle(cle).ifPresent(p -> {
                    p.setValeur(valeur);
                    parametreRepository.save(p);
                    log.info("✅ Bulk update — clé={} valeur={}", cle, valeur);
                })
        );
    }

    /** Supprimer un paramètre. */
    public void delete(Long id) {
        if (!parametreRepository.existsById(id))
            throw new RuntimeException("Paramètre #" + id + " introuvable");
        parametreRepository.deleteById(id);
        log.info("🗑️ Paramètre #{} supprimé", id);
    }
}