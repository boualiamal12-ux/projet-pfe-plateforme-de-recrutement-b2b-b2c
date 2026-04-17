package com.example.Plateforme.de.Recrutement.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "blog")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class Blog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String titre;

    @Column(columnDefinition = "TEXT")
    private String contenu;

    @Column(columnDefinition = "TEXT")
    private String resume;

    @Column(name = "image_url")
    private String imageUrl;

    private String categorie;

    @Column(nullable = false)
    private boolean publie = false;

    // ── RELATION : Blog → Utilisateur (auteur admin) ──
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "auteur_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler",
            "password", "resetToken", "verificationToken"})
    private Utilisateur auteur;

    /** Getter de commodité — évite les lazy exceptions dans le controller */
    public Long getAuteurId() {
        return auteur != null ? auteur.getId() : null;
    }

    @Column(name = "date_creation", updatable = false)
    private LocalDateTime dateCreation;

    @Column(name = "date_modification")
    private LocalDateTime dateModification;

    @PrePersist
    protected void onCreate() {
        this.dateCreation = LocalDateTime.now();
        this.dateModification = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.dateModification = LocalDateTime.now();
    }
}