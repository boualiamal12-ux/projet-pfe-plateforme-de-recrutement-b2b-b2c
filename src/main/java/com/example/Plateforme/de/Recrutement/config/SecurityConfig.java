package com.example.Plateforme.de.Recrutement.config;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }

    // ─────────────────────────────────────────────────────────────
    //  FIX BUG 3 — Empêcher le double enregistrement du filtre.
    //  @Component enregistre JwtAuthFilter automatiquement comme
    //  servlet filter ET addFilterBefore l'ajoute dans la chaîne
    //  de sécurité → filtre exécuté 2 fois.
    //  Ce bean désactive l'auto-enregistrement servlet.
    // ─────────────────────────────────────────────────────────────
    @Bean
    public FilterRegistrationBean<JwtAuthFilter> jwtFilterRegistration() {
        FilterRegistrationBean<JwtAuthFilter> reg = new FilterRegistrationBean<>(jwtAuthFilter);
        reg.setEnabled(false);
        return reg;
    }

    // ─────────────────────────────────────────────────────────────
    //  FIX BUG 1 — CORS : bean CorsConfigurationSource explicite.
    //  Avec cors(Customizer.withDefaults()), Spring Security cherche
    //  un bean CorsConfigurationSource. Sans lui, il ignore WebConfig
    //  et bloque toutes les requêtes cross-origin → 403 sur tout.
    // ─────────────────────────────────────────────────────────────
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:3000"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("Authorization"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .httpBasic(basic -> basic.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)

                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType("application/json");
                            response.getWriter().write("{\"error\": \"Token manquant ou expiré\"}");
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setContentType("application/json");
                            response.getWriter().write("{\"error\": \"Accès refusé\"}");
                        })
                )

                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/api/auth/**").permitAll()

                        // Endpoint public sans token (AppContext.jsx recupere le nom plateforme)
                        .requestMatchers(HttpMethod.GET, "/api/public/**").permitAll()

                        // Blog
                        .requestMatchers(HttpMethod.GET, "/api/blog/public").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/blog/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/blog/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/blog/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/blog/**").hasRole("ADMIN")

                        // Offres
                        .requestMatchers("/api/offres/ouvertes").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/offres/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/offres/**").hasAnyRole("ENTREPRISE", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/offres/**").hasAnyRole("ENTREPRISE", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/offres/**").hasAnyRole("ENTREPRISE", "ADMIN")

                        // Candidatures
                        .requestMatchers(HttpMethod.POST, "/api/candidatures").hasAnyRole("CANDIDAT", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/candidatures/candidat/**").hasAnyRole("CANDIDAT", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/candidatures/*/cv").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/candidatures/entreprise/**").hasAnyRole("ENTREPRISE", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/candidatures/*/statut").hasAnyRole("ENTREPRISE", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/candidatures/*/visa").hasAnyRole("ENTREPRISE", "ADMIN")
                        .requestMatchers("/api/candidatures/**").authenticated()

                        // Candidats
                        .requestMatchers(HttpMethod.GET, "/api/candidats/**").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/api/candidats/**").hasAnyRole("CANDIDAT", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/candidats/**").hasAnyRole("CANDIDAT", "ADMIN")

                        // Entreprises
                        .requestMatchers(HttpMethod.GET, "/api/entreprises/*/logo/view").permitAll()
                        .requestMatchers("/api/entreprises/**").authenticated()

                        // ✅ AJOUT : Visa Entreprise (route manquante)
                        .requestMatchers("/api/visa-entreprise/**").authenticated()

                        // ✅ AJOUT : Upload documents (candidat upload ses documents visa)
                        .requestMatchers(HttpMethod.GET, "/api/upload/document/view/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/upload/**").authenticated()

                        // ✅ AJOUT : Notifications
                        .requestMatchers("/api/notifications/**").authenticated()

                        // ✅ AJOUT : Scores IA + Matching IA
                        .requestMatchers("/api/scores/**").authenticated()
                        .requestMatchers("/api/matching-ia/**").authenticated()

                        // ✅ AJOUT : Entretien
                        .requestMatchers("/api/entretien/**").authenticated()

                        // Visa, Cours, Matching, AI, Admin
                        .requestMatchers("/api/visa/**").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/cours/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/cours/**").hasAnyRole("ADMIN", "CANDIDAT")
                        .requestMatchers(HttpMethod.DELETE, "/api/cours/**").hasAnyRole("ADMIN", "CANDIDAT")
                        .requestMatchers(HttpMethod.PUT, "/api/cours/**").hasRole("ADMIN")
                        .requestMatchers("/api/matching/**").authenticated()
                        .requestMatchers("/api/ai/**").authenticated()
                        .requestMatchers("/api/utilisateurs/**").authenticated()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        .anyRequest().authenticated()
                );

        return http.build();
    }
}