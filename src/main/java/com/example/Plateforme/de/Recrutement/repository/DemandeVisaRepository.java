package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.Demandevisa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DemandeVisaRepository extends JpaRepository<Demandevisa, Long> {

    List<Demandevisa> findByCandidat_Id(Long candidatId);

    long countByStatut(String statut);

    List<Demandevisa> findAllByOrderByDateCreationDesc();
    // زيد هاذا السطر — مستعمل في DemandeVisaController الجديد
    List<Demandevisa> findByCandidature_Id(Long candidatureId);
}