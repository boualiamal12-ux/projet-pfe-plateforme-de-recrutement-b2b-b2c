package com.example.Plateforme.de.Recrutement.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "cours")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ─────────────────────────────────────────────
    //  RELATION : Course → Utilisateur (N:1)
    //  L'admin qui a publié le cours
    // ─────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "publie_par", referencedColumnName = "id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "password",
            "resetToken", "verificationToken"})
    private Utilisateur publiePar;

    /** Getter de commodité — id de l'admin. */
    public Long getPublieParId() {
        return publiePar != null ? publiePar.getId() : null;
    }

    public void setPublieParId(Long adminId) {
        if (adminId != null) {
            Utilisateur u = new Utilisateur();
            u.setId(adminId);
            this.publiePar = u;
        } else {
            this.publiePar = null;
        }
    }

    // ─────────────────────────────────────────────
    //  RELATION : Course ↔ Candidat (N:M)
    //  Table de jointure : cours_candidat
    //  Un candidat peut suivre plusieurs cours
    //  Un cours peut être suivi par plusieurs candidats
    // ─────────────────────────────────────────────
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "cours_candidat",
            joinColumns        = @JoinColumn(name = "cours_id"),
            inverseJoinColumns = @JoinColumn(name = "candidat_id")
    )
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "user",
            "cours", "candidatures"})
    private Set<Candidat> candidats = new HashSet<>();

    /** Inscrire un candidat au cours. */
    public void inscrire(Candidat candidat) {
        this.candidats.add(candidat);
    }

    /** Désinscrire un candidat du cours. */
    public void desinscrire(Candidat candidat) {
        this.candidats.remove(candidat);
    }

    /** Nombre d'inscrits. */
    public int getNombreInscrits() {
        return this.candidats.size();
    }

    // ─────────────────────────────────────────────
    //  Autres champs
    // ─────────────────────────────────────────────
    @Column(nullable = false)
    private String titre;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private String categorie; // "Développement", "Marketing", "Design"

    @Column(name = "url_video")
    private String urlVideo;

    @Column(name = "url_ressource")
    private String urlRessource;

    @Column(nullable = false)
    private String niveau; // "Débutant", "Intermédiaire", "Avancé"

    @Column(name = "duree_minutes")
    private Integer dureeMinutes;

    @Column(name = "image_url")
    private String imageUrl;

    @Column(nullable = false)
    private boolean publie = true;

    @Column(nullable = false)
    private String skillsCibles; // ex: "React, Spring Boot"

    @Column(name = "instructeur_nom")
    private String instructeurNom; // nom de l'instructeur (affiché dans le catalogue)

    @Column(name = "date_creation", updatable = false)
    private LocalDate dateCreation;

    @PrePersist
    protected void onCreate() {
        this.dateCreation = LocalDate.now();
    }
}