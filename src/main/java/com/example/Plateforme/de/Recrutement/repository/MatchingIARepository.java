package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.MatchingIA;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface MatchingIARepository extends JpaRepository<MatchingIA, Long> {

    // ══════════════════════════════════════════════════════
    //  CÔTÉ CANDIDAT — "Offres recommandées pour toi"
    // ══════════════════════════════════════════════════════

    // Top recommandations pour un candidat (non ignorées, non expirées)
    @Query("""
        SELECT m FROM MatchingIA m
        WHERE m.candidat.id = :candidatId
          AND m.typeRecommandation = 'CANDIDAT_VERS_OFFRE'
          AND m.ignoree = false
          AND m.dateExpiration > :now
        ORDER BY m.scoreMatching DESC
        """)
    List<MatchingIA> findRecommandationsPourCandidat(
            @Param("candidatId") Long candidatId,
            @Param("now") LocalDateTime now
    );

    // Recommandations non encore vues (pour badge de notification)
    @Query("""
        SELECT COUNT(m) FROM MatchingIA m
        WHERE m.candidat.id = :candidatId
          AND m.typeRecommandation = 'CANDIDAT_VERS_OFFRE'
          AND m.vue = false
          AND m.ignoree = false
          AND m.dateExpiration > :now
        """)
    long countRecommandationsNonVues(
            @Param("candidatId") Long candidatId,
            @Param("now") LocalDateTime now
    );

    // Marquer toutes les recommandations d'un candidat comme vues
    @Modifying
    @Transactional
    @Query("UPDATE MatchingIA m SET m.vue = true WHERE m.candidat.id = :candidatId AND m.typeRecommandation = 'CANDIDAT_VERS_OFFRE'")
    void marquerToutesCommeVues(@Param("candidatId") Long candidatId);

    // Ignorer une recommandation spécifique
    @Modifying
    @Transactional
    @Query("UPDATE MatchingIA m SET m.ignoree = true WHERE m.id = :id")
    void ignorerRecommandation(@Param("id") Long id);

    // ══════════════════════════════════════════════════════
    //  CÔTÉ ENTREPRISE — "Candidats recommandés pour l'offre"
    // ══════════════════════════════════════════════════════

    // Top candidats recommandés pour une offre (triés par score)
    @Query("""
        SELECT m FROM MatchingIA m
        WHERE m.offre.id = :offreId
          AND m.typeRecommandation = 'OFFRE_VERS_CANDIDAT'
          AND m.dateExpiration > :now
        ORDER BY m.scoreMatching DESC
        """)
    List<MatchingIA> findCandidatsRecommandésPourOffre(
            @Param("offreId") Long offreId,
            @Param("now") LocalDateTime now
    );

    // Top N candidats pour une offre
    @Query("""
        SELECT m FROM MatchingIA m
        WHERE m.offre.id = :offreId
          AND m.typeRecommandation = 'OFFRE_VERS_CANDIDAT'
          AND m.dateExpiration > :now
        ORDER BY m.scoreMatching DESC
        LIMIT :n
        """)
    List<MatchingIA> findTopNCandidatsPourOffre(
            @Param("offreId") Long offreId,
            @Param("now") LocalDateTime now,
            @Param("n") int n
    );

    // ══════════════════════════════════════════════════════
    //  GESTION — Éviter les doublons et nettoyer
    // ══════════════════════════════════════════════════════

    // Vérifier si un matching existe déjà entre ce candidat et cette offre
    Optional<MatchingIA> findByCandidatIdAndOffreIdAndTypeRecommandation(
            Long candidatId, Long offreId, String typeRecommandation
    );

    // Supprimer les matchings expirés (pour un job de nettoyage schedulé)
    @Modifying
    @Transactional
    @Query("DELETE FROM MatchingIA m WHERE m.dateExpiration < :now")
    void supprimerMatchingsExpires(@Param("now") LocalDateTime now);

    // Supprimer tous les matchings d'une offre (si offre supprimée)
    @Modifying
    @Transactional
    void deleteByOffre_Id(Long offreId);

    // Marquer dejaPostule = true quand un candidat postule
    @Modifying
    @Transactional
    @Query("UPDATE MatchingIA m SET m.dejaPostule = true WHERE m.candidat.id = :candidatId AND m.offre.id = :offreId")
    void marquerCommePostule(@Param("candidatId") Long candidatId, @Param("offreId") Long offreId);

    // Tous les matchings d'un candidat (pour son dashboard)
    List<MatchingIA> findByCandidatIdOrderByScoreMatchingDesc(Long candidatId);

    // Stats — score moyen de matching pour une offre
    @Query("SELECT AVG(m.scoreMatching) FROM MatchingIA m WHERE m.offre.id = :offreId AND m.typeRecommandation = 'OFFRE_VERS_CANDIDAT'")
    Double findScoreMoyenMatchingParOffre(@Param("offreId") Long offreId);

    // Candidats avec score > seuil pour une offre (filtrage rapide)
    @Query("""
        SELECT m FROM MatchingIA m
        WHERE m.offre.id = :offreId
          AND m.typeRecommandation = 'OFFRE_VERS_CANDIDAT'
          AND m.scoreMatching >= :seuil
          AND m.dateExpiration > :now
        ORDER BY m.scoreMatching DESC
        """)
    List<MatchingIA> findCandidatsAuDessusDuSeuil(
            @Param("offreId") Long offreId,
            @Param("seuil") Double seuil,
            @Param("now") LocalDateTime now
    );
}