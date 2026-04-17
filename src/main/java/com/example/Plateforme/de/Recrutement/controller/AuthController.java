package com.example.Plateforme.de.Recrutement.controller;

import com.example.Plateforme.de.Recrutement.Service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:3000")
public class AuthController {

    private final AuthService authService;

    // POST /api/auth/register
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, Object> body) {
        try {
            return ResponseEntity.ok(authService.register(body));
        } catch (RuntimeException e) {
            log.warn("⚠️ Register : {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // GET /api/auth/verify-email?token=xxx
    @GetMapping("/verify-email")
    public ResponseEntity<?> verifyEmail(@RequestParam String token) {
        try {
            return ResponseEntity.ok(authService.verifyEmail(token));
        } catch (RuntimeException e) {
            log.warn("⚠️ VerifyEmail : {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // POST /api/auth/login
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        try {
            return ResponseEntity.ok(authService.login(body));
        } catch (RuntimeException e) {
            log.warn("⚠️ Login : {}", e.getMessage());
            return ResponseEntity.status(401).body(Map.of("message", e.getMessage()));
        }
    }

    // POST /api/auth/forgot-password
    // Body : { "email": "user@example.com" }
    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> body) {
        try {
            String email = body.get("email");
            if (email == null || email.isBlank())
                return ResponseEntity.badRequest().body(Map.of("message", "Email requis."));
            return ResponseEntity.ok(authService.forgotPassword(email));
        } catch (RuntimeException e) {
            log.warn("⚠️ ForgotPassword : {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // POST /api/auth/reset-password
    // Body : { "token": "uuid...", "password": "nouveauMotDePasse" }
    //   ou  { "token": "uuid...", "newPassword": "nouveauMotDePasse" }
    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> body) {
        try {
            String token = body.get("token");
            // Accepte "password" (frontend) ET "newPassword" (fallback)
            String newPassword = body.get("password") != null
                    ? body.get("password")
                    : body.get("newPassword");
            if (token == null || token.isBlank())
                return ResponseEntity.badRequest().body(Map.of("message", "Token requis."));
            if (newPassword == null || newPassword.isBlank())
                return ResponseEntity.badRequest().body(Map.of("message", "Nouveau mot de passe requis."));
            return ResponseEntity.ok(authService.resetPassword(token, newPassword));
        } catch (RuntimeException e) {
            log.warn("⚠️ ResetPassword : {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

}