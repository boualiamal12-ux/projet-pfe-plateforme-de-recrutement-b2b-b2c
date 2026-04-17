package com.example.Plateforme.de.Recrutement.config;

import com.example.Plateforme.de.Recrutement.enums.Role;
import com.example.Plateforme.de.Recrutement.model.Utilisateur;
import com.example.Plateforme.de.Recrutement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

@Configuration
@RequiredArgsConstructor
public class AdminInitializer {

    private final UserRepository        userRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    @Bean
    @Order(1) // ✅ FIX — يمشي قبل ParametreInitializer
    CommandLineRunner initAdmin() {
        return args -> {
            if (userRepository.findByEmail(adminEmail).isEmpty()) {
                Utilisateur admin = new Utilisateur();
                admin.setEmail(adminEmail);
                admin.setPassword(passwordEncoder.encode(adminPassword));
                admin.setRole(Role.ADMIN);
                admin.setValidated(true);
                admin.setEmailVerifie(true);
                admin.setVerificationToken(null);
                admin.setVerificationTokenExpiry(null);

                userRepository.save(admin);

                System.out.println("--------------------------------------");
                System.out.println("✅ Compte Admin créé :");
                System.out.println("📧 Email    : " + adminEmail);
                System.out.println("🔑 Password : [PROTECTED]");
                System.out.println("--------------------------------------");
            } else {
                // ✅ S'assurer que l'admin existant peut se connecter
                userRepository.findByEmail(adminEmail).ifPresent(admin -> {
                    boolean updated = false;
                    if (!admin.isEmailVerifie()) {
                        admin.setEmailVerifie(true);
                        updated = true;
                    }
                    if (!admin.isValidated()) {
                        admin.setValidated(true);
                        updated = true;
                    }
                    if (updated) {
                        userRepository.save(admin);
                        System.out.println("✅ Admin existant mis à jour (emailVerifie=true, validated=true).");
                    }
                });
                System.out.println("ℹ️ Compte Admin existe déjà.");
            }
        };
    }
}