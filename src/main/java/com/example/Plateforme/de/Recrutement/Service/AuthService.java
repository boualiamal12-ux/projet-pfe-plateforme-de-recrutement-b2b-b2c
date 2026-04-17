package com.example.Plateforme.de.Recrutement.Service;

import com.example.Plateforme.de.Recrutement.Security.JwtUtil;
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
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RequiredArgsConstructor
@Service
public class AuthService {

    private final UserRepository        userRepository;
    private final CandidatRepository    candidatRepository;
    private final EntrepriseRepository  entrepriseRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final EmailService          emailService;
    private final JwtUtil               jwtUtil;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    // ─────────────────────────────────────────────────────────────
    //  INSCRIPTION
    // ─────────────────────────────────────────────────────────────
    @Transactional
    public Map<String, String> register(Map<String, Object> body) {

        String email    = getString(body, "email");
        String password = getString(body, "password");
        String roleStr  = getString(body, "role");
        String langue   = getString(body, "langue", "fr");

        if (email == null || email.isBlank())
            throw new RuntimeException("L'email est obligatoire.");

        if (userRepository.findByEmail(email).isPresent())
            throw new RuntimeException("Un compte avec cet email existe déjà.");

        Role role;
        try {
            role = Role.valueOf(roleStr.toUpperCase());
        } catch (Exception e) {
            throw new RuntimeException("Rôle invalide : " + roleStr);
        }

        // ── Créer l'utilisateur ──
        Utilisateur user = new Utilisateur();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole(role);
        user.setLangue(langue);
        user.setEmailVerifie(false);
        user.setValidated(false);
        user.setDateCreation(LocalDate.now());

        if (role == Role.CANDIDAT) {
            user.setNom(getString(body, "nom"));
            user.setPrenom(getString(body, "prenom"));
        } else if (role == Role.ENTREPRISE) {
            user.setNom(getString(body, "nomEntreprise"));
        }

        // ── Token de vérification unique ──
        String verificationToken = UUID.randomUUID().toString();
        user.setVerificationToken(verificationToken);
        user.setVerificationTokenExpiry(LocalDateTime.now().plusHours(24));

        Utilisateur saved = userRepository.save(user);
        log.info("✅ Utilisateur créé id={} role={}", saved.getId(), role);

        // ── Profil métier ──
        if (role == Role.CANDIDAT)   createCandidatProfil(saved, body);
        if (role == Role.ENTREPRISE) createEntrepriseProfil(saved, body);

        // ── Email de vérification ──
        sendVerificationEmail(saved, verificationToken);

        return Map.of("message",
                "Inscription réussie. Vérifiez votre email pour activer votre compte.");
    }

    // ─────────────────────────────────────────────────────────────
    //  VÉRIFICATION EMAIL
    // ─────────────────────────────────────────────────────────────
    @Transactional
    public Map<String, Object> verifyEmail(String token) {

        Utilisateur user = userRepository.findByVerificationToken(token)
                .orElseThrow(() -> new RuntimeException(
                        "Lien invalide ou déjà utilisé. Inscrivez-vous à nouveau."));

        if (user.isEmailVerifie()) {
            return Map.of("message", "Email déjà vérifié.", "role", user.getRole().name());
        }

        if (user.getVerificationTokenExpiry() != null &&
                user.getVerificationTokenExpiry().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Lien expiré — veuillez vous inscrire à nouveau.");
        }

        user.setEmailVerifie(true);
        user.setVerificationToken(null);
        user.setVerificationTokenExpiry(null);
        userRepository.save(user);

        log.info("✅ Email vérifié userId={} role={}", user.getId(), user.getRole());

        if (user.getRole() == Role.ENTREPRISE) {
            sendEntrepriseWaitingEmail(user);
        }

        return Map.of("message", "Email vérifié avec succès.", "role", user.getRole().name());
    }

    // ─────────────────────────────────────────────────────────────
    //  CONNEXION
    // ─────────────────────────────────────────────────────────────
    public Map<String, Object> login(Map<String, String> body) {

        String email    = body.get("email");
        String password = body.get("password");

        Utilisateur user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Email ou mot de passe incorrect."));

        if (!passwordEncoder.matches(password, user.getPassword()))
            throw new RuntimeException("Email ou mot de passe incorrect.");

        if (!user.isEmailVerifie() && user.getRole() != Role.ADMIN) {
            throw new RuntimeException(
                    "Veuillez vérifier votre email avant de vous connecter. " +
                            "Consultez votre boîte mail (" + email + ").");
        }

        if (user.getRole() == Role.ENTREPRISE && !user.isValidated()) {
            throw new RuntimeException(
                    "Votre compte entreprise est en cours d'examen par notre équipe. " +
                            "Vous recevrez un email dès que votre compte sera approuvé.");
        }

        String token = jwtUtil.generateToken(user.getEmail(), user.getRole().name());

        return Map.of(
                "token",  token,
                "id",     user.getId(),
                "email",  user.getEmail(),
                "role",   user.getRole().name(),
                "langue", user.getLangue() != null ? user.getLangue() : "fr"
        );
    }

    // ─────────────────────────────────────────────────────────────
    //  FORGOT PASSWORD
    // ─────────────────────────────────────────────────────────────
    @Transactional
    public Map<String, String> forgotPassword(String email) {
        // Toujours retourner le même message (anti-enumération)
        userRepository.findByEmail(email.toLowerCase().trim()).ifPresent(user -> {
            String token = UUID.randomUUID().toString();
            user.setVerificationToken(token);
            user.setVerificationTokenExpiry(LocalDateTime.now().plusHours(1));
            userRepository.save(user);
            sendResetPasswordEmail(user, token);
            log.info("📧 Reset password envoyé à {}", email);
        });
        return Map.of("message",
                "Si cet email existe, un lien de réinitialisation a été envoyé.");
    }

    // ─────────────────────────────────────────────────────────────
    //  RESET PASSWORD
    // ─────────────────────────────────────────────────────────────
    @Transactional
    public Map<String, String> resetPassword(String token, String newPassword) {

        Utilisateur user = userRepository.findByVerificationToken(token)
                .orElseThrow(() -> new RuntimeException("Lien invalide ou expiré."));

        if (user.getVerificationTokenExpiry() == null ||
                user.getVerificationTokenExpiry().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Lien expiré — veuillez recommencer.");
        }

        if (newPassword == null || newPassword.length() < 8) {
            throw new RuntimeException(
                    "Le mot de passe doit contenir au moins 8 caractères.");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setVerificationToken(null);
        user.setVerificationTokenExpiry(null);
        userRepository.save(user);

        log.info("✅ Mot de passe réinitialisé pour userId={}", user.getId());
        return Map.of("message", "Mot de passe mis à jour avec succès.");
    }

    // ─────────────────────────────────────────────────────────────
    //  Profils métier
    // ─────────────────────────────────────────────────────────────
    private void createCandidatProfil(Utilisateur user, Map<String, Object> body) {
        try {
            Candidat c = new Candidat();
            c.setUser(user);
            c.setNom(getString(body, "nom"));
            c.setPrenom(getString(body, "prenom"));
            c.setVille(getString(body, "ville"));
            c.setNationalite(getString(body, "nationalite"));
            c.setTelephone(getString(body, "telephone"));
            c.setLinkedin(getString(body, "linkedin"));
            candidatRepository.save(c);
            log.info("✅ Profil candidat créé userId={}", user.getId());
        } catch (Exception e) {
            log.error("❌ Profil candidat : {}", e.getMessage());
        }
    }

    private void createEntrepriseProfil(Utilisateur user, Map<String, Object> body) {
        try {
            Entreprise e = new Entreprise();
            e.setUser(user);
            e.setNomEntreprise(getString(body, "nomEntreprise"));
            e.setSecteur(getString(body, "secteur"));
            e.setTaille(getString(body, "taille"));
            e.setPays(getString(body, "pays"));
            e.setVille(getString(body, "ville"));
            e.setSiteWeb(getString(body, "siteWeb"));
            e.setDescription(getString(body, "description"));
            e.setTelephone(getString(body, "telephone"));
            e.setEmailEntreprise(getString(body, "email"));
            entrepriseRepository.save(e);
            log.info("✅ Profil entreprise créé userId={}", user.getId());
        } catch (Exception ex) {
            log.error("❌ Profil entreprise : {}", ex.getMessage());
        }
    }

    // ─────────────────────────────────────────────────────────────
    //  Emails
    // ─────────────────────────────────────────────────────────────
    private void sendVerificationEmail(Utilisateur user, String token) {
        try {
            String lien          = frontendUrl + "/verify-email?token=" + token;
            boolean isEntreprise = user.getRole() == Role.ENTREPRISE;
            String prenom        = isEntreprise
                    ? (user.getNom() != null ? user.getNom() : "votre équipe")
                    : (user.getPrenom() != null ? user.getPrenom() : "vous");

            String message = isEntreprise
                    ? "Cliquez ci-dessous pour vérifier votre email. Votre compte sera ensuite examiné par notre équipe avant activation."
                    : "Cliquez ci-dessous pour activer votre compte et commencer votre recherche d'emploi.";

            String html = """
                <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#f0f4f8;padding:40px 0;">
                  <div style="background:#fff;border-radius:20px;padding:40px;max-width:520px;margin:auto;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
                    <div style="text-align:center;margin-bottom:28px;">
                      <div style="display:inline-block;background:#060b13;border-radius:12px;padding:10px 20px;">
                        <span style="color:#26c1c9;font-weight:800;font-size:18px;">R</span>
                        <span style="color:#fff;font-weight:800;font-size:16px;margin-left:8px;">RecruitPro</span>
                      </div>
                    </div>
                    <h2 style="color:#0f172a;font-size:24px;font-weight:800;margin:0 0 12px;">Activez votre compte 👋</h2>
                    <p style="color:#64748b;font-size:15px;line-height:1.7;margin:0 0 24px;">
                      Bonjour <strong style="color:#0f172a;">%s</strong>,<br>
                      Merci de vous être inscrit(e) sur RecruitPro.<br><br>%s
                    </p>
                    <div style="text-align:center;margin:32px 0;">
                      <a href="%s" style="display:inline-block;background:#26c1c9;color:#fff;padding:16px 40px;border-radius:12px;text-decoration:none;font-weight:700;font-size:15px;">
                        ✅ Activer mon compte
                      </a>
                    </div>
                    <p style="color:#94a3b8;font-size:12px;text-align:center;line-height:1.7;">
                      Lien de secours :<br>
                      <a href="%s" style="color:#26c1c9;word-break:break-all;">%s</a>
                    </p>
                    <hr style="border:none;border-top:1px solid #f1f5f9;margin:24px 0;">
                    <p style="color:#cbd5e1;font-size:11px;text-align:center;">
                      Ce lien expire dans 24h. Si vous n'êtes pas à l'origine de cette inscription, ignorez cet email.
                    </p>
                  </div>
                </div>
                """.formatted(prenom, message, lien, lien, lien);

            emailService.sendHtmlEmail(user.getEmail(), "✅ Activez votre compte RecruitPro", html);
            log.info("📧 Email de vérification envoyé à {}", user.getEmail());

        } catch (Exception e) {
            log.error("❌ Envoi email vérification : {}", e.getMessage());
        }
    }

    private void sendEntrepriseWaitingEmail(Utilisateur user) {
        try {
            String html = """
                <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#f0f4f8;padding:40px 0;">
                  <div style="background:#fff;border-radius:20px;padding:40px;max-width:520px;margin:auto;">
                    <h2 style="color:#0f172a;font-size:22px;font-weight:800;">Email confirmé ✅</h2>
                    <p style="color:#64748b;line-height:1.7;">
                      Bonjour <strong>%s</strong>,<br><br>
                      Votre email a bien été vérifié. Votre compte entreprise est en cours d'examen par notre équipe.<br><br>
                      Vous recevrez un email dès que votre compte sera approuvé. ⏳
                    </p>
                  </div>
                </div>
                """.formatted(user.getNom() != null ? user.getNom() : "");

            emailService.sendHtmlEmail(user.getEmail(),
                    "📋 Votre dossier est en cours d'examen — RecruitPro", html);
        } catch (Exception e) {
            log.warn("⚠️ Email attente entreprise : {}", e.getMessage());
        }
    }

    private void sendResetPasswordEmail(Utilisateur user, String token) {
        try {
            String lien   = frontendUrl + "/reset-password?token=" + token;
            String prenom = user.getPrenom() != null ? user.getPrenom()
                    : user.getNom()    != null ? user.getNom() : "vous";

            String html = """
                <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#f0f4f8;padding:40px 0;">
                  <div style="background:#fff;border-radius:20px;padding:40px;max-width:520px;margin:auto;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
                    <div style="text-align:center;margin-bottom:28px;">
                      <div style="display:inline-block;background:#060b13;border-radius:12px;padding:10px 20px;">
                        <span style="color:#26c1c9;font-weight:800;font-size:18px;">R</span>
                        <span style="color:#fff;font-weight:800;font-size:16px;margin-left:8px;">RecruitPro</span>
                      </div>
                    </div>
                    <div style="text-align:center;margin-bottom:20px;font-size:48px;">🔐</div>
                    <h2 style="color:#0f172a;font-size:22px;font-weight:800;margin:0 0 12px;text-align:center;">
                      Réinitialisation du mot de passe
                    </h2>
                    <p style="color:#64748b;font-size:15px;line-height:1.7;margin:0 0 24px;">
                      Bonjour <strong style="color:#0f172a;">%s</strong>,<br><br>
                      Vous avez demandé à réinitialiser votre mot de passe.<br>
                      Cliquez sur le bouton ci-dessous. Ce lien expire dans <strong>1 heure</strong>.
                    </p>
                    <div style="text-align:center;margin:32px 0;">
                      <a href="%s" style="display:inline-block;background:#26c1c9;color:#fff;padding:16px 40px;border-radius:12px;text-decoration:none;font-weight:700;font-size:15px;">
                        🔑 Réinitialiser mon mot de passe
                      </a>
                    </div>
                    <div style="background:#fef3c7;border-radius:10px;padding:14px;border-left:3px solid #f59e0b;">
                      <p style="color:#92400e;font-size:13px;margin:0;">
                        ⚠️ Si vous n'avez pas demandé cette réinitialisation, ignorez cet email. Votre mot de passe reste inchangé.
                      </p>
                    </div>
                    <hr style="border:none;border-top:1px solid #f1f5f9;margin:24px 0;">
                    <p style="color:#cbd5e1;font-size:11px;text-align:center;">
                      © 2026 RecruitPro · Tous droits réservés
                    </p>
                  </div>
                </div>
                """.formatted(prenom, lien);

            emailService.sendHtmlEmail(user.getEmail(),
                    "🔐 Réinitialisation de votre mot de passe — RecruitPro", html);
        } catch (Exception e) {
            log.error("❌ Envoi email reset password : {}", e.getMessage());
        }
    }

    // ─────────────────────────────────────────────────────────────
    //  Utilitaires
    // ─────────────────────────────────────────────────────────────
    private String getString(Map<String, Object> body, String key) {
        Object v = body.get(key);
        return (v != null && !v.toString().isBlank()) ? v.toString().trim() : null;
    }

    private String getString(Map<String, Object> body, String key, String def) {
        String v = getString(body, key);
        return v != null ? v : def;
    }
}