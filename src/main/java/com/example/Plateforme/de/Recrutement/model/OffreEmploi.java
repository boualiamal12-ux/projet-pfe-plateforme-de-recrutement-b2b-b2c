package com.example.Plateforme.de.Recrutement.model;

import com.example.Plateforme.de.Recrutement.enums.TypeContrat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import jakarta.persistence.EntityNotFoundException;

import java.time.LocalDate;

@Entity
@Table(name = "offre_emploi")
@Getter
@Setter
@NoArgsConstructor
public class OffreEmploi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ─────────────────────────────────────────────
    //  RELATION : OffreEmploi → Entreprise (N:1)
    //  Une entreprise publie plusieurs offres
    // ─────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "entreprise_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "offres", "user"})
    private Entreprise entreprise;

    /** Getter de commodité — utilisé partout dans les services existants. */
    public Long getEntrepriseId() {
        try {
            return entreprise != null ? entreprise.getId() : null;
        } catch (EntityNotFoundException e) {
            // Si l'entreprise a été supprimée, retourner null
            return null;
        }
    }

    public void setEntrepriseId(Long entrepriseId) {
        if (entrepriseId != null) {
            Entreprise e = new Entreprise();
            e.setId(entrepriseId);
            this.entreprise = e;
        } else {
            this.entreprise = null;
        }
    }

    // ─────────────────────────────────────────────
    //  Autres champs
    // ─────────────────────────────────────────────
    @Column(nullable = false)
    private String titre;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private String localisation;

    @Enumerated(EnumType.STRING)
    @Column(name = "type_contrat")
    private TypeContrat typeContrat;

    @Column(nullable = false)
    private String statut = "ouverte";

    @Column(name = "salaire_min")
    private Double salaireMin;

    @Column(name = "salaire_max")
    private Double salaireMax;

    @Column(name = "date_expiration")
    private LocalDate dateExpiration;

    @Column(name = "nombre_postes")
    private Integer nombrePostes = 1;

    @Column(name = "date_creation", updatable = false)
    private LocalDate dateCreation;

    @Column(name = "date_modification")
    private LocalDate dateModification;

    @Column(name = "nom_entreprise")
    private String nomEntreprise;

    @Column(name = "adresse_geocodee")
    private String adresseGeocodee;

    @Column(name = "competences_requises", columnDefinition = "TEXT")
    private String competencesRequises;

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