package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.Parametre;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ParametreRepository extends JpaRepository<Parametre, Long> {

    /** Trouver par clé exacte. */
    Optional<Parametre> findByCle(String cle);

    /** Trouver par langue (ou globaux si langue = null). */
    List<Parametre> findByLangue(String langue);

    /** Vérifier si une clé existe déjà. */
    boolean existsByCle(String cle);
}