package com.example.Plateforme.de.Recrutement.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "visa")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class Visa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ─────────────────────────────────────────────
    //  RELATION : Visa → DemandeVisa (1:1)
    //  Une demande approuvée génère exactement un visa
    // ─────────────────────────────────────────────
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "demande_visa_id", nullable = false, unique = true)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "candidat", "candidature", "documents"})
    private Demandevisa demandeVisa;

    /** Getter de commodité — utilisé dans VisaRepository existant. */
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
    //  Autres champs
    // ─────────────────────────────────────────────
    @Column(nullable = false)
    private String type;

    @Column(nullable = false)
    private String pays;

    @Column(nullable = false)
    private String statut = "VALIDE";
    // VALIDE | EXPIRE | ANNULE

    @Column(name = "date_obtention")
    private LocalDate dateObtention;

    @Column(name = "date_expiration")
    private LocalDate dateExpiration;

    @Column(name = "numero_visa")
    private String numeroVisa;

    @Column(name = "date_creation", updatable = false)
    private LocalDate dateCreation;

    @PrePersist
    protected void onCreate() {
        this.dateCreation = LocalDate.now();
        if (this.dateObtention == null) this.dateObtention = LocalDate.now();
        if (this.dateExpiration == null) this.dateExpiration = this.dateObtention.plusYears(1);
        if (this.numeroVisa == null) this.numeroVisa = "VIS-" + System.currentTimeMillis();
    }
}