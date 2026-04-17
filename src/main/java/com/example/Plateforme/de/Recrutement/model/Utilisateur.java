package com.example.Plateforme.de.Recrutement.model;

import com.example.Plateforme.de.Recrutement.enums.Role;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "utilisateur")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Utilisateur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    // ✅ FIX — حقلا nom/prenom كانوا موجودين كـ setters فارغة فقط → أضفناهم كحقول حقيقية
    @Column(name = "nom")
    private String nom;

    @Column(name = "prenom")
    private String prenom;

    @Column(name = "is_validated")
    @JsonProperty("validated")
    private boolean validated = false;

    // ── Reset password ──
    @Column(name = "reset_token")
    private String resetToken;

    @Column(name = "token_expiry")
    private LocalDateTime tokenExpiry;

    // ── Email verification ──
    @Column(name = "email_verifie", columnDefinition = "boolean default false")
    private Boolean emailVerifie = false;

    @Column(name = "verification_token")
    private String verificationToken;

    @Column(name = "verification_token_expiry")
    private LocalDateTime verificationTokenExpiry;

    // ── Langue préférée (fr / en / ar / de / es / zh) ──
    @Column(name = "langue", length = 5, columnDefinition = "varchar(5) default 'fr'")
    private String langue = "fr";

    // ── Audit ──
    @Column(name = "date_creation", updatable = false)
    private LocalDate dateCreation;

    @PrePersist
    protected void onCreate() {
        if (this.dateCreation == null) this.dateCreation = LocalDate.now();
        if (this.langue == null)       this.langue = "fr";
        if (this.emailVerifie == null) this.emailVerifie = false;
    }

    // ✅ Lombok ne gère pas bien Boolean (boxed) → méthode manuelle
    public boolean isEmailVerifie() {
        return Boolean.TRUE.equals(this.emailVerifie);
    }
}