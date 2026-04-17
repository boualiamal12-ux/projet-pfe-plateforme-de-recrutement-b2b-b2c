package com.example.Plateforme.de.Recrutement.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * Table centrale de stockage des fichiers.
 * Utilisée par : CV, DocumentVisa
 *
 * typeFichier : "CV" | "DOCUMENT_VISA" | "PHOTO" | "AUTRE"
 */
@Entity
@Table(name = "file")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class File {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nom_fichier", nullable = false)
    private String nomFichier;          // nom original du fichier

    @Column(name = "nom_stockage", nullable = false)
    private String nomStockage;         // nom UUID sur le disque

    @Column(nullable = false)
    private String url;                 // chemin absolu sur le serveur

    @Column(name = "type_fichier", nullable = false, length = 30)
    private String typeFichier;         // "CV" | "DOCUMENT_VISA" | "PHOTO" | "AUTRE"

    @Column(name = "taille_fichier")
    private Long tailleFichier;         // taille en bytes

    @Column(name = "content_type", length = 100)
    private String contentType;         // "application/pdf" | "image/jpeg" ...

    /** Langue associée au fichier (optionnel). */
    @Column(length = 5)
    private String langue;

    /** Description ou note sur le fichier. */
    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "date_depot", updatable = false)
    private LocalDateTime dateDepot;

    @PrePersist
    protected void onCreate() {
        this.dateDepot = LocalDateTime.now();
    }
}