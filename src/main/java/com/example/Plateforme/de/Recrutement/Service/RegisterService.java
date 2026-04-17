package com.example.Plateforme.de.Recrutement.Service;

import com.example.Plateforme.de.Recrutement.Service.EmailService;
import com.example.Plateforme.de.Recrutement.enums.Role;
import com.example.Plateforme.de.Recrutement.model.Candidat;
import com.example.Plateforme.de.Recrutement.model.Entreprise;
import com.example.Plateforme.de.Recrutement.model.Utilisateur;
import com.example.Plateforme.de.Recrutement.repository.CandidatRepository;
import com.example.Plateforme.de.Recrutement.repository.EntrepriseRepository;
import com.example.Plateforme.de.Recrutement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RequiredArgsConstructor
@Service
public class RegisterService {

    private final UserRepository       userRepository;
    private final PasswordEncoder      passwordEncoder;
    private final EmailService         emailService;
    private final CandidatRepository   candidatRepository;
    private final EntrepriseRepository entrepriseRepository;

    @Value("${app.frontend.url}")
    private String frontendUrl;

    /** Inscriptions supportées : fr, en, ar, de, es, zh */
    private static final String LANG_PATTERN = "^(fr|en|ar|de|es|zh)$";

    @Transactional
    public String register(Map<String, Object> data) {

        String email   = str(data, "email").toLowerCase().trim();
        String password = str(data, "password");
        Role   role    = Role.valueOf(str(data, "role").toUpperCase());

        // Langue préférée choisie à l'inscription (si fournie)
        String langue = str(data, "langue");
        if (langue == null || !langue.matches(LANG_PATTERN)) langue = "fr";

        // ── Vérifier si email déjà existant ──
        userRepository.findByEmail(email).ifPresent(existing -> {
            if (!existing.isEmailVerifie()) {
                // Renvoyer un nouveau token de vérification
                existing.setVerificationToken(UUID.randomUUID().toString());
                existing.setVerificationTokenExpiry(LocalDateTime.now().plusHours(24));
                userRepository.save(existing);
                envoyerEmailVerification(email, existing.getVerificationToken(), role);
                throw new RuntimeException("Un nouvel email de vérification a été envoyé !");
            }
            throw new RuntimeException("Email déjà utilisé !");
        });

        // ── Créer l'utilisateur ──
        String token = UUID.randomUUID().toString();
        Utilisateur user = Utilisateur.builder()
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(role)
                .validated(false)
                .emailVerifie(false)
                .langue(langue)
                .verificationToken(token)
                .verificationTokenExpiry(LocalDateTime.now().plusHours(24))
                .build();

        Utilisateur savedUser = userRepository.save(user);
        log.info("✅ Utilisateur créé — id={} email={} role={} langue={}", savedUser.getId(), email, role, langue);

        // ── Créer le profil lié ──
        if (role == Role.CANDIDAT) {
            createCandidatProfile(savedUser, data);
        } else if (role == Role.ENTREPRISE) {
            createEntrepriseProfile(savedUser, data);
        }

        envoyerEmailVerification(email, token, role);
        return "Inscription réussie ! Vérifiez votre email.";
    }

    // ── Profil Candidat ──
    private void createCandidatProfile(Utilisateur user, Map<String, Object> data) {
        Candidat candidat = new Candidat();
        candidat.setUser(user);
        candidat.setNom(str(data, "nom"));
        candidat.setPrenom(str(data, "prenom"));
        candidat.setVille(str(data, "ville"));
        candidat.setTelephone(str(data, "telephone"));
        candidat.setNationalite(str(data, "nationalite"));
        candidat.setLinkedin(str(data, "linkedin"));
        // ✅ FIX: activer les notifications par défaut à l'inscription
        candidat.setNotifNouvelleOffre(true);
        candidatRepository.save(candidat);
        log.info("✅ Profil candidat créé pour userId={}", user.getId());
    }

    // ── Profil Entreprise ──
    private void createEntrepriseProfile(Utilisateur user, Map<String, Object> data) {
        Entreprise entreprise = new Entreprise();
        entreprise.setUser(user);
        entreprise.setNomEntreprise(str(data, "nomEntreprise"));
        entreprise.setTelephone(str(data, "telephone"));
        entreprise.setVille(str(data, "ville"));
        entreprise.setSecteur(str(data, "secteur"));
        entreprise.setEmailEntreprise(str(data, "email")); // champ envoyé = "email"
        entreprise.setTaille(str(data, "taille"));
        entreprise.setPays(str(data, "pays"));
        entreprise.setSiteWeb(str(data, "siteWeb"));
        entreprise.setDescription(str(data, "description"));
        entrepriseRepository.save(entreprise);
        log.info("✅ Profil entreprise créé pour userId={}", user.getId());
    }

    // ── Helper null-safe ──
    private String str(Map<String, Object> data, String key) {
        Object val = data.get(key);
        if (val == null) return null;
        String s = val.toString().trim();
        return s.isEmpty() ? null : s;
    }

    // ── Email de vérification ──
    private void envoyerEmailVerification(String email, String token, Role role) {
        String lien = frontendUrl + "/verify-email?token=" + token;
        String messageRole = role == Role.ENTREPRISE
                ? "Après vérification, votre compte sera examiné par notre équipe avant activation."
                : "Après vérification, vous pouvez vous connecter directement.";

        String html = """
            <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;
                        background:#f0f4f8;padding:40px 20px;">
              <div style="background:white;border-radius:18px;padding:40px;
                          box-shadow:0 4px 20px rgba(0,0,0,0.06);">
                <div style="text-align:center;margin-bottom:32px;">
                  <div style="display:inline-block;background:#060b13;
                              padding:10px 24px;border-radius:12px;">
                    <span style="color:white;font-size:18px;font-weight:800;">RecruitPro</span>
                  </div>
                </div>
                <h1 style="color:#0f172a;font-size:22px;font-weight:700;
                           text-align:center;margin:0 0 12px;">Confirmez votre email</h1>
                <p style="color:#64748b;text-align:center;margin:0 0 8px;font-size:14px;">%s</p>
                <p style="color:#94a3b8;text-align:center;margin:0 0 32px;font-size:13px;">
                  Ce lien expire dans <strong>24 heures</strong>.
                </p>
                <div style="text-align:center;margin-bottom:32px;">
                  <a href="%s"
                     style="background:#26c1c9;color:white;padding:14px 36px;
                            border-radius:10px;text-decoration:none;
                            font-size:15px;font-weight:700;display:inline-block;">
                    Activer mon compte
                  </a>
                </div>
                <div style="background:#f8fafc;border-radius:10px;padding:16px;
                            border-left:3px solid #26c1c9;">
                  <p style="color:#64748b;font-size:13px;margin:0;">
                    🔒 Si vous n'avez pas créé de compte, ignorez cet email.
                  </p>
                </div>
                <p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:24px;">
                  © 2026 RecruitPro · Tous droits réservés
                </p>
              </div>
            </div>
            """.formatted(messageRole, lien);

        emailService.sendHtmlEmail(email, "✅ Confirmez votre email — RecruitPro", html);
    }
}