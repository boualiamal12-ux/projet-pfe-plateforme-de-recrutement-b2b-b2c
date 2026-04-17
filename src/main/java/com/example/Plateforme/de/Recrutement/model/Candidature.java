package com.example.Plateforme.de.Recrutement.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "candidature")
public class Candidature {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ─────────────────────────────────────────────
    //  RELATION : Candidature → OffreEmploi (N:1)
    // ─────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "offre_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "candidatures", "entreprise"})
    private OffreEmploi offre;

    /**
     * Getter de commodité — évite de modifier tous les services existants.
     * Retourne l'id de l'offre associée.
     */
    public Long getOffreId() {
        return offre != null ? offre.getId() : null;
    }

    public void setOffreId(Long offreId) {
        if (offreId != null) {
            OffreEmploi o = new OffreEmploi();
            o.setId(offreId);
            this.offre = o;
        } else {
            this.offre = null;
        }
    }

    // ─────────────────────────────────────────────
    //  RELATION : Candidature → Candidat (N:1)
    // ─────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "candidat_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "candidatures", "user"})
    private Candidat candidat;

    /**
     * Getter de commodité — utilisé dans les services et repositories existants.
     */
    public Long getCandidatId() {
        return candidat != null ? candidat.getId() : null;
    }

    public void setCandidatId(Long candidatId) {
        if (candidatId != null) {
            Candidat c = new Candidat();
            c.setId(candidatId);
            this.candidat = c;
        } else {
            this.candidat = null;
        }
    }

    // ─────────────────────────────────────────────
    //  RELATION : Candidature → CV (N:1)
    // ─────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cv_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private CV cv;

    /** Getter de commodité. */
    public Long getCvId() {
        return cv != null ? cv.getId() : null;
    }

    public void setCvId(Long cvId) {
        if (cvId != null) {
            CV c = new CV();
            c.setId(cvId);
            this.cv = c;
        } else {
            this.cv = null;
        }
    }

    // ─────────────────────────────────────────────
    //  Autres champs
    // ─────────────────────────────────────────────
    @Column(name = "lettre_motivation", columnDefinition = "TEXT")
    private String lettreMotivation;

    @Column(nullable = false)
    private String statut = "EN_ATTENTE";

    @Column(name = "date_envoi")
    private LocalDate dateEnvoi;

    @Column(name = "date_modification")
    private LocalDate dateModification;

    private Double score;

    @Column(columnDefinition = "TEXT")
    private String aiFeedback;

    @PrePersist
    protected void onCreate() {
        this.dateEnvoi = LocalDate.now();
        this.dateModification = LocalDate.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.dateModification = LocalDate.now();
    }

}