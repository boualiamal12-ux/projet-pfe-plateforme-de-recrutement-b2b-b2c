package com.example.Plateforme.de.Recrutement.config;

import com.example.Plateforme.de.Recrutement.Security.JwtUtil;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Filtre JWT — extrait le token depuis le header Authorization,
 * valide la signature, injecte l'authentification dans le SecurityContext.
 *
 * Ton JwtUtil existant gère la génération/validation du token.
 * Ce filtre l'utilise pour sécuriser chaque requête.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil; // ton utilitaire JWT existant

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        // Pas de token → continuer (les routes publiques passent quand même)
        if (authHeader == null || authHeader.isBlank()) {
            filterChain.doFilter(request, response);
            return;
        }

        // Supporter "Bearer xxx" ET le format custom de ton JwtUtil
        String token = authHeader.startsWith("Bearer ")
                ? authHeader.substring(7)
                : authHeader;

        try {
            if (jwtUtil.validateToken(token)) {
                String email = jwtUtil.getEmailFromToken(token);
                String role  = jwtUtil.getRoleFromToken(token);   // ex: "CANDIDAT"

                // Spring Security attend "ROLE_CANDIDAT"
                String springRole = role.startsWith("ROLE_") ? role : "ROLE_" + role;

                UsernamePasswordAuthenticationToken auth =
                        new UsernamePasswordAuthenticationToken(
                                email,
                                null,
                                List.of(new SimpleGrantedAuthority(springRole))
                        );

                SecurityContextHolder.getContext().setAuthentication(auth);
                log.debug("✅ JWT valide — email={} role={}", email, springRole);
            }
        } catch (Exception e) {
            log.warn("⚠️ JWT invalide: {}", e.getMessage());
            // Ne pas bloquer ici — SecurityConfig gère les accès non autorisés
        }

        filterChain.doFilter(request, response);
    }
}
