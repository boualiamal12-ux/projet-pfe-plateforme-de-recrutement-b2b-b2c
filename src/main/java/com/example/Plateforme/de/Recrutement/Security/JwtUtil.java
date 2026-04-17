package com.example.Plateforme.de.Recrutement.Security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;
import java.util.Date;

/**
 * JwtUtil — génération et validation de tokens sécurisés.
 */
@Component
public class JwtUtil {

    @Value("${jwt.expiration:86400000}") // 24h par défaut
    private long expirationTime;

    @Value("${jwt.secret:RecruitPro_Secret_Key_2024_Change_Me_In_Prod}")
    private String secret;

    private static final String ALGO = "HmacSHA256";
    private static final String SEP  = "||";
    private static final String DOT  = ".";

    // ─────────────────────────────────────────────
    //  Générer un token signé
    // ─────────────────────────────────────────────
    public String generateToken(String email, String role) {
        long expiry = new Date().getTime() + expirationTime;
        String payload  = encode(email + SEP + role + SEP + expiry);
        String signature = hmac(payload);
        return payload + DOT + signature;
    }

    // ─────────────────────────────────────────────
    //  Valider : signature + expiration (avec marge)
    // ─────────────────────────────────────────────
    public boolean validateToken(String token) {
        try {
            if (token == null || token.isEmpty()) return false;
            String[] parts = token.split("\\.");
            if (parts.length != 2) return false;

            // 1. Vérifier la signature HMAC
            String expectedSig = hmac(parts[0]);
            if (!safeEquals(parts[1], expectedSig)) return false;

            // 2. Vérifier l'expiration (avec marge de 30 secondes)
            String[] data = decodePayload(parts[0]);
            long expiry = Long.parseLong(data[2]);
            // ✅ Ajouter une marge de 30 secondes pour éviter les problèmes de synchronisation
            return new Date().getTime() + 30000 < expiry;

        } catch (Exception e) {
            return false;
        }
    }

    // ✅ NOUVEAU: Vérifier si le token est sur le point d'expirer
    public boolean isTokenExpiringSoon(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 2) return true;
            String[] data = decodePayload(parts[0]);
            long expiry = Long.parseLong(data[2]);
            // Si expire dans moins de 5 minutes (300000 ms)
            return new Date().getTime() + 300000 > expiry;
        } catch (Exception e) {
            return true;
        }
    }

    public String getEmailFromToken(String token) {
        return extractPart(token, 0);
    }

    public String getRoleFromToken(String token) {
        return extractPart(token, 1);
    }

    public String extractUsername(String token) {
        return getEmailFromToken(token);
    }

    // ─────────────────────────────────────────────
    //  Helpers privés
    // ─────────────────────────────────────────────
    private String extractPart(String token, int index) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length < 1) return null;
            String[] data = decodePayload(parts[0]);
            return data != null ? data[index] : null;
        } catch (Exception e) {
            return null;
        }
    }

    private String[] decodePayload(String encodedPayload) {
        String decoded = new String(Base64.getDecoder().decode(encodedPayload));
        String[] parts = decoded.split("\\|\\|");
        return parts.length >= 3 ? parts : null;
    }

    private String encode(String raw) {
        return Base64.getEncoder().encodeToString(raw.getBytes());
    }

    private String hmac(String data) {
        try {
            Mac mac = Mac.getInstance(ALGO);
            mac.init(new SecretKeySpec(secret.getBytes(), ALGO));
            return Base64.getEncoder().encodeToString(mac.doFinal(data.getBytes()));
        } catch (Exception e) {
            throw new RuntimeException("HMAC failed", e);
        }
    }

    // Comparaison en temps constant (évite timing attacks)
    private boolean safeEquals(String a, String b) {
        if (a == null || b == null || a.length() != b.length()) return false;
        int result = 0;
        for (int i = 0; i < a.length(); i++) {
            result |= a.charAt(i) ^ b.charAt(i);
        }
        return result == 0;
    }
}