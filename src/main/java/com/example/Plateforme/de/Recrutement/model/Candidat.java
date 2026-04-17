package com.example.Plateforme.de.Recrutement.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "candidat")
public class Candidat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nom;
    private String prenom;
    private String telephone;
    private String ville;
    private String nationalite;
    private String linkedin;
    private String photoUrl; // ✅ JADID

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", referencedColumnName = "id")
    private Utilisateur user;
    @Column(columnDefinition = "TEXT")
    private String competences;
    @Column(name = "notif_nouvelle_offre", nullable = false)
    private boolean notifNouvelleOffre = true; // true بالافتراضي = يستلم الإشعارات
}