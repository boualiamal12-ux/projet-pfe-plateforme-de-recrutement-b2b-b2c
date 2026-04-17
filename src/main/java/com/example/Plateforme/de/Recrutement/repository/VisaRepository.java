package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.Visa;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface VisaRepository extends JpaRepository<Visa, Long> {

    // ✅ Correction des noms de méthodes
    Optional<Visa> findByDemandeVisa_Id(Long demandeVisaId);

    boolean existsByDemandeVisa_Id(Long demandeVisaId);

    List<Visa> findByStatut(String statut);
}