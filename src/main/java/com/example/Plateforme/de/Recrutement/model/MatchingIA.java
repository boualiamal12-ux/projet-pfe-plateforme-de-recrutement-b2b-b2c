package com.example.Plateforme.de.Recrutement.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * MatchingIA — résultat d'analyse IA entre un candidat et une offre.
 *
 * Utilisé dans 2 sens :
 *   OFFRE_VERS_CANDIDAT  → entreprise cherche des candidats pour son offre
 *   CANDIDAT_VERS_OFFRE  → candidat reçoit des offres recommandées
 */
@Entity
@Table(name = "matching_ia",
        uniqueConstraints = @UniqueConstraint(
                columnNames = {"candidat_id", "offre_id", "type_recommandation"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatchingIA {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ── Relation vers Candidat ──
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "candidat_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "user", "candidatures"})
    private Candidat candidat;

    // ── Relation vers OffreEmploi ──
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "offre_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "entreprise", "candidatures"})
    private OffreEmploi offre;

    // ── Score IA 0-100 ──
    @Builder.Default
    @Column(name = "score_matching", nullable = false)
    private Double scoreMatching = 0.0;

    // ── Sens du matching ──
    @Column(name = "type_recommandation", nullable = false, length = 30)
    private String typeRecommandation; // "OFFRE_VERS_CANDIDAT" | "CANDIDAT_VERS_OFFRE"

    // ── Résultats IA ──
    @Column(columnDefinition = "TEXT")
    private String explication;

    @Column(name = "competences_matchees", columnDefinition = "TEXT")
    private String competencesMatchees;

    @Column(name = "competences_manquantes", columnDefinition = "TEXT")
    private String competencesManquantes;

    @Column(name = "points_forts", columnDefinition = "TEXT")
    private String pointsForts;

    @Column(name = "conseil_ia", columnDefinition = "TEXT")
    private String conseilIa;

    @Column(name = "resume_matching", columnDefinition = "TEXT")
    private String resumeMatching;

    // ── Modèle IA utilisé ──
    @Column(name = "modele_ia", length = 100)
    private String modeleIa;

    // ── Flags ──
    @Builder.Default
    @Column(name = "deja_postule", nullable = false)
    private boolean dejaPostule = false;

    @Builder.Default
    @Column(nullable = false)
    private boolean vue = false;

    @Builder.Default
    @Column(nullable = false)
    private boolean ignoree = false;

    // ── Dates ──
    @Builder.Default
    @Column(name = "date_calcul", updatable = false)
    private LocalDateTime dateCalcul = LocalDateTime.now();

    @Column(name = "date_expiration")
    private LocalDateTime dateExpiration;

    // Kept for backward compatibility with ScoreCandidatureService
    @Column(name = "candidature_id")
    private Long candidatureId;

    // offreId cache — used by ScoreCandidatureService builder
    @Column(name = "offre_id_snapshot")
    private Long offreId;

    @PrePersist
    protected void onCreate() {
        if (this.dateCalcul == null)   this.dateCalcul   = LocalDateTime.now();
        if (this.dateExpiration == null) this.dateExpiration = LocalDateTime.now().plusDays(7);
    }
}