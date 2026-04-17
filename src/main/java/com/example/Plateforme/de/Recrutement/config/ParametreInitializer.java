package com.example.Plateforme.de.Recrutement.config;

import com.example.Plateforme.de.Recrutement.model.Parametre;
import com.example.Plateforme.de.Recrutement.repository.ParametreRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;

import java.util.List;

@Configuration
@RequiredArgsConstructor
public class ParametreInitializer {

    private final ParametreRepository parametreRepository;

    @Bean
    @Order(2) // ✅ FIX — يمشي بعد AdminInitializer
    CommandLineRunner initParametres() {
        return args -> {
            List<Parametre> defaults = List.of(
                    Parametre.builder()
                            .cle("NOM_PLATEFORME")
                            .valeur("RecruitPro")
                            .type("STRING")
                            .description("Nom affiché de la plateforme")
                            .build(),

                    Parametre.builder()
                            .cle("EMAIL_SUPPORT")
                            .valeur("support@recruitpro.tn")
                            .type("EMAIL")
                            .description("Email de contact du support")
                            .build(),

                    Parametre.builder()
                            .cle("MAX_OFFRES_PAR_ENTREPRISE")
                            .valeur("20")
                            .type("INTEGER")
                            .description("Nombre maximum d'offres actives par entreprise")
                            .build(),

                    Parametre.builder()
                            .cle("DELAI_EXPIRATION_OFFRE_JOURS")
                            .valeur("30")
                            .type("INTEGER")
                            .description("Durée de vie d'une offre en jours avant expiration automatique")
                            .build(),

                    Parametre.builder()
                            .cle("MAINTENANCE_MODE")
                            .valeur("false")
                            .type("BOOLEAN")
                            .description("Activer le mode maintenance (bloque l'accès public)")
                            .build(),

                    Parametre.builder()
                            .cle("INSCRIPTION_ENTREPRISE_OUVERTE")
                            .valeur("true")
                            .type("BOOLEAN")
                            .description("Autoriser les nouvelles inscriptions entreprises")
                            .build(),

                    Parametre.builder()
                            .cle("INSCRIPTION_CANDIDAT_OUVERTE")
                            .valeur("true")
                            .type("BOOLEAN")
                            .description("Autoriser les nouvelles inscriptions candidats")
                            .build(),

                    Parametre.builder()
                            .cle("URL_FRONTEND")
                            .valeur("http://localhost:3000")
                            .type("URL")
                            .description("URL du frontend (utilisée dans les emails)")
                            .build()
            );

            int created = 0;
            for (Parametre p : defaults) {
                if (!parametreRepository.existsByCle(p.getCle())) {
                    parametreRepository.save(p);
                    created++;
                }
            }

            if (created > 0)
                System.out.println("✅ " + created + " paramètre(s) par défaut insérés.");
            else
                System.out.println("ℹ️ Paramètres déjà initialisés.");
        };
    }
}