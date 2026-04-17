package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.Documentvisa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface DocumentVisaRepository extends JpaRepository<Documentvisa, Long> {

    // ✅ Utilisation du souligné _Id pour traverser la relation demandeVisa
    List<Documentvisa> findByDemandeVisa_Id(Long demandeVisaId);

    @Transactional
    @Modifying
    void deleteByDemandeVisa_Id(Long id);
}