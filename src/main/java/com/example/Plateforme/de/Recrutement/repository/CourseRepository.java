package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {

    // ── Cours publiés ──
    List<Course> findByPublieTrue();
    List<Course> findByPublieTrueAndCategorie(String categorie);
    List<Course> findByPublieTrueAndNiveau(String niveau);

    // ── Cours publiés par un admin spécifique ──
    List<Course> findByPubliePar_Id(Long adminId);  // ✅ CORRIGÉ

    // ── Cours auxquels un candidat est inscrit ──
    @Query("SELECT c FROM Course c JOIN c.candidats ca WHERE ca.id = :candidatId")
    List<Course> findByCandidat(@Param("candidatId") Long candidatId);

    // ── Vérifier si un candidat est inscrit à un cours ──
    @Query("SELECT COUNT(c) > 0 FROM Course c JOIN c.candidats ca " +
            "WHERE c.id = :coursId AND ca.id = :candidatId")
    boolean isInscrit(@Param("coursId") Long coursId,
                      @Param("candidatId") Long candidatId);

    List<Course> findBySkillsCiblesContainingIgnoreCase(String trim);
}