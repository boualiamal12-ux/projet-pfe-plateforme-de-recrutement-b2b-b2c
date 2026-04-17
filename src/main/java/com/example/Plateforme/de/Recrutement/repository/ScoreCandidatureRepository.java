package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.ScoreCandidature;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * ScoreCandidatureRepository
 *
 * FIX : les deux dernières méthodes du bas utilisaient des noms de champs
 * (candidatureId, offreId, scoreGlobal) qui n'existaient plus dans l'entité
 * après migration vers @ManyToOne. Remplacées par des @Query JPQL.
 */
@Repository
public interface ScoreCandidatureRepository extends JpaRepository<ScoreCandidature, Long> {

    // ── Tous les scores d'une candidature (historique complet) ──
    List<ScoreCandidature> findByCandidature_IdOrderByDateCalculDesc(Long candidatureId);

    // ── Score ACTIF d'une candidature ──
    Optional<ScoreCandidature> findByCandidature_IdAndEstActifTrue(Long candidatureId);

    // ── Meilleur score d'une candidature ──
    @Query("SELECT s FROM ScoreCandidature s WHERE s.candidature.id = :candidatureId ORDER BY s.score DESC")
    Optional<ScoreCandidature> findMeilleurScore(@Param("candidatureId") Long candidatureId);

    // ── Désactiver tous les anciens scores avant recalcul ──
    @Modifying
    @Transactional
    @Query("UPDATE ScoreCandidature s SET s.estActif = false WHERE s.candidature.id = :candidatureId")
    void desactiverTousLesScores(@Param("candidatureId") Long candidatureId);

    // ── Scores actifs d'une offre (dashboard entreprise) ──
    @Query("SELECT s FROM ScoreCandidature s WHERE s.candidature.offre.id = :offreId AND s.estActif = true ORDER BY s.score DESC")
    List<ScoreCandidature> findScoresActifsByOffreId(@Param("offreId") Long offreId);

    // ── Top N candidats pour une offre ──
    @Query("SELECT s FROM ScoreCandidature s WHERE s.candidature.offre.id = :offreId AND s.estActif = true ORDER BY s.score DESC LIMIT :n")
    List<ScoreCandidature> findTopNByOffreId(@Param("offreId") Long offreId, @Param("n") int n);

    // ── Score moyen pour une offre ──
    @Query("SELECT AVG(s.score) FROM ScoreCandidature s WHERE s.candidature.offre.id = :offreId AND s.estActif = true")
    Double findScoreMoyenByOffreId(@Param("offreId") Long offreId);

    // ── Scores actifs d'un candidat sur toutes ses candidatures ──
    @Query("SELECT s FROM ScoreCandidature s WHERE s.candidature.candidat.id = :candidatId AND s.estActif = true ORDER BY s.score DESC")
    List<ScoreCandidature> findScoresActifsByCandidatId(@Param("candidatId") Long candidatId);

    // ── Nombre d'analyses pour un candidat ──
    @Query("SELECT COUNT(s) FROM ScoreCandidature s WHERE s.candidature.candidat.id = :candidatId")
    long countAnalysesByCandidatId(@Param("candidatId") Long candidatId);

    // ── Vérifier si un score existe déjà pour cette candidature ──
    boolean existsByCandidature_Id(Long candidatureId);

    // ── Score le plus récent (sans filtre estActif) ──
    Optional<ScoreCandidature> findFirstByCandidature_IdOrderByDateCalculDesc(Long candidatureId);

    // ── FIX : anciennement findByCandidatureId(Long) → ne marche plus
    //    avec @ManyToOne. Remplacé par JPQL explicite. ──
    @Query("SELECT s FROM ScoreCandidature s WHERE s.candidature.id = :candidatureId")
    Optional<ScoreCandidature> findByCandidatureId(@Param("candidatureId") Long candidatureId);

    // ── FIX : anciennement findByOffreIdOrderByScoreGlobalDesc → offreId
    //    n'est plus un champ direct. Remplacé par JPQL explicite. ──
    @Query("SELECT s FROM ScoreCandidature s WHERE s.candidature.offre.id = :offreId ORDER BY s.score DESC")
    List<ScoreCandidature> findByOffreIdOrderByScoreGlobalDesc(@Param("offreId") Long offreId);
}