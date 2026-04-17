// ============================================================
// DashboardCandidat.jsx — Fichier principal (routing par view)
// ============================================================
import React, { useState, useEffect, useCallback, useRef } from "react";
import api from "../../api/axiosConfig";
import { useApp } from "../../context/AppContext";
import { Briefcase, FileText, Plane, BookOpen, X, Eye, ScanSearch, CalendarCheck, Settings, Heart, LogOut, Bell } from "lucide-react";
import { toast } from "react-toastify";
import LanguageSwitcher from "../LanguageSwitcher";
import { useLanguage } from "../../context/LanguageContext";
import ParametresCandidat from "./ParametresCandidat";

// removed: "./sharedStyles";
import OffresList from "./OffresList";
import OffreDetail from "./OffreDetail";
import MesCandidatures from "./MesCandidatures";
import VisasList from "./VisasList";
import VisaStatutDetail from "./VisaStatutDetail";
import VisaEntrepriseDemandeForm from "./VisaEntrepriseDemandeForm";
import CoursList from "./CoursList";
import ProfilCandidat from "./ProfilCandidat";
import ModalPostuler from "./ModalPostuler";
import CvAtsSection from "./CvAtsSection";
import EntretienSection from "./EntretienSection";
import BlogCandidat from "./BlogCandidat";
import FavorisView from "./FavorisView";
import NotificationsView from "./NotificationsView";

const CONTRATS = ["Tous", "CDI", "CDD", "STAGE", "FREELANCE"];
const CATEGORIES_COURS = ["Tous", "Développement", "Marketing", "Design", "Data", "Management", "Langues"];

export default function DashboardCandidat({ onLogout }) {
  const { platformName } = useApp();
  const { t, lang } = useLanguage();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const cachedProfil = JSON.parse(localStorage.getItem(`profil_${user?.id}`) || "{}");
  const cachedNomComplet = [cachedProfil.prenom, cachedProfil.nom].filter(Boolean).join(" ") || user?.prenom || user?.name || "";

  // ── Navigation ──
  const [view, setView] = useState("offres");

  // ── Données ──
  const [offres, setOffres] = useState([]);
  const [selectedOffre, setSelectedOffre] = useState(null);
  const [mesCandidatures, setMesCandidatures] = useState([]);
  const [loading, setLoading] = useState(true);

  // ── Filtres offres ──
  const [search, setSearch] = useState("");
  const [filtreContrat, setFiltreContrat] = useState("Tous");

  // ── Modal postuler ──
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [dejaCandidature, setDejaCandidature] = useState(new Set());

  // ── Profil ──
  const [editMode, setEditMode] = useState(false);
  const [profilForm, setProfilForm] = useState({
    prenom: cachedProfil.prenom || "", nom: cachedProfil.nom || "",
    telephone: cachedProfil.telephone || "", ville: cachedProfil.ville || "",
    nationalite: cachedProfil.nationalite || "", linkedin: cachedProfil.linkedin || "",
  });
  const [photoUrl, setPhotoUrl] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const photoInputRef = useRef(null);

  // ✅ IMPORTANT: Stocker le vrai candidatId (PK de la table candidat)
  const [candidatId, setCandidatId] = useState(null);

  // ── Visas ──
  const [mesVisas, setMesVisas] = useState([]);
  const [visaSubView, setVisaSubView] = useState("liste"); // "liste" | "detail"
  const [visaDetail, setVisaDetail] = useState(null); // visa sélectionné pour le détail
  const [showDocsModal, setShowDocsModal] = useState(false);
  const [selectedVisa, setSelectedVisa] = useState(null);
  const [visaDocs, setVisaDocs] = useState([]);

  // ── Favoris ──
  const [favoris, setFavoris] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`favoris_${JSON.parse(localStorage.getItem("user") || "{}").id}`) || "[]"); }
    catch { return []; }
  });

  const toggleFavori = (offre, e) => {
    if (e) e.stopPropagation();
    const u = JSON.parse(localStorage.getItem("user") || "{}");
    setFavoris(prev => {
      const existe = prev.some(f => f.id === offre.id);
      const next = existe ? prev.filter(f => f.id !== offre.id) : [...prev, offre];
      localStorage.setItem(`favoris_${u.id}`, JSON.stringify(next));
      return next;
    });
  };

  const isFavori = (id) => favoris.some(f => f.id === id);

  // ── Notifications ──
  const notifRef = useRef(null); // conservé pour compatibilité
  const [unreadCount, setUnreadCount] = useState(0);

  // ── CV viewer ──
  const [showCvModal, setShowCvModal] = useState(false);
  const [cvViewUrl, setCvViewUrl] = useState(null);
  const [cvNom, setCvNom] = useState("cv.pdf");

  // ── Entretiens ──
  const [entretiens, setEntretiens] = useState(() => {
    try {
      const u = JSON.parse(localStorage.getItem("user") || "{}");
      return JSON.parse(localStorage.getItem(`entretiens_${u.id}`) || "[]");
    } catch { return []; }
  });

  // ── Cours ──
  const [cours, setCours] = useState([]);
  const [coursLoading, setCoursLoading] = useState(false);
  const [selectedCours, setSelectedCours] = useState(null);
  const [showCoursModal, setShowCoursModal] = useState(false);
  const [filtreCategorie, setFiltreCategorie] = useState("Tous");
  const [coursSearch, setCoursSearch] = useState("");

  // ── Fetches ──
  const fetchOffres = useCallback(async () => {
    try { setLoading(true); const res = await api.get("/offres/ouvertes"); setOffres(res.data); }
    catch { toast.error("Erreur chargement offres"); }
    finally { setLoading(false); }
  }, []);

  const fetchMesCandidatures = useCallback(async () => {
    try {
      // ✅ Utiliser candidatId si disponible, sinon user.id (fallback)
      const idToUse = candidatId || user.id;
      const res = await api.get(`/candidatures/candidat/${idToUse}`);
      setMesCandidatures(res.data);
      setDejaCandidature(new Set(res.data.map(c => c.offreId)));
    } catch { }
  }, [user?.id, candidatId]);

  // ✅ MODIFIÉ: Récupérer le vrai candidatId depuis le backend
  const fetchProfil = useCallback(async () => {
    try {
      const res = await api.get(`/candidats/${user.id}`);
      const d = res.data || {};
      
      // ✅ Stocker le vrai candidatId (PK de la table candidat)
      if (d.id) {
        setCandidatId(d.id);
        localStorage.setItem(`candidatId_${user.id}`, d.id);
      }
      
      const p = { 
        prenom: d.prenom || "", 
        nom: d.nom || "", 
        telephone: d.telephone || "", 
        ville: d.ville || "", 
        nationalite: d.nationalite || "", 
        linkedin: d.linkedin || "" 
      };
      localStorage.setItem(`profil_${user.id}`, JSON.stringify(p));
      setProfilForm(p);
      if (d.photoUrl) setPhotoUrl(`http://localhost:8081/api/candidats/${user.id}/photo?t=${Date.now()}`);
    } catch { }
  }, [user?.id]);

  const fetchMesVisas = useCallback(async () => {
    // ✅ FIX : utiliser candidatId (PK table candidat) et non user.id (utilisateur)
    const id = candidatId || localStorage.getItem(`candidatId_${user?.id}`) || user?.id;
    try { const res = await api.get(`/visa/candidat/${id}`); setMesVisas(res.data); } catch { }
  }, [candidatId, user?.id]);

  const fetchCours = useCallback(async () => {
    try {
      setCoursLoading(true);
      const res = await api.get("/cours", { timeout: 3000 });
      const data = Array.isArray(res.data) ? res.data : [];
      if (data.length > 0) { setCours(data); return; }
      throw new Error("empty");
    }
    catch {
      // Données demo si API indisponible
      setCours([
        { id: 1,  titre: "Introduction à React.js",           categorie: "Développement", niveau: "Débutant",      instructeurNom: "Ahmed Ben Ali",  dureeMinutes: 90,  publie: true,  urlVideo: "https://www.youtube.com/watch?v=dGcsHMXbSOA", description: "Apprenez les bases de React.js pour créer des interfaces utilisateur modernes et réactives. Composants, hooks, état et props." },
        { id: 2,  titre: "Node.js & API REST",                 categorie: "Développement", niveau: "Intermédiaire", instructeurNom: "Yassine Gharbi", dureeMinutes: 150, publie: true,  urlVideo: "https://www.youtube.com/watch?v=fBNz5xF-Kx4", description: "Construisez des API REST robustes avec Node.js et Express. Gestion des routes, middlewares, authentification JWT et base de données." },
        { id: 3,  titre: "Python pour débutants",              categorie: "Développement", niveau: "Débutant",      instructeurNom: "Sonia Trabelsi", dureeMinutes: 120, publie: true,  urlVideo: "https://www.youtube.com/watch?v=_uQrJ0TkZlc", description: "Découvrez Python depuis zéro : variables, conditions, boucles, fonctions et manipulation de fichiers. Idéal pour commencer la programmation." },
        { id: 4,  titre: "Marketing Digital & SEO",            categorie: "Marketing",     niveau: "Intermédiaire", instructeurNom: "Sara Mansouri",  dureeMinutes: 135, publie: true,  urlVideo: "https://www.youtube.com/watch?v=hF515-0Tduk", description: "Maîtrisez les fondamentaux du marketing digital : SEO, réseaux sociaux, email marketing et stratégies de contenu pour booster votre visibilité." },
        { id: 5,  titre: "Publicité Facebook & Instagram Ads", categorie: "Marketing",     niveau: "Avancé",        instructeurNom: "Rania Belhadj",  dureeMinutes: 110, publie: true,  urlVideo: "", description: "Créez des campagnes publicitaires performantes sur Facebook et Instagram. Ciblage avancé, A/B testing et optimisation du budget." },
        { id: 6,  titre: "UI/UX Design avec Figma",            categorie: "Design",        niveau: "Débutant",      instructeurNom: "Meriem Khelifi", dureeMinutes: 100, publie: true,  urlVideo: "https://www.youtube.com/watch?v=FTFaQWZBqQ8", description: "Apprenez à concevoir des interfaces attractives avec Figma. Wireframes, prototypes, composants et design system." },
        { id: 7,  titre: "Adobe Photoshop — Maîtrise complète",categorie: "Design",        niveau: "Intermédiaire", instructeurNom: "Khalil Bouzid",  dureeMinutes: 200, publie: true,  urlVideo: "", description: "Retouche photo, montage, création graphique et effets avancés avec Photoshop. Des calques aux filtres en passant par l'exportation." },
        { id: 8,  titre: "Analyse de données avec Python",     categorie: "Data",          niveau: "Avancé",        instructeurNom: "Karim Tounsi",   dureeMinutes: 180, publie: true,  urlVideo: "https://www.youtube.com/watch?v=r-uOLxNrNk8", description: "Pandas, NumPy, Matplotlib et Seaborn pour analyser et visualiser des données réelles. Nettoyage, statistiques et dashboards." },
        { id: 9,  titre: "Introduction au Machine Learning",   categorie: "Data",          niveau: "Intermédiaire", instructeurNom: "Nour Hamdi",     dureeMinutes: 240, publie: true,  urlVideo: "https://www.youtube.com/watch?v=NWONeJKn6kc", description: "Découvrez les algorithmes de Machine Learning avec scikit-learn : régression, classification, clustering et validation croisée." },
        { id: 10, titre: "Power BI pour l'analyse business",   categorie: "Data",          niveau: "Débutant",      instructeurNom: "Amine Rezgui",   dureeMinutes: 95,  publie: true,  urlVideo: "", description: "Créez des tableaux de bord professionnels avec Power BI. DAX, visuels interactifs et partage de rapports." },
        { id: 11, titre: "Gestion de projet Agile & Scrum",    categorie: "Management",    niveau: "Intermédiaire", instructeurNom: "Tarek Belkhir",  dureeMinutes: 160, publie: true,  urlVideo: "https://www.youtube.com/watch?v=9TycLR0TqFA", description: "Appliquez les méthodes Agile et Scrum dans vos projets. Sprints, backlogs, cérémonies et outils comme Jira." },
        { id: 12, titre: "Leadership & Management d'équipe",   categorie: "Management",    niveau: "Avancé",        instructeurNom: "Hajer Bouali",   dureeMinutes: 130, publie: true,  urlVideo: "", description: "Développez vos compétences de leadership : communication, motivation, gestion des conflits et prise de décision stratégique." },
        { id: 13, titre: "Anglais professionnel — Niveau B2",  categorie: "Langues",       niveau: "Intermédiaire", instructeurNom: "Laura Martin",   dureeMinutes: 300, publie: true,  urlVideo: "https://www.youtube.com/watch?v=4_MRFPRxjvg", description: "Perfectionnez votre anglais en contexte professionnel : emails, réunions, présentations et négociations business." },
        { id: 14, titre: "Français des affaires",              categorie: "Langues",       niveau: "Débutant",      instructeurNom: "Sophie Dumont",  dureeMinutes: 180, publie: true,  urlVideo: "", description: "Maîtrisez le français utilisé en milieu professionnel : correspondance, comptes-rendus et communication interculturelle." },
        { id: 15, titre: "Allemand pour le commerce",          categorie: "Langues",       niveau: "Débutant",      instructeurNom: "Klaus Müller",   dureeMinutes: 210, publie: true,  urlVideo: "", description: "Initiez-vous à l'allemand commercial : salutations, commandes, négociations simples et emails professionnels." },
        { id: 16, titre: "React Native — Applications mobiles", categorie: "Développement", niveau: "Intermédiaire", instructeurNom: "Mehdi Slimani",   dureeMinutes: 200, publie: true,  urlVideo: "https://www.youtube.com/watch?v=0-S5a0eXPoc", description: "Créez des applications iOS et Android avec React Native. Navigation, state management, accès caméra et notifications push." },
        { id: 17, titre: "Docker \& DevOps pour développeurs",  categorie: "Développement", niveau: "Intermédiaire", instructeurNom: "Omar Bejaoui",    dureeMinutes: 175, publie: true,  urlVideo: "https://www.youtube.com/watch?v=3c-iBn73dDE", description: "Conteneurisez vos applications avec Docker, orchestrez avec Docker Compose et déployez sur le cloud. CI/CD avec GitHub Actions." },
        { id: 18, titre: "TypeScript pour développeurs JS",     categorie: "Développement", niveau: "Intermédiaire", instructeurNom: "Wael Chaabane",   dureeMinutes: 130, publie: true,  urlVideo: "https://www.youtube.com/watch?v=BwuLxPH8IDs", description: "Adoptez TypeScript dans vos projets JavaScript. Types, interfaces, génériques et intégration avec React et Node.js." },
        { id: 19, titre: "Prompt Engineering \& IA générative", categorie: "Data",          niveau: "Débutant",      instructeurNom: "Amira Karray",    dureeMinutes: 90,  publie: true,  urlVideo: "https://www.youtube.com/watch?v=_ZvnD73m40o", description: "Apprenez à communiquer efficacement avec les IA comme ChatGPT et Claude. Techniques de prompting, cas métier et automatisation." },
        { id: 20, titre: "Excel avancé pour lanalyse RH",      categorie: "Management",    niveau: "Intermédiaire", instructeurNom: "Hanen Sfar",      dureeMinutes: 120, publie: true,  urlVideo: "", description: "Tableaux croisés dynamiques, formules avancées et dashboards RH avec Excel. Idéal pour les responsables RH et managers." },
        { id: 21, titre: "Communication non-violente (CNV)",    categorie: "Management",    niveau: "Débutant",      instructeurNom: "Leila Ghariani",  dureeMinutes: 85,  publie: true,  urlVideo: "", description: "Développez votre intelligence émotionnelle et améliorez vos relations professionnelles grâce aux techniques CNV." },
        { id: 22, titre: "Espagnol professionnel — Niveau A2",  categorie: "Langues",       niveau: "Débutant",      instructeurNom: "Maria Fernandez", dureeMinutes: 195, publie: true,  urlVideo: "", description: "Communiquez en espagnol en contexte professionnel. Vocabulaire business, emails formels et prise de parole en réunion." },
        { id: 23, titre: "Adobe Illustrator — Design vectoriel",categorie: "Design",        niveau: "Débutant",      instructeurNom: "Cyrine Hamdi",    dureeMinutes: 115, publie: true,  urlVideo: "https://www.youtube.com/watch?v=Ib8UBwu3yGA", description: "Créez logos, icônes et illustrations vectorielles avec Illustrator. Formes, couleurs, typographie et exportation." },
        { id: 24, titre: "Cybersécurité — Les fondamentaux",    categorie: "Développement", niveau: "Débutant",      instructeurNom: "Anis Bouguerba",  dureeMinutes: 160, publie: true,  urlVideo: "https://www.youtube.com/watch?v=hXSFdwIOfnE", description: "Protégez vos systèmes et données : mots de passe, phishing, HTTPS, pare-feu et bonnes pratiques de sécurité informatique." },
      ]);
    }
    finally { setCoursLoading(false); }
  }, []);

  // ✅ Charger candidatId depuis localStorage et depuis l'API
  useEffect(() => {
    const savedCandidatId = localStorage.getItem(`candidatId_${user.id}`);
    if (savedCandidatId) setCandidatId(parseInt(savedCandidatId));
    
    fetchOffres();
    fetchProfil();  // ← Ceci va mettre à jour candidatId
  }, [fetchOffres, fetchProfil, user?.id]);

  // Charger les candidatures ET visas APRÈS que candidatId soit disponible
  useEffect(() => {
    if (candidatId) {
      fetchMesCandidatures();
      fetchMesVisas(); // ✅ FIX : appeler fetchMesVisas avec le bon candidatId
    }
  }, [candidatId, fetchMesCandidatures, fetchMesVisas]);

  useEffect(() => {
    if (view !== "cours") return;
    fetchCours(); // fetch immédiat à l'ouverture
    const interval = setInterval(fetchCours, 15000); // refresh toutes les 15s
    return () => clearInterval(interval);
  }, [view, fetchCours]);

  // ── Polling notifications unread count ──
  useEffect(() => {
    if (!user?.id) return;
    let prevCount = null;
    const fetchUnread = async () => {
      try {
        const res = await api.get(`/notifications/${user.id}/count`);
        const newCount = res.data?.count ?? 0;
        // ✅ Toast quand une nouvelle notification arrive
        if (prevCount !== null && newCount > prevCount) {
          const diff = newCount - prevCount;
          // Récupérer la dernière notif pour pouvoir naviguer directement vers l'offre
          try {
            const resNotifs = await api.get(`/notifications/${user.id}`);
            const latest = (resNotifs.data || []).find(n => !n.lu && n.type === "NOUVELLE_OFFRE");
            if (latest?.lienId) {
              toast.info(`🔔 Nouvelle offre disponible : "${latest.titre.replace("Nouvelle offre : ", "")}"`, {
                autoClose: 6000,
                onClick: async () => {
                  try {
                    const resOffre = await api.get(`/offres/${latest.lienId}`);
                    setSelectedOffre(resOffre.data);
                    setView("detail");
                  } catch {
                    setView("offres");
                  }
                },
                style: { cursor: "pointer" },
              });
            } else {
              toast.info(`🔔 ${diff} nouvelle${diff > 1 ? "s" : ""} notification${diff > 1 ? "s" : ""} !`, {
                autoClose: 4000,
                onClick: () => setView("notifications"),
                style: { cursor: "pointer" },
              });
            }
          } catch {
            toast.info(`🔔 ${diff} nouvelle${diff > 1 ? "s" : ""} notification${diff > 1 ? "s" : ""} !`, {
              autoClose: 4000,
              onClick: () => setView("notifications"),
              style: { cursor: "pointer" },
            });
          }
        }
        prevCount = newCount;
        setUnreadCount(newCount);
      } catch { /* silencieux */ }
    };
    fetchUnread();
    // ✅ Polling toutes les 10s au lieu de 30s
    const timer = setInterval(fetchUnread, 10000);
    return () => clearInterval(timer);
  }, [user?.id]);

  // ── Handlers ──
  const handlePhotoChange = async e => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
    const fd = new FormData(); fd.append("file", file);
    try {
      await api.post(`/candidats/${user.id}/photo`, fd);
      toast.success("✅ Photo mise à jour !");
      setPhotoUrl(`http://localhost:8081/api/candidats/${user.id}/photo?t=${Date.now()}`);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data || err?.message || "Erreur upload photo";
      console.error("Photo upload error:", err?.response?.status, msg);
      toast.error(`Erreur upload photo: ${typeof msg === "string" ? msg : JSON.stringify(msg)}`);
    }
  };

  // ✅ MODIFIÉ: Utiliser candidatId au lieu de user.id
  const handlePostuler = async (e, cvFile, lettre) => {
    e.preventDefault();
    if (!cvFile) { toast.error("Veuillez uploader votre CV !"); return; }
    
    const realCandidatId = candidatId || localStorage.getItem(`candidatId_${user.id}`);
    if (!realCandidatId) {
      toast.error("Profil candidat incomplet. Veuillez d'abord compléter votre profil.");
      return;
    }
    
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("candidatId", realCandidatId);  // ← ICI le changement important !
      fd.append("offreId", selectedOffre.id);
      fd.append("cv", cvFile);
      if (lettre) fd.append("lettreMotivation", lettre);
      await api.post("/candidatures", fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Candidature envoyée !");
      setShowModal(false);
      // Recharger les candidatures après envoi
      fetchMesCandidatures();
    } catch (err) { 
      toast.error(err.response?.data?.error || "Erreur candidature");
    } finally { 
      setSubmitting(false); 
    }
  };

  const handleSaveProfil = async () => {
    try {
      const res = await api.put(`/candidats/${user.id}`, profilForm);
      const d = res.data || {};
      const p = { prenom: d.prenom || "", nom: d.nom || "", telephone: d.telephone || "", ville: d.ville || "", nationalite: d.nationalite || "", linkedin: d.linkedin || "" };
      localStorage.setItem(`profil_${user.id}`, JSON.stringify(p));
      setProfilForm(p); setEditMode(false);
      toast.success("✅ Profil mis à jour !");
    } catch { toast.error("Erreur mise à jour profil"); }
  };

  const handleVoirDocs = async visa => {
    setSelectedVisa(visa);
    try { const res = await api.get(`/visa/${visa.id}`); setVisaDocs(res.data.documents || []); } catch { setVisaDocs([]); }
    setShowDocsModal(true);
  };

  const handleVoirDetail = async visa => {
    setVisaDetail(visa);
    try { const res = await api.get(`/visa/${visa.id}`); setVisaDocs(res.data.documents || []); } catch { setVisaDocs([]); }
    setVisaSubView("detail");
  };

  const handleUploadDoc = async (docId, file) => {
    const visaActif = visaDetail || selectedVisa;

    // ✅ FIX BUG 3 — guard : docId undefined = le document n'a pas d'id en DB
    if (!docId) {
      toast.error("Erreur : document introuvable. Rechargez la page.");
      return;
    }

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("statut", "FOURNI");
      await api.put(`/visa/documents/${docId}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("✅ Document uploadé !");

      if (visaActif) {
        const res = await api.get(`/visa/${visaActif.id}`);
        const docsUpdated = res.data?.documents || [];
        setVisaDocs(docsUpdated);

        const tousFournis = docsUpdated.length > 0 &&
          docsUpdated.every(d => ["FOURNI", "VALIDE"].includes(d.statut));

        if (tousFournis) {
          try {
            await api.put(`/visa/${visaActif.id}/statut`, { statut: "SOUMIS" });
            toast.info("📨 Tous vos documents sont fournis ! Dossier marqué comme soumis.", { autoClose: 5000 });
          } catch { /* si endpoint absent, on continue */ }
        }

        if (visaDetail) handleVoirDetail(visaActif);
      }
    } catch (err) {
      // ✅ FIX BUG 3 — afficher le vrai message d'erreur du backend (plus de retry inutile)
      const msg = err?.response?.data?.error || err?.message || "Erreur upload document";
      toast.error(`Erreur : ${msg}`);
    }
  };

  const handleAddExtraDoc = async (visaId, nomDocument, file) => {
    try {
      const newDoc = await api.post(`/visa/${visaId}/documents`, {
        nomDocument,
        type: "SUPPLEMENTAIRE",
        statut: "MANQUANT",
      });
      const docId = newDoc.data?.id;
      if (!docId) throw new Error("ID document manquant");
      const fd = new FormData();
      fd.append("file", file);
      fd.append("statut", "FOURNI");
      await api.put(`/visa/documents/${docId}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("✅ Document supplémentaire ajouté !");
      // ✅ FIX : rafraîchir visaDocs directement pour ne pas fermer le modal
      const visaActif = visaDetail || selectedVisa;
      if (visaActif) {
        const res = await api.get(`/visa/${visaActif.id}`);
        setVisaDocs(res.data?.documents || []);
        if (visaDetail) handleVoirDetail(visaActif);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Erreur ajout document supplémentaire");
    }
  };

  const handleViewCoursFromMatch = (coursItem) => {
    if (coursItem) { setSelectedCours(coursItem); setShowCoursModal(true); }
    else setView("cours");
  };

  // ── Données calculées ──
  const offresFiltrees = offres.filter(o => {
    const ms = o.titre.toLowerCase().includes(search.toLowerCase()) || o.localisation.toLowerCase().includes(search.toLowerCase());
    const mc = filtreContrat === "Tous" || o.typeContrat === filtreContrat;
    return ms && mc;
  });

  const coursFiltres = cours.filter(c => {
    if (c.publie === false) return false;
    const matchSearch = c.titre.toLowerCase().includes(coursSearch.toLowerCase()) || (c.description || "").toLowerCase().includes(coursSearch.toLowerCase());
    const matchCat = filtreCategorie === "Tous" || c.categorie === filtreCategorie;
    return matchSearch && matchCat;
  });

  const prenomNom = [profilForm.prenom, profilForm.nom].filter(Boolean).join(" ");
  const nomAffiche = prenomNom || cachedNomComplet || user?.email || "";
  const initiales = nomAffiche && nomAffiche !== user?.email
    ? nomAffiche.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.[0]?.toUpperCase() || "?";
  const currentPhoto = photoPreview || photoUrl;

  const NAV_ITEMS = [
    { key: "offres", icon: <Briefcase size={18} />, label: t("candidat.nav_offres"), active: view === "offres" || view === "detail", badge: null },
    { key: "favoris", icon: <Heart size={18} />, label: t("candidat.nav_favoris"), badge: favoris.length > 0 ? favoris.length : null },
    { key: "candidatures", icon: <FileText size={18} />, label: t("candidat.nav_candidatures"), badge: mesCandidatures.length > 0 ? mesCandidatures.length : null },
    { key: "visas", icon: <Plane size={18} />, label: t("candidat.nav_visas"), badge: mesVisas.length > 0 ? mesVisas.length : null },
    { key: "cours", icon: <BookOpen size={18} />, label: t("candidat.nav_cours"), badge: null },
    { key: "ats", icon: <ScanSearch size={18} />, label: t("candidat.nav_ats"), badge: null },
    { key: "entretiens", icon: <CalendarCheck size={18} />, label: t("candidat.nav_entretiens"), badge: entretiens.length > 0 ? entretiens.length : null },
    { key: "notifications", icon: <Bell size={18} />, label: t("candidat.nav_notifications"), badge: null },
    { key: "parametres", icon: <Settings size={18} />, label: t("candidat.nav_parametres"), badge: null },
  ];

  return (
    <>
<div className="dc-root">

        {/* ── SIDEBAR ── */}
        <aside className="dc-sidebar">
          <div className="dc-brand">
            <div className="dc-brand-icon">{platformName[0]}</div>
            <span className="dc-brand-name">{platformName}</span>
          </div>
          <nav style={{ flex: 1 }}>
            {NAV_ITEMS.map(item => (
              <div key={item.key}
                className={`dc-nav ${item.active !== undefined ? (item.active ? "active" : "") : (view === item.key ? "active" : "")}`}
                onClick={() => { setView(item.key); if (item.key !== "visas") setVisaSubView("liste"); }}>
                {item.icon}
                {item.label}
                {item.badge && (
                  <span style={{ marginLeft: "auto", background: "var(--cyan)", color: "#060b13", borderRadius: 20, padding: "2px 8px", fontSize: 11, fontWeight: 800 }}>{item.badge}</span>
                )}
              </div>
            ))}

          </nav>
          <div className="dc-sidebar-bottom">
            <LanguageSwitcher variant="dark" />

            {/* ── Profil utilisateur ── */}
            <div
              onClick={() => setView("profil")}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "10px 12px", borderRadius: 12, cursor: "pointer",
                background: view === "profil" ? "rgba(242,140,40,0.12)" : "rgba(255,255,255,0.04)",
                border: view === "profil" ? "1px solid rgba(34,197,94,0.3)" : "1px solid rgba(255,255,255,0.06)",
                transition: "0.2s", marginBottom: 4,
              }}
            >
              <div style={{
                width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                background: currentPhoto ? "transparent" : "linear-gradient(135deg,#F28C28,#26c1c9)",
                display: "flex", alignItems: "center", justifyContent: "center",
                overflow: "hidden", fontSize: 13, fontWeight: 800, color: "#fff",
              }}>
                {currentPhoto
                  ? <img src={currentPhoto} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  : initiales
                }
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {nomAffiche || "Mon profil"}
                </div>
                <div style={{ fontSize: 11, color: "#64748b" }}>Voir le profil</div>
              </div>
            </div>

            {/* ── Déconnexion ── */}
            <div
              onClick={onLogout}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "10px 12px", borderRadius: 12, cursor: "pointer",
                background: "rgba(239,68,68,0.06)",
                border: "1px solid rgba(239,68,68,0.15)",
                transition: "background 0.2s, border 0.2s",
                marginBottom: 4,
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(239,68,68,0.14)"; e.currentTarget.style.border = "1px solid rgba(239,68,68,0.35)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(239,68,68,0.06)"; e.currentTarget.style.border = "1px solid rgba(239,68,68,0.15)"; }}
            >
              <div style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0, background: "rgba(239,68,68,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <LogOut size={16} color="#ef4444" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: "#ef4444" }}>Déconnexion</div>
                <div style={{ fontSize: 11, color: "#94a3b8" }}>Quitter la session</div>
              </div>
            </div>

          </div>
        </aside>

        <main className="dc-main">

          {/* ── VUE: OFFRES ── */}
          {view === "offres" && (
            <OffresList
              offres={offres}
              offresFilrees={offresFiltrees}
              mesCandidatures={mesCandidatures}
              loading={loading}
              search={search}
              setSearch={setSearch}
              filtreContrat={filtreContrat}
              setFiltreContrat={setFiltreContrat}
              dejaCandidature={dejaCandidature}
              userId={user?.id}
              nomAffiche={nomAffiche}
              unreadCount={unreadCount}
              onSelectOffre={o => { setSelectedOffre(o); setView("detail"); }}
              onOpenModal={o => { setSelectedOffre(o); setShowModal(true); }}
              setView={setView}
              favoris={favoris}
              onToggleFavori={toggleFavori}
              isFavori={isFavori}
            />
          )}

          {/* ── VUE: FAVORIS ── */}
          {view === "favoris" && (
            <FavorisView
              favoris={favoris}
              dejaCandidature={dejaCandidature}
              mesCandidatures={mesCandidatures}
              onSelectOffre={o => { setSelectedOffre(o); setView("detail"); }}
              onOpenModal={o => { setSelectedOffre(o); setShowModal(true); }}
              onToggleFavori={toggleFavori}
            />
          )}

          {/* ── VUE: DETAIL ── */}
          {view === "detail" && selectedOffre && (
            <OffreDetail
              offre={selectedOffre}
              offres={offres}
              dejaCandidature={dejaCandidature}
              nomAffiche={nomAffiche}
              onBack={() => setView("offres")}
              onOpenModal={() => setShowModal(true)}
              onViewCours={handleViewCoursFromMatch}
            />
          )}

          {/* ── VUE: CANDIDATURES ── */}
          {view === "candidatures" && (
            <MesCandidatures
              mesCandidatures={mesCandidatures}
              offres={offres}
              setView={setView}
              onVoirCv={c => { setCvViewUrl(`http://localhost:8081/api/candidatures/${c.id}/cv`); setCvNom(`cv_candidature_${c.id}.pdf`); setShowCvModal(true); }}
            />
          )}

          {/* ── VUE: VISAS ── */}
          {view === "visas" && (
            <div>
              {/* Sous-onglets — uniquement si pas en mode détail */}
              {visaSubView !== "detail" && (
                <div style={{ display: "flex", gap: 8, marginBottom: 28, background: "#fff", borderRadius: 16, border: "2px solid #f1f5f9", padding: "10px 14px" }}>
                  <button
                    onClick={() => setVisaSubView("liste")}
                    style={{ flex: 1, padding: "10px 16px", borderRadius: 12, border: "none", background: visaSubView === "liste" ? "linear-gradient(135deg,#26c1c9,#0891b2)" : "#f1f5f9", color: visaSubView === "liste" ? "#fff" : "#64748b", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "0.2s" }}>
                    ✈️ Mes visas {mesVisas.length > 0 && <span style={{ background: visaSubView === "liste" ? "rgba(255,255,255,0.3)" : "#e2e8f0", borderRadius: 20, padding: "1px 8px", fontSize: 11 }}>{mesVisas.length}</span>}
                  </button>
                  {/* ✅ FIX : bouton "Nouvelle demande" manquant */}
                  <button
                    onClick={() => setVisaSubView("demande")}
                    style={{ flex: 1, padding: "10px 16px", borderRadius: 12, border: "none", background: visaSubView === "demande" ? "linear-gradient(135deg,#26c1c9,#0891b2)" : "#f1f5f9", color: visaSubView === "demande" ? "#fff" : "#64748b", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "0.2s" }}>
                    📋 Nouvelle demande
                  </button>
                </div>
              )}

              {visaSubView === "liste" && (
                <VisasList
                  mesVisas={mesVisas}
                  handleVoirDocs={handleVoirDocs}
                  showDocsModal={showDocsModal}
                  setShowDocsModal={setShowDocsModal}
                  selectedVisa={selectedVisa}
                  visaDocs={visaDocs}
                  handleUploadDoc={handleUploadDoc}
                  handleAddExtraDoc={handleAddExtraDoc}
                  onVoirDetail={handleVoirDetail}
                />
              )}

              {/* ✅ FIX : formulaire demande visa jamais rendu avant */}
              {visaSubView === "demande" && (
                <VisaEntrepriseDemandeForm
                  candidatId={candidatId || user?.id}
                  onDemandeSubmitted={() => {
                    fetchMesVisas();
                    setVisaSubView("liste");
                  }}
                />
              )}

              {visaSubView === "detail" && visaDetail && (
                <VisaStatutDetail
                  visa={visaDetail}
                  visaDocs={visaDocs}
                  onBack={() => { setVisaSubView("liste"); setVisaDetail(null); }}
                  handleUploadDoc={async (docId, file) => {
                    await handleUploadDoc(docId, file);
                    handleVoirDetail(visaDetail);
                  }}
                />
              )}
            </div>
          )}

          {/* ── VUE: COURS ── */}
          {view === "cours" && (
            <CoursList
              cours={cours}
              coursLoading={coursLoading}
              coursFiltres={coursFiltres}
              filtreCategorie={filtreCategorie}
              setFiltreCategorie={setFiltreCategorie}
              coursSearch={coursSearch}
              setCoursSearch={setCoursSearch}
              selectedCours={selectedCours}
              setSelectedCours={setSelectedCours}
              showCoursModal={showCoursModal}
              setShowCoursModal={setShowCoursModal}
            />
          )}

          {/* ── VUE: PROFIL ── */}
          {view === "profil" && (
            <ProfilCandidat
              profilForm={profilForm}
              setProfilForm={setProfilForm}
              editMode={editMode}
              setEditMode={setEditMode}
              handleSaveProfil={handleSaveProfil}
              fetchProfil={fetchProfil}
              photoInputRef={photoInputRef}
              handlePhotoChange={handlePhotoChange}
              currentPhoto={currentPhoto}
              initiales={initiales}
              nomAffiche={nomAffiche}
              userEmail={user?.email}
            />
          )}

          {/* ── VUE: ENTRETIENS ── */}
          {view === "entretiens" && (
            <EntretienSection
              userId={user?.id}
              mesCandidatures={mesCandidatures}
              offres={offres}
              entretiens={entretiens}
              setEntretiens={setEntretiens}
            />
          )}

          {/* ── VUE: ATS ── */}
          {view === "ats" && (
            <CvAtsSection
              userId={user?.id}
              nomAffiche={nomAffiche}
              onViewCours={(cours) => {
                if (cours) { setSelectedCours(cours); setShowCoursModal(true); }
                else setView("cours");
              }}
            />
          )}

          {/* ── VUE: BLOG ── */}
          {view === "blog" && (
            <BlogCandidat />
          )}

          {/* ── VUE: PARAMETRES ── */}
          {view === "parametres" && (
            <ParametresCandidat user={user} onLogout={onLogout} />
          )}

          {/* ── VUE: NOTIFICATIONS ── */}
          {view === "notifications" && (
            <NotificationsView
              userId={user?.id}
              onNavigate={async (type, lienId) => {
                if (type === "DEMANDE_VISA") setView("visas");
                else if (type === "NOUVELLE_OFFRE") {
                  if (lienId) {
                    try {
                      const res = await api.get(`/offres/${lienId}`);
                      setSelectedOffre(res.data);
                      setView("detail");
                    } catch {
                      setView("offres");
                    }
                  } else {
                    setView("offres");
                  }
                }
                else if (type === "NOUVELLE_CANDIDATURE") setView("candidatures");
              }}
            />
          )}

        </main>
      </div>

      {/* ── MODAL POSTULER ── */}
      {showModal && selectedOffre && (
        <ModalPostuler
          offre={selectedOffre}
          profilNom={nomAffiche}
          onClose={() => setShowModal(false)}
          onSubmit={handlePostuler}
          submitting={submitting}
        />
      )}

      {/* ── MODAL CV ── */}
      {showCvModal && cvViewUrl && (
        <div className="dc-overlay" onClick={() => setShowCvModal(false)}>
          <div style={{ background: "#fff", width: 700, borderRadius: 24, padding: 28, maxHeight: "90vh", overflow: "hidden", display: "flex", flexDirection: "column" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>📄 Mon CV</h2>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={async () => {
                    try {
                      const token = localStorage.getItem("token");
                      const res = await fetch(cvViewUrl, {
                        headers: token ? { Authorization: token } : {}
                      });
                      if (!res.ok) throw new Error("Erreur téléchargement");
                      const blob = await res.blob();
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = cvNom || "cv.pdf";
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                    } catch (err) {
                      alert("Impossible de télécharger le CV : " + err.message);
                    }
                  }}
                  style={{ background: "#26c1c9", color: "#fff", padding: "8px 16px", borderRadius: 8, fontWeight: 700, fontSize: 12, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                >
                  ⬇ Télécharger
                </button>
                <a href={cvViewUrl} target="_blank" rel="noreferrer"
                  style={{ background: "var(--bg-dark)", color: "#fff", padding: "8px 16px", borderRadius: 8, fontWeight: 700, fontSize: 12, textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
                  ↗ Ouvrir
                </a>
                <button onClick={() => setShowCvModal(false)} style={{ border: "none", background: "#f1f5f9", padding: 8, borderRadius: 8, cursor: "pointer" }}><X size={18} /></button>
              </div>
            </div>
            <object
              data={cvViewUrl}
              type="application/pdf"
              className="dc-cv-viewer"
              style={{ flex: 1, minHeight: 500, borderRadius: 12, border: "1px solid #e2e8f0" }}
            >
              <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>
                <p style={{ fontSize: 16, marginBottom: 16 }}>📄 Votre navigateur ne peut pas afficher ce PDF directement.</p>
                <button
                  onClick={async () => {
                    try {
                      const token = localStorage.getItem("token");
                      const res = await fetch(cvViewUrl, {
                        headers: token ? { Authorization: token } : {}
                      });
                      if (!res.ok) throw new Error("Erreur");
                      const blob = await res.blob();
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = cvNom || "cv.pdf";
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                    } catch (err) {
                      alert("Erreur : " + err.message);
                    }
                  }}
                  style={{ background: "#26c1c9", color: "#fff", padding: "12px 24px", borderRadius: 10, fontWeight: 700, border: "none", cursor: "pointer", fontSize: 14 }}
                >
                  ⬇ Télécharger le CV
                </button>
              </div>
            </object>
          </div>
        </div>
      )}
      {/* ── MOBILE BOTTOM NAV ── */}
      <nav className="dc-mobile-nav">
        {[
          { key: "offres", icon: <Briefcase size={20} />, label: "Offres", active: view === "offres" || view === "detail" },
          { key: "candidatures", icon: <FileText size={20} />, label: "Candidatures", badge: mesCandidatures.length > 0 ? mesCandidatures.length : null },
          { key: "entretiens", icon: <CalendarCheck size={20} />, label: "Entretiens", badge: entretiens.length > 0 ? entretiens.length : null },
          { key: "notifications", icon: <Bell size={20} />, label: "Notifs", badge: null },
          { key: "profil", icon: null, label: "Profil", isPhoto: true },
        ].map(item => {
          if (item.isPhoto) {
            return (
              <div key="profil-mobile"
                className={`dc-mobile-nav-item${view === "profil" ? " active" : ""}`}
                onClick={() => setView("profil")}>
                <div style={{
                  width: 26, height: 26, borderRadius: 8,
                  background: currentPhoto ? "transparent" : "linear-gradient(135deg,#F28C28,#26c1c9)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  overflow: "hidden", fontSize: 11, fontWeight: 800, color: "#fff",
                  border: view === "profil" ? "2px solid #F28C28" : "2px solid transparent",
                }}>
                  {currentPhoto ? <img src={currentPhoto} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initiales}
                </div>
                <span className="dc-mobile-nav-label">Profil</span>
              </div>
            );
          }
          const isActive = item.active !== undefined ? item.active : view === item.key;
          return (
            <div key={item.key}
              className={`dc-mobile-nav-item${isActive ? " active" : ""}`}
              onClick={() => setView(item.key)}>
              <div style={{ position: "relative" }}>
                {item.icon}
                {item.badge && (
                  <span style={{
                    position: "absolute", top: -6, right: -8,
                    background: "#F28C28", color: "#fff",
                    borderRadius: "50%", width: 16, height: 16,
                    fontSize: 9, fontWeight: 800,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>{item.badge > 9 ? "9+" : item.badge}</span>
                )}
              </div>
              <span className="dc-mobile-nav-label">{item.label}</span>
            </div>
          );
        })}
      </nav>
    </>
  );
}