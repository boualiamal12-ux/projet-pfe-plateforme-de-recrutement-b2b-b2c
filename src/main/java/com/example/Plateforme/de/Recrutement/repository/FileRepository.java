package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.File;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FileRepository extends JpaRepository<File, Long> {

    /** Tous les fichiers d'un certain type. */
    List<File> findByTypeFichier(String typeFichier);

    /** Tous les fichiers d'une langue donnée. */
    List<File> findByLangue(String langue);
}