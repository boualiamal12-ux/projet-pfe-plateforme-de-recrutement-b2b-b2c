package com.example.Plateforme.de.Recrutement.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "document_visa")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class Documentvisa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ─────────────────────────────────────────────
    //  RELATION : DocumentVisa → DemandeVisa (N:1)
    // ─────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "demande_visa_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "documents", "candidat", "candidature"})
    private Demandevisa demandeVisa;

    public Long getDemandeVisaId() {
        return demandeVisa != null ? demandeVisa.getId() : null;
    }

    public void setDemandeVisaId(Long demandeVisaId) {
        if (demandeVisaId != null) {
            Demandevisa d = new Demandevisa();
            d.setId(demandeVisaId);
            this.demandeVisa = d;
        } else {
            this.demandeVisa = null;
        }
    }

    // ─────────────────────────────────────────────
    //  RELATION : DocumentVisa → File (1:1)
    //  Le document pointe vers le fichier uploadé
    // ─────────────────────────────────────────────
    @OneToOne(fetch = FetchType.EAGER, cascade = CascadeType.ALL)
    @JoinColumn(name = "file_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private File file;

    /** Getter de commodité — compatibilité code existant. */
    public String getFichierUrl() {
        return file != null ? file.getUrl() : null;
    }

    public void setFichierUrl(String url) {
        if (url == null) { this.file = null; return; }
        if (this.file == null) this.file = new File();
        this.file.setUrl(url);
        this.file.setTypeFichier("DOCUMENT_VISA");
    }

    // ─────────────────────────────────────────────
    //  Autres champs
    // ─────────────────────────────────────────────
    @Column(name = "nom_document", nullable = false)
    private String nomDocument;

    @Column(nullable = false)
    private String type = "REQUIS";

    @Column(nullable = false)
    private String statut = "MANQUANT";
    // MANQUANT | SOUMIS | VALIDE | REJETE
}