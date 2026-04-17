package com.example.Plateforme.de.Recrutement.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "paiement")
public class Paiement {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "entreprise_id")
    private Entreprise entreprise;

    private Long userId;          // optionnel : utilisateur qui a effectué le paiement
    private String planId;
    private Integer offresAjoutees;
    private LocalDateTime datePaiement;
    private String statut;
    private String referenceGateway;

    public void setEntrepriseId(Long id) {
        if (id != null) {
            Entreprise e = new Entreprise();
            e.setId(id);
            this.entreprise = e;
        } else {
            this.entreprise = null;
        }
    }

    public Long getEntrepriseId() {
        return entreprise != null ? entreprise.getId() : null;
    }
}