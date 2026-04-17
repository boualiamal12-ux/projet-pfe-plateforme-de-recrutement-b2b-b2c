package com.example.Plateforme.de.Recrutement.model;

import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.*;

/**
 * ============================================================
 *  Tests unitaires — Modèles du backend Plateforme de Recrutement
 *  Framework : JUnit 5 + AssertJ
 *
 *  Couvre :
 *    Utilisateur, Candidat, Entreprise, OffreEmploi,
 *    Candidature, CV, File, Blog, Course,
 *    Notification, Parametre, Paiement,
 *    ScoreCandidature, MatchingIA,
 *    Demandevisa, Visa, Documentvisa
 * ============================================================
 */
class ModelTests {

    // =========================================================
    // ██  UTILISATEUR
    // =========================================================
    @Nested
    @DisplayName("Utilisateur")
    class UtilisateurTests {

        Utilisateur u;

        @BeforeEach
        void setUp() {
            u = new Utilisateur();
        }

        @Test
        @DisplayName("onCreate() initialise dateCreation si null")
        void onCreate_setsDateCreation_whenNull() {
            u.setDateCreation(null);
            u.onCreate(); // appel direct de @PrePersist
            assertThat(u.getDateCreation()).isEqualTo(LocalDate.now());
        }

        @Test
        @DisplayName("onCreate() ne remplace pas dateCreation existante")
        void onCreate_doesNotOverrideExistingDate() {
            LocalDate existingDate = LocalDate.of(2023, 1, 1);
            u.setDateCreation(existingDate);
            u.onCreate();
            assertThat(u.getDateCreation()).isEqualTo(existingDate);
        }

        @Test
        @DisplayName("onCreate() initialise langue à 'fr' si null")
        void onCreate_setsDefaultLangue() {
            u.setLangue(null);
            u.onCreate();
            assertThat(u.getLangue()).isEqualTo("fr");
        }

        @Test
        @DisplayName("onCreate() ne remplace pas une langue déjà définie")
        void onCreate_doesNotOverrideLangue() {
            u.setLangue("ar");
            u.onCreate();
            assertThat(u.getLangue()).isEqualTo("ar");
        }

        @Test
        @DisplayName("onCreate() initialise emailVerifie à false si null")
        void onCreate_setsEmailVerifie_whenNull() {
            u.setEmailVerifie(null);
            u.onCreate();
            assertThat(u.isEmailVerifie()).isFalse();
        }

        @Test
        @DisplayName("isEmailVerifie() retourne false quand Boolean est null")
        void isEmailVerifie_returnsFalse_whenNull() {
            u.setEmailVerifie(null);
            assertThat(u.isEmailVerifie()).isFalse();
        }

        @Test
        @DisplayName("isEmailVerifie() retourne true quand Boolean est true")
        void isEmailVerifie_returnsTrue_whenTrue() {
            u.setEmailVerifie(true);
            assertThat(u.isEmailVerifie()).isTrue();
        }

        @Test
        @DisplayName("Builder crée un utilisateur avec validated=false par défaut")
        void builder_defaultValidated() {
            Utilisateur built = Utilisateur.builder()
                    .email("test@test.com")
                    .password("secret")
                    .build();
            assertThat(built.isValidated()).isFalse();
        }

        @Test
        @DisplayName("Champs nom et prenom sont accessibles")
        void nomPrenom_gettersSetters() {
            u.setNom("Ben Ali");
            u.setPrenom("Sami");
            assertThat(u.getNom()).isEqualTo("Ben Ali");
            assertThat(u.getPrenom()).isEqualTo("Sami");
        }
    }

    // =========================================================
    // ██  CANDIDAT
    // =========================================================
    @Nested
    @DisplayName("Candidat")
    class CandidatTests {

        @Test
        @DisplayName("notifNouvelleOffre vaut true par défaut")
        void notifNouvelleOffre_defaultTrue() {
            Candidat c = new Candidat();
            assertThat(c.isNotifNouvelleOffre()).isTrue();
        }

        @Test
        @DisplayName("Setter/getter de la relation Utilisateur")
        void relation_utilisateur() {
            Candidat c = new Candidat();
            Utilisateur u = new Utilisateur();
            u.setId(42L);
            c.setUser(u);
            assertThat(c.getUser().getId()).isEqualTo(42L);
        }

        @Test
        @DisplayName("competences peut être TEXT long")
        void competences_acceptsLongText() {
            Candidat c = new Candidat();
            String longText = "Java ".repeat(200);
            c.setCompetences(longText);
            assertThat(c.getCompetences()).hasSize(longText.length());
        }
    }

    // =========================================================
    // ██  ENTREPRISE
    // =========================================================
    @Nested
    @DisplayName("Entreprise")
    class EntrepriseTests {

        @Test
        @DisplayName("quotaExtra vaut 0 par défaut")
        void quotaExtra_defaultZero() {
            Entreprise e = new Entreprise();
            assertThat(e.getQuotaExtra()).isZero();
        }

        @Test
        @DisplayName("Tous les champs texte sont accessibles")
        void textFields_accessible() {
            Entreprise e = new Entreprise();
            e.setNomEntreprise("TechCorp");
            e.setSecteur("IT");
            e.setTaille("51-200");
            e.setPays("Tunisie");
            e.setEmailEntreprise("rh@techcorp.tn");

            assertThat(e.getNomEntreprise()).isEqualTo("TechCorp");
            assertThat(e.getSecteur()).isEqualTo("IT");
            assertThat(e.getTaille()).isEqualTo("51-200");
            assertThat(e.getPays()).isEqualTo("Tunisie");
            assertThat(e.getEmailEntreprise()).isEqualTo("rh@techcorp.tn");
        }
    }

    // =========================================================
    // ██  OFFRE EMPLOI
    // =========================================================
    @Nested
    @DisplayName("OffreEmploi")
    class OffreEmploiTests {

        @Test
        @DisplayName("statut vaut 'ouverte' par défaut")
        void statut_defaultOuverte() {
            OffreEmploi o = new OffreEmploi();
            assertThat(o.getStatut()).isEqualTo("ouverte");
        }

        @Test
        @DisplayName("nombrePostes vaut 1 par défaut")
        void nombrePostes_defaultOne() {
            OffreEmploi o = new OffreEmploi();
            assertThat(o.getNombrePostes()).isEqualTo(1);
        }

        @Test
        @DisplayName("onCreate() initialise dateCreation et dateModification")
        void onCreate_setsDates() {
            OffreEmploi o = new OffreEmploi();
            o.onCreate();
            assertThat(o.getDateCreation()).isEqualTo(LocalDate.now());
            assertThat(o.getDateModification()).isEqualTo(LocalDate.now());
        }

        @Test
        @DisplayName("onUpdate() met à jour dateModification")
        void onUpdate_setsDateModification() {
            OffreEmploi o = new OffreEmploi();
            o.setDateModification(LocalDate.of(2020, 1, 1));
            o.onUpdate();
            assertThat(o.getDateModification()).isEqualTo(LocalDate.now());
        }

        @Test
        @DisplayName("setEntrepriseId() crée une Entreprise proxy")
        void setEntrepriseId_createsProxy() {
            OffreEmploi o = new OffreEmploi();
            o.setEntrepriseId(99L);
            assertThat(o.getEntrepriseId()).isEqualTo(99L);
        }

        @Test
        @DisplayName("setEntrepriseId(null) met entreprise à null")
        void setEntrepriseId_null() {
            OffreEmploi o = new OffreEmploi();
            o.setEntrepriseId(null);
            assertThat(o.getEntrepriseId()).isNull();
        }
    }

    // =========================================================
    // ██  CANDIDATURE
    // =========================================================
    @Nested
    @DisplayName("Candidature")
    class CandidatureTests {

        @Test
        @DisplayName("statut vaut 'EN_ATTENTE' par défaut")
        void statut_defaultEnAttente() {
            Candidature c = new Candidature();
            assertThat(c.getStatut()).isEqualTo("EN_ATTENTE");
        }

        @Test
        @DisplayName("onCreate() initialise dateEnvoi et dateModification")
        void onCreate_setsDates() {
            Candidature c = new Candidature();
            c.onCreate();
            assertThat(c.getDateEnvoi()).isEqualTo(LocalDate.now());
            assertThat(c.getDateModification()).isEqualTo(LocalDate.now());
        }

        @Test
        @DisplayName("setOffreId() et getOffreId() fonctionnent correctement")
        void offreId_getterSetter() {
            Candidature c = new Candidature();
            c.setOffreId(10L);
            assertThat(c.getOffreId()).isEqualTo(10L);
        }

        @Test
        @DisplayName("setOffreId(null) met offre à null")
        void offreId_null() {
            Candidature c = new Candidature();
            c.setOffreId(null);
            assertThat(c.getOffreId()).isNull();
        }

        @Test
        @DisplayName("setCandidatId() et getCandidatId() fonctionnent correctement")
        void candidatId_getterSetter() {
            Candidature c = new Candidature();
            c.setCandidatId(5L);
            assertThat(c.getCandidatId()).isEqualTo(5L);
        }

        @Test
        @DisplayName("setCvId() et getCvId() fonctionnent correctement")
        void cvId_getterSetter() {
            Candidature c = new Candidature();
            c.setCvId(3L);
            assertThat(c.getCvId()).isEqualTo(3L);
        }

        @Test
        @DisplayName("onUpdate() actualise dateModification")
        void onUpdate_setsDateModification() {
            Candidature c = new Candidature();
            c.setDateModification(LocalDate.of(2019, 5, 5));
            c.onUpdate();
            assertThat(c.getDateModification()).isEqualTo(LocalDate.now());
        }
    }

    // =========================================================
    // ██  FILE
    // =========================================================
    @Nested
    @DisplayName("File")
    class FileTests {

        @Test
        @DisplayName("onCreate() initialise dateDepot")
        void onCreate_setsDateDepot() {
            File f = File.builder()
                    .nomFichier("cv.pdf")
                    .nomStockage("uuid.pdf")
                    .url("/uploads/uuid.pdf")
                    .typeFichier("CV")
                    .build();
            f.onCreate();
            assertThat(f.getDateDepot()).isNotNull();
            assertThat(f.getDateDepot()).isBeforeOrEqualTo(LocalDateTime.now());
        }

        @Test
        @DisplayName("Builder crée un File avec tous les champs")
        void builder_allFields() {
            File f = File.builder()
                    .nomFichier("photo.jpg")
                    .nomStockage("abc123.jpg")
                    .url("/media/abc123.jpg")
                    .typeFichier("PHOTO")
                    .tailleFichier(204800L)
                    .contentType("image/jpeg")
                    .langue("fr")
                    .description("Photo de profil")
                    .build();

            assertThat(f.getNomFichier()).isEqualTo("photo.jpg");
            assertThat(f.getTypeFichier()).isEqualTo("PHOTO");
            assertThat(f.getTailleFichier()).isEqualTo(204800L);
        }
    }

    // =========================================================
    // ██  CV
    // =========================================================
    @Nested
    @DisplayName("CV")
    class CVTests {

        @Test
        @DisplayName("getUrl() retourne null si aucun File associé")
        void getUrl_nullWhenNoFile() {
            CV cv = new CV();
            assertThat(cv.getUrl()).isNull();
        }

        @Test
        @DisplayName("setUrl() crée un File si absent")
        void setUrl_createsFileIfNull() {
            CV cv = new CV();
            cv.setUrl("/path/cv.pdf");
            assertThat(cv.getUrl()).isEqualTo("/path/cv.pdf");
        }

        @Test
        @DisplayName("setNom() et getNom() passent par le File")
        void setNom_passedToFile() {
            CV cv = new CV();
            cv.setNom("mon_cv.pdf");
            assertThat(cv.getNom()).isEqualTo("mon_cv.pdf");
        }

        @Test
        @DisplayName("setCandidatId() et getCandidatId() fonctionnent correctement")
        void candidatId_getterSetter() {
            CV cv = new CV();
            cv.setCandidatId(7L);
            assertThat(cv.getCandidatId()).isEqualTo(7L);
        }

        @Test
        @DisplayName("getCandidatId() retourne null si pas de candidat")
        void candidatId_null_whenNoCandidat() {
            CV cv = new CV();
            assertThat(cv.getCandidatId()).isNull();
        }
    }

    // =========================================================
    // ██  BLOG
    // =========================================================
    @Nested
    @DisplayName("Blog")
    class BlogTests {

        @Test
        @DisplayName("publie vaut false par défaut")
        void publie_defaultFalse() {
            Blog b = new Blog();
            assertThat(b.isPublie()).isFalse();
        }

        @Test
        @DisplayName("onCreate() initialise dateCreation et dateModification")
        void onCreate_setsDates() {
            Blog b = new Blog();
            b.onCreate();
            assertThat(b.getDateCreation()).isNotNull();
            assertThat(b.getDateModification()).isNotNull();
        }

        @Test
        @DisplayName("onUpdate() actualise dateModification")
        void onUpdate_actualisesDate() {
            Blog b = new Blog();
            b.onCreate();
            LocalDateTime initial = b.getDateModification();
            b.onUpdate();
            assertThat(b.getDateModification()).isAfterOrEqualTo(initial);
        }

        @Test
        @DisplayName("getAuteurId() retourne null si auteur absent")
        void getAuteurId_nullWhenNoAuteur() {
            Blog b = new Blog();
            assertThat(b.getAuteurId()).isNull();
        }

        @Test
        @DisplayName("getAuteurId() retourne l'id de l'auteur")
        void getAuteurId_returnsId() {
            Blog b = new Blog();
            Utilisateur u = new Utilisateur();
            u.setId(11L);
            b.setAuteur(u);
            assertThat(b.getAuteurId()).isEqualTo(11L);
        }
    }

    // =========================================================
    // ██  COURSE
    // =========================================================
    @Nested
    @DisplayName("Course")
    class CourseTests {

        @Test
        @DisplayName("publie vaut true par défaut")
        void publie_defaultTrue() {
            Course c = new Course();
            assertThat(c.isPublie()).isTrue();
        }

        @Test
        @DisplayName("onCreate() initialise dateCreation")
        void onCreate_setsDateCreation() {
            Course c = new Course();
            c.onCreate();
            assertThat(c.getDateCreation()).isEqualTo(LocalDate.now());
        }

        @Test
        @DisplayName("inscrire() ajoute le candidat dans la collection")
        void inscrire_addsCandidatToSet() {
            Course c = new Course();
            Candidat candidat = new Candidat();
            candidat.setId(1L);
            c.inscrire(candidat);
            assertThat(c.getNombreInscrits()).isEqualTo(1);
        }

        @Test
        @DisplayName("desinscrire() retire le candidat de la collection")
        void desinscrire_removesCandidatFromSet() {
            Course c = new Course();
            Candidat candidat = new Candidat();
            candidat.setId(1L);
            c.inscrire(candidat);
            c.desinscrire(candidat);
            assertThat(c.getNombreInscrits()).isZero();
        }

        @Test
        @DisplayName("getNombreInscrits() retourne 0 si personne inscrit")
        void getNombreInscrits_zeroWhenEmpty() {
            Course c = new Course();
            assertThat(c.getNombreInscrits()).isZero();
        }

        @Test
        @DisplayName("setPublieParId() crée un proxy Utilisateur")
        void setPublieParId_createsProxy() {
            Course c = new Course();
            c.setPublieParId(22L);
            assertThat(c.getPublieParId()).isEqualTo(22L);
        }

        @Test
        @DisplayName("setPublieParId(null) met publiePar à null")
        void setPublieParId_null() {
            Course c = new Course();
            c.setPublieParId(null);
            assertThat(c.getPublieParId()).isNull();
        }
    }

    // =========================================================
    // ██  NOTIFICATION
    // =========================================================
    @Nested
    @DisplayName("Notification")
    class NotificationTests {

        @Test
        @DisplayName("lu vaut false par défaut")
        void lu_defaultFalse() {
            Notification n = new Notification();
            assertThat(n.isLu()).isFalse();
        }

        @Test
        @DisplayName("dateCreation est initialisée par défaut")
        void dateCreation_defaultNotNull() {
            Notification n = Notification.builder()
                    .type("OFFRE")
                    .titre("Nouvelle offre")
                    .build();
            assertThat(n.getDateCreation()).isNotNull();
        }

        @Test
        @DisplayName("Builder construit une notification complète")
        void builder_fullNotification() {
            Notification n = Notification.builder()
                    .userId(5L)
                    .type("CANDIDATURE")
                    .titre("Candidature reçue")
                    .message("Un candidat a postulé")
                    .lienId(100L)
                    .lu(false)
                    .build();

            assertThat(n.getUserId()).isEqualTo(5L);
            assertThat(n.getType()).isEqualTo("CANDIDATURE");
            assertThat(n.getMessage()).isEqualTo("Un candidat a postulé");
        }
    }

    // =========================================================
    // ██  PARAMETRE
    // =========================================================
    @Nested
    @DisplayName("Parametre")
    class ParametreTests {

        @Test
        @DisplayName("type vaut 'STRING' par défaut")
        void type_defaultString() {
            Parametre p = Parametre.builder()
                    .cle("site.nom")
                    .valeur("Ma Plateforme")
                    .build();
            assertThat(p.getType()).isEqualTo("STRING");
        }

        @Test
        @DisplayName("onUpdate() initialise dateModification")
        void onUpdate_setsDateModification() {
            Parametre p = Parametre.builder()
                    .cle("quota.max")
                    .valeur("20")
                    .build();
            p.onUpdate();
            assertThat(p.getDateModification()).isNotNull();
            assertThat(p.getDateModification()).isBeforeOrEqualTo(LocalDateTime.now());
        }

        @Test
        @DisplayName("Builder permet de définir type explicitement")
        void builder_customType() {
            Parametre p = Parametre.builder()
                    .cle("page.taille")
                    .valeur("10")
                    .type("INTEGER")
                    .build();
            assertThat(p.getType()).isEqualTo("INTEGER");
        }
    }

    // =========================================================
    // ██  PAIEMENT
    // =========================================================
    @Nested
    @DisplayName("Paiement")
    class PaiementTests {

        @Test
        @DisplayName("setEntrepriseId() crée une Entreprise proxy")
        void setEntrepriseId_createsProxy() {
            Paiement p = new Paiement();
            p.setEntrepriseId(15L);
            assertThat(p.getEntrepriseId()).isEqualTo(15L);
        }

        @Test
        @DisplayName("setEntrepriseId(null) met entreprise à null")
        void setEntrepriseId_null() {
            Paiement p = new Paiement();
            p.setEntrepriseId(null);
            assertThat(p.getEntrepriseId()).isNull();
        }

        @Test
        @DisplayName("getEntrepriseId() retourne null si entreprise est null")
        void getEntrepriseId_nullWhenNoEntreprise() {
            Paiement p = new Paiement();
            assertThat(p.getEntrepriseId()).isNull();
        }

        @Test
        @DisplayName("Champs métier accessibles")
        void businessFields_accessible() {
            Paiement p = new Paiement();
            p.setPlanId("PREMIUM");
            p.setOffresAjoutees(10);
            p.setStatut("VALIDE");
            p.setReferenceGateway("GW-001");

            assertThat(p.getPlanId()).isEqualTo("PREMIUM");
            assertThat(p.getOffresAjoutees()).isEqualTo(10);
            assertThat(p.getStatut()).isEqualTo("VALIDE");
        }
    }

    // =========================================================
    // ██  SCORE CANDIDATURE
    // =========================================================
    @Nested
    @DisplayName("ScoreCandidature")
    class ScoreCandidatureTests {

        @Test
        @DisplayName("score et scoreGlobal valent 0.0 par défaut")
        void scores_defaultZero() {
            ScoreCandidature sc = new ScoreCandidature();
            assertThat(sc.getScore()).isZero();
            assertThat(sc.getScoreGlobal()).isZero();
        }

        @Test
        @DisplayName("setScore() synchronise scoreGlobal")
        void setScore_synchronisesScoreGlobal() {
            ScoreCandidature sc = new ScoreCandidature();
            sc.setScore(85.0);
            assertThat(sc.getScoreGlobal()).isEqualTo(85.0);
        }

        @Test
        @DisplayName("setScoreGlobal() synchronise score")
        void setScoreGlobal_synchronisesScore() {
            ScoreCandidature sc = new ScoreCandidature();
            sc.setScoreGlobal(72.5);
            assertThat(sc.getScore()).isEqualTo(72.5);
        }

        @Test
        @DisplayName("estActif vaut true par défaut")
        void estActif_defaultTrue() {
            ScoreCandidature sc = ScoreCandidature.builder().build();
            assertThat(sc.isEstActif()).isTrue();
        }

        @Test
        @DisplayName("statut vaut 'EN_ATTENTE' par défaut")
        void statut_defaultEnAttente() {
            ScoreCandidature sc = ScoreCandidature.builder().build();
            assertThat(sc.getStatut()).isEqualTo("EN_ATTENTE");
        }

        @Test
        @DisplayName("setCandidatureId() et getCandidatureId() fonctionnent")
        void candidatureId_getterSetter() {
            ScoreCandidature sc = new ScoreCandidature();
            sc.setCandidatureId(20L);
            assertThat(sc.getCandidatureId()).isEqualTo(20L);
        }

        @Test
        @DisplayName("dateCalcul est initialisée")
        void dateCalcul_defaultNotNull() {
            ScoreCandidature sc = ScoreCandidature.builder().build();
            assertThat(sc.getDateCalcul()).isNotNull();
        }

        @ParameterizedTest
        @ValueSource(doubles = {0.0, 50.0, 100.0})
        @DisplayName("setScore() accepte des valeurs entre 0 et 100")
        void setScore_variousValues(double value) {
            ScoreCandidature sc = new ScoreCandidature();
            sc.setScore(value);
            assertThat(sc.getScore()).isEqualTo(value);
        }
    }

    // =========================================================
    // ██  MATCHING IA
    // =========================================================
    @Nested
    @DisplayName("MatchingIA")
    class MatchingIATests {

        @Test
        @DisplayName("scoreMatching vaut 0.0 par défaut")
        void scoreMatching_defaultZero() {
            MatchingIA m = new MatchingIA();
            assertThat(m.getScoreMatching()).isZero();
        }

        @Test
        @DisplayName("dejaPostule vaut false par défaut")
        void dejaPostule_defaultFalse() {
            MatchingIA m = MatchingIA.builder().build();
            assertThat(m.isDejaPostule()).isFalse();
        }

        @Test
        @DisplayName("vue vaut false par défaut")
        void vue_defaultFalse() {
            MatchingIA m = MatchingIA.builder().build();
            assertThat(m.isVue()).isFalse();
        }

        @Test
        @DisplayName("ignoree vaut false par défaut")
        void ignoree_defaultFalse() {
            MatchingIA m = MatchingIA.builder().build();
            assertThat(m.isIgnoree()).isFalse();
        }

        @Test
        @DisplayName("onCreate() initialise dateCalcul si null")
        void onCreate_setsDateCalcul() {
            MatchingIA m = new MatchingIA();
            m.setDateCalcul(null);
            m.setDateExpiration(null);
            m.onCreate();
            assertThat(m.getDateCalcul()).isNotNull();
        }

        @Test
        @DisplayName("onCreate() initialise dateExpiration à J+7 si null")
        void onCreate_setsDateExpiration_plusSevenDays() {
            MatchingIA m = new MatchingIA();
            m.setDateCalcul(null);
            m.setDateExpiration(null);
            m.onCreate();
            assertThat(m.getDateExpiration())
                    .isAfterOrEqualTo(LocalDateTime.now().plusDays(6));
        }

        @Test
        @DisplayName("Builder permet les deux types de recommandation")
        void builder_typeRecommandation() {
            MatchingIA offre = MatchingIA.builder()
                    .typeRecommandation("OFFRE_VERS_CANDIDAT")
                    .scoreMatching(78.0)
                    .build();
            MatchingIA candidat = MatchingIA.builder()
                    .typeRecommandation("CANDIDAT_VERS_OFFRE")
                    .scoreMatching(65.0)
                    .build();

            assertThat(offre.getTypeRecommandation()).isEqualTo("OFFRE_VERS_CANDIDAT");
            assertThat(candidat.getTypeRecommandation()).isEqualTo("CANDIDAT_VERS_OFFRE");
        }
    }

    // =========================================================
    // ██  DEMANDE VISA
    // =========================================================
    @Nested
    @DisplayName("DemandeVisa")
    class DemandeVisaTests {

        @Test
        @DisplayName("statut vaut 'EN_COURS' par défaut")
        void statut_defaultEnCours() {
            Demandevisa dv = new Demandevisa();
            assertThat(dv.getStatut()).isEqualTo("EN_COURS");
        }

        @Test
        @DisplayName("onCreate() initialise dateCreation et dateModification")
        void onCreate_setsDates() {
            Demandevisa dv = new Demandevisa();
            dv.onCreate();
            assertThat(dv.getDateCreation()).isEqualTo(LocalDate.now());
            assertThat(dv.getDateModification()).isEqualTo(LocalDate.now());
        }

        @Test
        @DisplayName("onUpdate() actualise dateModification")
        void onUpdate_setDateModification() {
            Demandevisa dv = new Demandevisa();
            dv.setDateModification(LocalDate.of(2020, 1, 1));
            dv.onUpdate();
            assertThat(dv.getDateModification()).isEqualTo(LocalDate.now());
        }

        @Test
        @DisplayName("setCandidatureId() et getCandidatureId() fonctionnent")
        void candidatureId_getterSetter() {
            Demandevisa dv = new Demandevisa();
            dv.setCandidatureId(33L);
            assertThat(dv.getCandidatureId()).isEqualTo(33L);
        }

        @Test
        @DisplayName("setCandidatId() et getCandidatId() fonctionnent")
        void candidatId_getterSetter() {
            Demandevisa dv = new Demandevisa();
            dv.setCandidatId(44L);
            assertThat(dv.getCandidatId()).isEqualTo(44L);
        }

        @Test
        @DisplayName("documentsRequis est une liste vide par défaut")
        void documentsRequis_defaultEmpty() {
            Demandevisa dv = new Demandevisa();
            assertThat(dv.getDocumentsRequis()).isEmpty();
        }
    }

    // =========================================================
    // ██  VISA
    // =========================================================
    @Nested
    @DisplayName("Visa")
    class VisaTests {

        @Test
        @DisplayName("statut vaut 'VALIDE' par défaut")
        void statut_defaultValide() {
            Visa v = new Visa();
            assertThat(v.getStatut()).isEqualTo("VALIDE");
        }

        @Test
        @DisplayName("onCreate() génère un numéro de visa si null")
        void onCreate_generatesNumeroVisa() {
            Visa v = new Visa();
            v.onCreate();
            assertThat(v.getNumeroVisa()).startsWith("VIS-");
        }

        @Test
        @DisplayName("onCreate() initialise dateCreation")
        void onCreate_setsDateCreation() {
            Visa v = new Visa();
            v.onCreate();
            assertThat(v.getDateCreation()).isEqualTo(LocalDate.now());
        }

        @Test
        @DisplayName("onCreate() initialise dateExpiration à +1 an si null")
        void onCreate_setsDateExpiration_plusOneYear() {
            Visa v = new Visa();
            v.setDateObtention(null);
            v.onCreate();
            assertThat(v.getDateExpiration())
                    .isEqualTo(v.getDateObtention().plusYears(1));
        }

        @Test
        @DisplayName("setDemandeVisaId() et getDemandeVisaId() fonctionnent")
        void demandeVisaId_getterSetter() {
            Visa v = new Visa();
            v.setDemandeVisaId(55L);
            assertThat(v.getDemandeVisaId()).isEqualTo(55L);
        }

        @Test
        @DisplayName("numeroVisa existant n'est pas remplacé par onCreate()")
        void onCreate_doesNotOverrideExistingNumero() {
            Visa v = new Visa();
            v.setNumeroVisa("VIS-CUSTOM-001");
            v.onCreate();
            assertThat(v.getNumeroVisa()).isEqualTo("VIS-CUSTOM-001");
        }
    }

    // =========================================================
    // ██  DOCUMENT VISA
    // =========================================================
    @Nested
    @DisplayName("DocumentVisa")
    class DocumentVisaTests {

        @Test
        @DisplayName("type vaut 'REQUIS' par défaut")
        void type_defaultRequis() {
            Documentvisa dv = new Documentvisa();
            assertThat(dv.getType()).isEqualTo("REQUIS");
        }

        @Test
        @DisplayName("statut vaut 'MANQUANT' par défaut")
        void statut_defaultManquant() {
            Documentvisa dv = new Documentvisa();
            assertThat(dv.getStatut()).isEqualTo("MANQUANT");
        }

        @Test
        @DisplayName("getFichierUrl() retourne null si File est null")
        void getFichierUrl_nullWhenNoFile() {
            Documentvisa dv = new Documentvisa();
            assertThat(dv.getFichierUrl()).isNull();
        }

        @Test
        @DisplayName("setFichierUrl() crée un File avec l'URL et type DOCUMENT_VISA")
        void setFichierUrl_createsFile() {
            Documentvisa dv = new Documentvisa();
            dv.setFichierUrl("/docs/passeport.pdf");
            assertThat(dv.getFichierUrl()).isEqualTo("/docs/passeport.pdf");
            assertThat(dv.getFile().getTypeFichier()).isEqualTo("DOCUMENT_VISA");
        }

        @Test
        @DisplayName("setFichierUrl(null) met le File à null")
        void setFichierUrl_null_setsFileToNull() {
            Documentvisa dv = new Documentvisa();
            dv.setFichierUrl("/docs/passeport.pdf");
            dv.setFichierUrl(null);
            assertThat(dv.getFile()).isNull();
        }

        @Test
        @DisplayName("setDemandeVisaId() et getDemandeVisaId() fonctionnent")
        void demandeVisaId_getterSetter() {
            Documentvisa dv = new Documentvisa();
            dv.setDemandeVisaId(88L);
            assertThat(dv.getDemandeVisaId()).isEqualTo(88L);
        }
    }
}