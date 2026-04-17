package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.enums.Role;
import com.example.Plateforme.de.Recrutement.model.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<Utilisateur, Long> {

    Optional<Utilisateur> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<Utilisateur> findByResetToken(String token);

    Optional<Utilisateur> findByVerificationToken(String token);

    // ── Pour le système de notifications ──
    @Query("SELECT u.id FROM Utilisateur u WHERE u.role = :role")
    List<Long> findUserIdsByRole(@Param("role") Role role);

    // ── Pour AdminController ──

    List<Utilisateur> findByRole(Role role);

    List<Utilisateur> findByRoleAndValidatedFalse(Role role);

    @Query("SELECT COUNT(u) FROM Utilisateur u WHERE u.role = :role")
    long countByRole(@Param("role") Role role);

    // ✅ FIX FINAL — pas de date arithmetic dans JPQL
    // On passe la date limite en paramètre depuis Java (AdminController)
    // Compatible MySQL, H2, PostgreSQL, Hibernate 6+
    @Query("""
        SELECT YEAR(u.dateCreation)  AS annee,
               MONTH(u.dateCreation) AS mois,
               COUNT(u)              AS nombre
        FROM Utilisateur u
        WHERE u.role = :role
          AND u.dateCreation >= :dateMin
        GROUP BY YEAR(u.dateCreation), MONTH(u.dateCreation)
        ORDER BY YEAR(u.dateCreation), MONTH(u.dateCreation)
        """)
    List<Object[]> countInscriptionsByMonthAndRole(
            @Param("role") Role role,
            @Param("dateMin") LocalDate dateMin
    );
}