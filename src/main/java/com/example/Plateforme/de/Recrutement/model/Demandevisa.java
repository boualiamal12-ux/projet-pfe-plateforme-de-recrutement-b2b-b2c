package com.example.Plateforme.de.Recrutement.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "demande_visa")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class Demandevisa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ─────────────────────────────────────────────
    //  RELATION : DemandeVisa → Candidature (N:1)
    //  Une candidature peut générer une demande visa
    // ─────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "candidature_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "offre", "candidat", "cv"})
    private Candidature candidature;

    /** Getter de commodité. */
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
    //  RELATION : DemandeVisa → Candidat (N:1)
    //  Accès direct au candidat sans passer par candidature
    // ─────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "candidat_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "user", "candidatures"})
    private Candidat candidat;

    /** Getter de commodité. */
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
    //  Autres champs
    // ─────────────────────────────────────────────
    @Column(nullable = false)
    private String pays;

    @Column(name = "type_visa", nullable = false)
    private String typeVisa;

    @Column(nullable = false)
    private String statut = "EN_COURS";
    // EN_COURS | DOCUMENTS_REQUIS | SOUMIS | APPROUVE | REFUSE

    @Column(name = "date_debut")
    private LocalDate dateDebut;

    @Column(name = "date_creation", updatable = false)
    private LocalDate dateCreation;

    @Column(name = "date_modification")
    private LocalDate dateModification;

    // Infos dénormalisées pour affichage rapide
    @Column(name = "candidat_nom")
    private String candidatNom;

    @Column(name = "candidat_poste")
    private String candidatPoste;

    // ─────────────────────────────────────────────
    //  Documents requis par l'entreprise
    //  Stockés dans une table de jointure séparée
    // ─────────────────────────────────────────────
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(
            name = "demande_visa_documents_requis",
            joinColumns = @JoinColumn(name = "demande_visa_id")
    )
    @Column(name = "document")
    private List<String> documentsRequis = new ArrayList<>();

    // Note de l'entreprise / admin visible par le candidat
    @Column(name = "note_entreprise", columnDefinition = "TEXT")
    private String noteEntreprise;

    @PrePersist
    protected void onCreate() {
        this.dateCreation = LocalDate.now();
        this.dateModification = LocalDate.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.dateModification = LocalDate.now();
    }
}