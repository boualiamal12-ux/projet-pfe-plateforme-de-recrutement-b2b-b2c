package com.example.Plateforme.de.Recrutement.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "cv")
public class CV {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ─────────────────────────────────────────────
    //  RELATION : CV → Candidat (N:1)
    // ─────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "candidat_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "user", "candidatures"})
    private Candidat candidat;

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
    //  RELATION : CV → File (1:1)
    //  Le CV pointe vers le fichier physique
    // ─────────────────────────────────────────────
    @OneToOne(fetch = FetchType.EAGER, cascade = CascadeType.ALL)
    @JoinColumn(name = "file_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private File file;

    /** Getters de commodité — compatibilité avec le code existant. */
    public String getUrl() {
        return file != null ? file.getUrl() : null;
    }

    public String getNom() {
        return file != null ? file.getNomFichier() : null;
    }

    public void setUrl(String url) {
        if (this.file == null) this.file = new File();
        this.file.setUrl(url);
    }

    public void setNom(String nom) {
        if (this.file == null) this.file = new File();
        this.file.setNomFichier(nom);
    }
}