package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.Candidature;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CandidatureRepository extends JpaRepository<Candidature, Long> {

    // ── Candidatures d'un candidat ──
    @Query("SELECT c FROM Candidature c WHERE c.candidat.id = :candidatId")
    List<Candidature> findByCandidatId(@Param("candidatId") Long candidatId);

    // ── Candidatures pour une offre (pour l'entreprise) ──
    @Query("SELECT c FROM Candidature c WHERE c.offre.id = :offreId")
    List<Candidature> findByOffreId(@Param("offreId") Long offreId);

    // ── Récupérer une candidature d'une offre (pour notification) ──
    @Query("SELECT c FROM Candidature c WHERE c.offre.id = :offreId ORDER BY c.id DESC")
    Optional<Candidature> findFirstByOffreId(@Param("offreId") Long offreId);

    // ── Vérifier si un candidat a déjà postulé à une offre ──
    @Query("SELECT COUNT(c) > 0 FROM Candidature c WHERE c.candidat.id = :candidatId AND c.offre.id = :offreId")
    boolean existsByCandidatIdAndOffreId(@Param("candidatId") Long candidatId, @Param("offreId") Long offreId);

    // ✅ التصحيح هنا: استعمل offre.id بدل offreId
    @Query("SELECT COUNT(c) > 0 FROM Candidature c WHERE c.offre.id = :offreId AND c.candidat.id = :candidatId")
    boolean existsByOffreIdAndCandidatId(@Param("offreId") Long offreId, @Param("candidatId") Long candidatId);

    // ── COUNT pour AdminController ──

    @Query("SELECT COUNT(c) FROM Candidature c WHERE c.offre.entreprise.id = :entrepriseId")
    long countByEntrepriseId(@Param("entrepriseId") Long entrepriseId);

    @Query("SELECT COUNT(c) FROM Candidature c WHERE c.offre.entreprise.id = :entrepriseId AND c.statut = :statut")
    long countByEntrepriseIdAndStatut(@Param("entrepriseId") Long entrepriseId, @Param("statut") String statut);

    @Query("SELECT COUNT(c) FROM Candidature c WHERE c.candidat.id = :candidatId")
    long countByCandidatId(@Param("candidatId") Long candidatId);

    @Query("SELECT COUNT(c) FROM Candidature c WHERE c.candidat.id = :candidatId AND c.statut = :statut")
    long countByCandidatIdAndStatut(@Param("candidatId") Long candidatId, @Param("statut") String statut);

    @Query("SELECT COUNT(c) FROM Candidature c WHERE c.offre.id = :offreId")
    long countByOffreId(@Param("offreId") Long offreId);

    @Query("SELECT COUNT(c) FROM Candidature c WHERE c.statut = :statut")
    long countByStatut(@Param("statut") String statut);

    // ✅ هذه الدالة موجودة مرتين، احذف واحدة منهما (الأولى أفضل)
    // boolean existsByOffreIdAndCandidatId(Long offreId, Long candidatId);  // ❌ تحذف هذه
}