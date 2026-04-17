package com.example.Plateforme.de.Recrutement.repository;

import com.example.Plateforme.de.Recrutement.model.Blog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BlogRepository extends JpaRepository<Blog, Long> {

    // للـ LandingPage و BlogCandidat — فقط المقالات المنشورة
    List<Blog> findByPublieTrueOrderByDateCreationDesc();

    // للـ admin — كل المقالات (publiés + brouillons)
    List<Blog> findAllByOrderByDateCreationDesc();
}