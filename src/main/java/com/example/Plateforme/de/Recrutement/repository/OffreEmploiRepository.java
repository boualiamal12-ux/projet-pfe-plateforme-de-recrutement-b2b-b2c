package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.OffreEmploi;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface OffreEmploiRepository extends JpaRepository<OffreEmploi, Long> {

    // ✅ بدل countByEntrepriseId — نكتب JPQL مباشرة
    @Query("SELECT o FROM OffreEmploi o WHERE o.entreprise.id = :entrepriseId")
    List<OffreEmploi> findByEntrepriseId(@Param("entrepriseId") Long entrepriseId);

    // ✅ count بنفس الطريقة
    @Query("SELECT COUNT(o) FROM OffreEmploi o WHERE o.entreprise.id = :entrepriseId")
    long countByEntrepriseId(@Param("entrepriseId") Long entrepriseId);

    List<OffreEmploi> findByStatutOrderByDateCreationDesc(String statut);

    List<OffreEmploi> findByStatut(String statut);
}