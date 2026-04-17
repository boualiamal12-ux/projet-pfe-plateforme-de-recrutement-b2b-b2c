package com.example.Plateforme.de.Recrutement.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * ScoreCandidature — stocke le score IA d'une candidature.
 *
 * FIX COMPLET :
 * 1. Relation @ManyToOne vers Candidature (au lieu de Long candidatureId)
 *    → permet s.candidature.id, s.candidature.offre.id, s.candidature.candidat.id dans les JPQL
 * 2. Champ "score" ajouté (alias de scoreGlobal) → utilisé dans ORDER BY s.score
 * 3. Champ "estActif" ajouté → utilisé dans findByCandidature_IdAndEstActifTrue
 * 4. @Builder.Default sur tous les champs avec valeur initiale
 */
@Entity
@Table(name = "score_candidature")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScoreCandidature {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ─────────────────────────────────────────────
    //  RELATION : ScoreCandidature → Candidature (N:1)
    //  Nécessaire pour les JPQL du repository :
    //  s.candidature.id / s.candidature.offre.id / s.candidature.candidat.id
    // ─────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "candidature_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "offre", "candidat", "cv"})
    private Candidature candidature;

    /** Getter de commodité — compatible avec ScoreCandidatureService existant. */
    public Long getCandidatureId() {
        return candidature != null ? candidature.getId() : null;
    }

    public void setCandidatureId(Long candidatureId) {
        if (candidatureId != null) {
            Candidature c = new Candidature();
            c.setId(candidatureId);
            this.candidature = c;
        } else {
            this.candidature = null;
        }
    }

    // ─────────────────────────────────────────────
    //  score  → champ principal (ORDER BY s.score, AVG(s.score) dans le repo)
    //  scoreGlobal → alias gardé pour ScoreCandidatureService
    //  setScore() synchronise les deux automatiquement
    // ─────────────────────────────────────────────
    @Builder.Default
    @Column(name = "score", nullable = false)
    private Double score = 0.0;

    @Builder.Default
    @Column(name = "score_global")
    private Double scoreGlobal = 0.0;

    @Builder.Default
    @Column(name = "score_competences")
    private Double scoreCompetences = 0.0;

    @Builder.Default
    @Column(name = "score_experience")
    private Double scoreExperience = 0.0;

    @Builder.Default
    @Column(name = "score_formation")
    private Double scoreFormation = 0.0;

    // ─────────────────────────────────────────────
    //  estActif — un seul score actif par candidature
    //  Le repository appelle desactiverTousLesScores() avant chaque recalcul
    // ─────────────────────────────────────────────
    @Builder.Default
    @Column(name = "est_actif", nullable = false)
    private boolean estActif = true;

    @Builder.Default
    @Column(name = "statut", length = 30)
    private String statut = "EN_ATTENTE";
    // EN_ATTENTE | CALCULE | ERREUR

    @Column(name = "competences_matchees", columnDefinition = "TEXT")
    private String competencesMatchees;

    @Column(name = "competences_manquantes", columnDefinition = "TEXT")
    private String competencesManquantes;

    @Column(name = "feedback_ia", columnDefinition = "TEXT")
    private String feedbackIa;

    @Builder.Default
    @Column(name = "date_calcul")
    private LocalDateTime dateCalcul = LocalDateTime.now();

    // ─────────────────────────────────────────────
    //  Setters manuels — synchronisent score ↔ scoreGlobal
    // ─────────────────────────────────────────────
    public void setScore(Double score) {
        this.score = score;
        this.scoreGlobal = score;
    }

    public void setScoreGlobal(Double scoreGlobal) {
        this.scoreGlobal = scoreGlobal;
        this.score = scoreGlobal;
    }
}