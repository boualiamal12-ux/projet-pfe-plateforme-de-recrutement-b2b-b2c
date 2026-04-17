package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // ── Lecture ──────────────────────────────────────────────────
    List<Notification> findByUserIdOrderByDateCreationDesc(Long userId);

    List<Notification> findByUserIdAndLuFalseOrderByDateCreationDesc(Long userId);

    long countByUserIdAndLuFalse(Long userId);

    // ✅ AJOUT : filtrer par type (pour GET /notifications/admin?type=COURS_MANQUANT)
    List<Notification> findByUserIdAndTypeOrderByDateCreationDesc(Long userId, String type);

    // ── Mise à jour ───────────────────────────────────────────────
    @Modifying
    @Transactional
    @Query("UPDATE Notification n SET n.lu = true WHERE n.id = :id")
    void markAsRead(@Param("id") Long id);

    @Modifying
    @Transactional
    @Query("UPDATE Notification n SET n.lu = true WHERE n.userId = :userId")
    void markAllAsRead(@Param("userId") Long userId);

    // ── Suppression ───────────────────────────────────────────────
    @Modifying
    @Transactional
    void deleteByUserIdAndLuTrue(Long userId);
}