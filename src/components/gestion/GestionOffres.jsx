// ============================================================
// GestionOffres.jsx — FIXED: résout userId → entrepriseProfileId
// ============================================================
import React, { useState, useEffect, useCallback, useRef } from "react";
import api from "../../api/axiosConfig";
import { Briefcase, Users, TrendingUp, Building2, ShieldCheck, Upload, ArrowLeft, MapPin, Trash2, UserCheck, Eye, X, FileText, Plane, CheckCircle, XCircle, Clock, Plus, Minus, LogOut, Loader } from "lucide-react";import { toast } from "react-toastify";
import { useLanguage } from "../../context/LanguageContext";
import { useApp } from "../../context/AppContext";
import LanguageSwitcher from "../LanguageSwitcher";

import { getScoreColor, getScoreBg, getStatutBadge } from "./sharedGestion";
import OffresManagement from "./OffresManagement";
import CandidaturesList from "./CandidaturesList";
import CandidatDetailPage from "./CandidatDetailPage";
import Statistiques from "./Statistiques";
import ProfilEntreprise from "./ProfilEntreprise";

const GestionOffres = ({ onLogout }) => {
  const { t } = useLanguage();
  const { platformName } = useApp();

  const [view, setView] = useState("offres");
  const [offres, setOffres] = useState([]);
  const [allCandidatures, setAllCandidatures] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    titre: "", description: "", localisation: "", typeContrat: "CDI",
    salaireMin: "", salaireMax: "", dateExpiration: "", nombrePostes: 1
  });

  const [showCandModal, setShowCandModal] = useState(false);
  const [selectedCand, setSelectedCand] = useState(null);
  const [detailCandView, setDetailCandView] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedOffre, setSelectedOffre] = useState(null);
  const [openStatutId, setOpenStatutId] = useState(null);

  const [profilEdit, setProfilEdit] = useState(false);
  const [profilForm, setProfilForm] = useState({
    nomEntreprise: "", secteur: "", ville: "", telephone: "",
    adresse: "", siteWeb: "", responsableRH: ""
  });
  const [savingProfil, setSavingProfil] = useState(false);

  const [logoUrl, setLogoUrl] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const logoInputRef = useRef(null);

  const [showVisaModal, setShowVisaModal] = useState(false);
  const [candidatureAcceptee, setCandidatureAcceptee] = useState(null);
  const [visaForm, setVisaForm] = useState({ pays: "", typeVisa: "Visa Travail", dateDebut: "" });
  const [visaDocsRequis, setVisaDocsRequis] = useState([
    "Passeport valide", "Photo d'identité", "Extrait de naissance"
  ]);
  const [newDocName, setNewDocName] = useState("");
  const [submittingVisa, setSubmittingVisa] = useState(false);

  // Suivi documents visa (côté entreprise)
  const [showSuiviVisa, setShowSuiviVisa] = useState(false);
  const [suiviVisaData, setSuiviVisaData] = useState(null);
  const [suiviVisaDocs, setSuiviVisaDocs] = useState([]);
  const [loadingSuivi, setLoadingSuivi] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [filtreOffreId, setFiltreOffreId] = useState("tous");
  const [sortField, setSortField] = useState(null);
  const [sortDir, setSortDir] = useState("asc");
  const [openSortField, setOpenSortField] = useState(null);
  const [candNames, setCandNames] = useState({});

  // Stocker le vrai entreprise.id (PK de la table entreprise)
  const [entrepriseProfileId, setEntrepriseProfileId] = useState(null);

  const user = JSON.parse(localStorage.getItem("user"));

  // ── Fetch données ──
  const fetchData = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      const resOffres = await api.get(`/offres/entreprise/${user.id}`);
      setOffres(resOffres.data);

      try {
        const resE = await api.get(`/entreprises/${user.id}`);
        const d = resE.data || {};
        if (d.id) setEntrepriseProfileId(d.id);
        if (d.logoUrl) setLogoUrl(`http://localhost:8081/api/entreprises/${user.id}/logo/view?t=${Date.now()}`);
        setProfilForm({
          nomEntreprise: d.nomEntreprise || "",
          secteur: d.secteur || "",
          ville: d.ville || "",
          telephone: d.telephone || "",
          adresse: d.adresse || "",
          siteWeb: d.siteWeb || "",
          responsableRH: d.responsableRH || ""
        });
      } catch { }

      const allCands = [];
      await Promise.all(resOffres.data.map(async offre => {
        try {
          const res = await api.get(`/candidatures/entreprise/${offre.id}`);
          if (Array.isArray(res.data))
            res.data.forEach(c => allCands.push({ ...c, offreTitre: offre.titre, offreId: offre.id }));
        } catch { }
      }));
      setAllCandidatures(allCands);

      const names = {};
      allCands.forEach(c => {
        if (c.candidatId && (c.candidatPrenom || c.candidatNom || c.candidatEmail)) {
          names[c.candidatId] = {
            prenom: c.candidatPrenom || "",
            nom:    c.candidatNom    || "",
            email:  c.candidatEmail  || "",
          };
        }
      });
      if (Object.keys(names).length > 0) setCandNames(prev => ({ ...prev, ...names }));

    } catch (err) {
      console.error("fetchData error:", err?.message);
      if (!err?.response || (err.response.status !== 401 && err.response.status !== 403)) {
        toast.error("Erreur de chargement des données");
      }
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Fetch noms candidats (fallback) ──
  useEffect(() => {
    const fetchNames = async () => {
      const uniqueIds = [...new Set(allCandidatures.map(c => c.candidatId))];
      const toFetch = uniqueIds.filter(id => !candNames[id] || (!candNames[id].prenom && !candNames[id].nom));
      if (toFetch.length === 0) return;
      const results = {};
      await Promise.all(toFetch.map(async id => {
        try {
          const res = await api.get(`/candidats/by-id/${id}`);
          const d = res.data;
          results[id] = { prenom: d.prenom || "", nom: d.nom || "", email: d.email || "" };
        } catch {
          try {
            const res = await api.get(`/candidats/${id}`);
            const d = res.data;
            results[id] = { prenom: d.prenom || "", nom: d.nom || "", email: d.email || "" };
          } catch { results[id] = { prenom: "", nom: "", email: "" }; }
        }
      }));
      setCandNames(prev => ({ ...prev, ...results }));
    };
    if (allCandidatures.length > 0) fetchNames();
  }, [allCandidatures]);

  // ── Handlers ──
  const handleLogoChange = async e => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setLogoPreview(ev.target.result);
    reader.readAsDataURL(file);
    const fd = new FormData(); fd.append("file", file);
    try {
      await api.post(`/entreprises/${user.id}/logo`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Logo mis à jour !");
      setLogoUrl(`http://localhost:8081/api/entreprises/${user.id}/logo/view?t=${Date.now()}`);
    } catch { toast.error("Erreur upload logo"); }
  };

  const handleSaveProfil = async () => {
    setSavingProfil(true);
    try {
      await api.put(`/entreprises/${user.id}`, profilForm);
      toast.success("✅ Profil mis à jour !");
      setProfilEdit(false);
    } catch { toast.error("Erreur mise à jour profil"); }
    finally { setSavingProfil(false); }
  };

  const handleSubmit = async e => {
    e.preventDefault();
    try {
      const res = await api.post("/offres", { ...formData, entrepriseId: user.id, statut: "ouverte" });
      const offreId = res.data?.id;

      // ✅ Envoyer notification NOUVELLE_OFFRE à tous les candidats
      try {
        await api.post("/notifications/broadcast", {
          type: "NOUVELLE_OFFRE",
          titre: `Nouvelle offre : ${formData.titre}`,
          message: `${profilForm.nomEntreprise || "Une entreprise"} vient de publier une nouvelle offre d'emploi : "${formData.titre}" à ${formData.localisation}. Type de contrat : ${formData.typeContrat}. Postulez dès maintenant !`,
          lienId: offreId ?? null,
        });
      } catch {
        // Silencieux si l'endpoint broadcast n'existe pas encore
      }

      toast.success("Offre publiée !");
      setShowModal(false);
      setFormData({ titre: "", description: "", localisation: "", typeContrat: "CDI", salaireMin: "", salaireMax: "", dateExpiration: "", nombrePostes: 1 });
      fetchData();
    } catch { toast.error("Erreur publication"); }
  };

  const handleToggleStatut = async offre => {
    const nouveauStatut = offre.statut === "ouverte" ? "fermée" : "ouverte";
    try {
      await api.put(`/offres/${offre.id}`, { ...offre, statut: nouveauStatut });
      toast.info(`Offre marquée comme ${nouveauStatut}`);
      fetchData();
    } catch { toast.error("Erreur statut"); }
  };

  const handleDelete = async id => {
    if (!window.confirm("Supprimer cette offre ?")) return;
    try { await api.delete(`/offres/${id}`); fetchData(); toast.success("Offre supprimée"); }
    catch { toast.error("Erreur suppression"); }
  };

  const handleEditOffre = async (offre) => {
    try {
      await api.put(`/offres/${offre.id}`, offre);
      toast.success("✅ Offre mise à jour !");
      fetchData();
    } catch { toast.error("Erreur modification offre"); }
  };

  const handleUpdateStatutCand = async (candId, statut) => {
    try {
      await api.put(`/candidatures/${candId}/statut`, { statut });
      setOpenStatutId(null);
      if (statut === "ACCEPTEE") {
        const cand = allCandidatures.find(c => c.id === candId);
        setCandidatureAcceptee(cand);
        setShowCandModal(false);
        setShowVisaModal(true);
        toast.success("Candidature acceptée ! 🎉");
      } else {
        toast.info(statut === "REFUSEE" ? "Candidature refusée ❌" : "Statut mis à jour");
        setShowCandModal(false);
      }
      fetchData();
    } catch { toast.error("Erreur mise à jour statut"); }
  };

  const handleOpenCandDetail = async (cand, e) => {
    if (e) e.stopPropagation();
    setView("candidat-detail");
    setLoadingDetail(true);
    setDetailCandView(null);
    try {
      const res = await api.get(`/candidats/${cand.candidatId}`);
      setDetailCandView({
        ...res.data,
        email: cand.candidatEmail || res.data.email, // priorité à l'email de la candidature
        candidature: cand,
      });
    } catch { setDetailCandView({ candidature: cand }); }
    finally { setLoadingDetail(false); }
  };

  // ✅ FONCTION CORRIGÉE - Création de visa
  const handleCreerVisa = async e => {
    e.preventDefault();
    
    // Vérifier token avant de commencer
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Vous n'êtes pas connecté. Veuillez vous reconnecter.");
      setTimeout(() => {
        localStorage.clear();
        window.location.href = "/login";
      }, 2000);
      return;
    }
    
    if (!visaForm.pays.trim()) {
      toast.error("Veuillez saisir le pays de destination");
      return;
    }
    
    if (visaDocsRequis.length === 0) {
      toast.error("Veuillez ajouter au moins un document requis");
      return;
    }
    
    setSubmittingVisa(true);
    
    try {
      // Construire les documents requis
      const documentsObjets = visaDocsRequis.map(nom => ({
        nomDocument: typeof nom === "string" ? nom : nom.nomDocument,
        statut: "MANQUANT",
        type: "REQUIS",
      }));

      const payload = {
        pays: visaForm.pays,
        typeVisa: visaForm.typeVisa,
        dateDebut: visaForm.dateDebut || null,
        documentsRequis: visaDocsRequis,
        documents: documentsObjets,
      };

      console.log("📤 Envoi demande visa pour candidature:", candidatureAcceptee.id);
      console.log("📦 Payload:", payload);
      
      // Appel API
      const res = await api.post(`/candidatures/${candidatureAcceptee.id}/visa`, payload);
      
      console.log("✅ Réponse:", res.data);
      
      // Récupérer les infos du candidat pour notification
      const candidatEmail = candidatureAcceptee.candidatEmail || 
                           candNames[candidatureAcceptee.candidatId]?.email;
      const candidatPrenom = candidatureAcceptee.candidatPrenom || 
                            candNames[candidatureAcceptee.candidatId]?.prenom || "";
      const candidatNom = candidatureAcceptee.candidatNom || 
                         candNames[candidatureAcceptee.candidatId]?.nom || "";
      const nomComplet = [candidatPrenom, candidatNom].filter(Boolean).join(" ") || "Candidat";
      
      // Envoyer notification email au candidat
      if (candidatEmail) {
        try {
          await api.post("/notifications/send-email", {
            userId: candidatureAcceptee.candidatId,
            sujet: `✈️ Demande de visa initiée pour ${visaForm.pays}`,
            message: `Bonjour ${nomComplet},\n\nVotre employeur ${profilForm.nomEntreprise || "votre entreprise"} a initié une demande de visa ${visaForm.typeVisa} pour ${visaForm.pays}.\n\nConnectez-vous à votre espace candidat pour uploader vos documents requis.\n\nDocuments à fournir :\n- ${visaDocsRequis.join("\n- ")}\n\nCordialement,\nL'équipe RecruitPro`
          });
          console.log("📧 Email envoyé à:", candidatEmail);
        } catch (emailErr) {
          console.warn("Email non envoyé:", emailErr?.response?.data || emailErr.message);
        }
      }
      
      toast.success(`✅ Demande de visa créée pour ${nomComplet} !`);
      setShowVisaModal(false);
      setVisaForm({ pays: "", typeVisa: "Visa Travail", dateDebut: "" });
      setVisaDocsRequis(["Passeport valide", "Photo d'identité", "Extrait de naissance"]);
      setCandidatureAcceptee(null);
      
      // Rafraîchir les données
      fetchData();
      
    } catch (err) {
      console.error("❌ Erreur création visa:", err);
      console.error("Status:", err?.response?.status);
      console.error("Message:", err?.response?.data?.message || err?.response?.data?.error);
      
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        toast.error("Session expirée. Veuillez vous reconnecter.");
        setTimeout(() => {
          localStorage.clear();
          window.location.href = "/login";
        }, 2000);
      } else {
        const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || "Erreur création visa";
        toast.error(typeof msg === "string" ? msg : "Erreur création visa");
      }
    } finally {
      setSubmittingVisa(false);
    }
  };

  const handleSuiviVisa = async (candidature) => {
    setLoadingSuivi(true);
    setShowSuiviVisa(true);
    setSuiviVisaData(candidature);
    try {
      const res = await api.get(`/visa/candidature/${candidature.id}`);
      setSuiviVisaDocs(res.data?.documents || []);
    } catch { setSuiviVisaDocs([]); }
    finally { setLoadingSuivi(false); }
  };

  const handleValiderDoc = async (docId, statut) => {
    try {
      await api.put(`/visa/documents/${docId}/statut`, { statut });
      setSuiviVisaDocs(prev => prev.map(d => d.id === docId ? { ...d, statut } : d));
      toast.success(statut === "VALIDE" ? "✅ Document validé !" : "❌ Document refusé");
    } catch { toast.error("Erreur mise à jour document"); }
  };

  // ── Données calculées ──
  const currentLogo = logoPreview || logoUrl;
  const offresOuvertes = offres.filter(o => o.statut === "ouverte").length;
  const filteredOffres = offres.filter(o => o.titre.toLowerCase().includes(searchTerm.toLowerCase()));
  const filteredCandBase = allCandidatures.filter(c => {
    const ms = (c.offreTitre || "").toLowerCase().includes(searchTerm.toLowerCase());
    const mo = filtreOffreId === "tous" || String(c.offreId) === String(filtreOffreId);
    return ms && mo;
  });
  const statutOrderAsc = { ACCEPTEE: 0, EN_ATTENTE: 1, REFUSEE: 2 };
  const filteredCand = [...filteredCandBase].sort((a, b) => {
    if (!sortField) return 0;
    let va, vb;
    if (sortField === "date")         { va = new Date(a.dateEnvoi).getTime(); vb = new Date(b.dateEnvoi).getTime(); }
    else if (sortField === "score")   { va = a.score ?? -1; vb = b.score ?? -1; }
    else if (sortField === "statut")  { va = statutOrderAsc[a.statut] ?? 99; vb = statutOrderAsc[b.statut] ?? 99; }
    else if (sortField === "statut_refusee") {
      const ord = { REFUSEE: 0, EN_ATTENTE: 1, ACCEPTEE: 2 };
      va = ord[a.statut] ?? 99; vb = ord[b.statut] ?? 99;
    }
    if (va < vb) return sortDir === "asc" ? -1 : 1;
    if (va > vb) return sortDir === "asc" ? 1 : -1;
    return 0;
  });
  const nbAcceptees = allCandidatures.filter(c => c.statut === "ACCEPTEE").length;
  const nbRefusees  = allCandidatures.filter(c => c.statut === "REFUSEE").length;
  const nbAttente   = allCandidatures.filter(c => c.statut === "EN_ATTENTE").length;
  const tauxAccept  = allCandidatures.length > 0 ? Math.round((nbAcceptees / allCandidatures.length) * 100) : 0;
  const scoresMoy   = allCandidatures.filter(c => c.score != null);
  const scoreMoyen  = scoresMoy.length > 0 ? Math.round(scoresMoy.reduce((a, c) => a + c.score, 0) / scoresMoy.length) : null;

  const NAV = [
    { key: "offres",       icon: <Briefcase size={18} />, label: "Mes offres" },
    { key: "candidatures", icon: <Users size={18} />,     label: "Candidatures", badge: allCandidatures.length > 0 ? allCandidatures.length : null },
    { key: "statistiques", icon: <TrendingUp size={18} />,label: "Statistiques" },
    { key: "profil",       icon: <Building2 size={18} />, label: "Mon entreprise" },
  ];

  return (
    <>
<div className="go-root">

        {/* SIDEBAR */}
        <aside className="go-sidebar">
          <div className="go-brand">
            <div className="go-brand-icon">{platformName[0]}</div>
            <span className="go-brand-name">{platformName}</span>
          </div>
          <input ref={logoInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleLogoChange} />
          <div className="go-logo-zone" onClick={() => logoInputRef.current?.click()}>
            {currentLogo
              ? <img src={currentLogo} alt="Logo" style={{ width: 44, height: 44, borderRadius: 10, objectFit: "cover", border: "2px solid rgba(255,255,255,0.2)", flexShrink: 0 }} />
              : <div style={{ width: 44, height: 44, borderRadius: 10, background: "rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Building2 size={20} color="#64748b" /></div>}
            <div style={{ flex: 1 }}>
              <div style={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>{currentLogo ? "Changer le logo" : "Ajouter un logo"}</div>
              <div style={{ color: "#64748b", fontSize: 11 }}>PNG, JPG, WEBP</div>
            </div>
            <Upload size={14} color="#64748b" />
          </div>
          <nav style={{ flex: 1 }}>
            {NAV.map(item => (
              <div key={item.key}
                className={`go-nav-item ${(view === item.key || (item.key === "offres" && view === "offre-detail") || (item.key === "candidatures" && view === "candidat-detail")) ? "active" : ""}`}
                onClick={() => setView(item.key)}>
                {item.icon}<span>{item.label}</span>
                {item.badge && <span style={{ marginLeft: "auto", background: "var(--primary-cyan)", color: "#fff", borderRadius: 20, padding: "2px 8px", fontSize: 11, fontWeight: 800 }}>{item.badge}</span>}
              </div>
            ))}
          </nav>
          <div className="go-sidebar-bottom">
            <LanguageSwitcher variant="dark" />

            {/* Déconnexion */}
            <div
              onClick={onLogout}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "10px 12px", borderRadius: 12, cursor: "pointer",
                background: "rgba(239,68,68,0.06)",
                border: "1px solid rgba(239,68,68,0.15)",
                transition: "background 0.2s, border 0.2s",
                marginTop: 8,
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

        <main className="go-main">

          {/* OFFRES */}
          {view === "offres" && (
            <OffresManagement
              offres={offres}
              allCandidatures={allCandidatures}
              loading={loading}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              filteredOffres={filteredOffres}
              currentLogo={currentLogo}
              profilForm={profilForm}
              userEmail={user?.email}
              showModal={showModal}
              setShowModal={setShowModal}
              formData={formData}
              setFormData={setFormData}
              handleSubmit={handleSubmit}
              handleToggleStatut={handleToggleStatut}
              handleDelete={handleDelete}
              onEditOffre={handleEditOffre}
              onSelectOffre={o => { setSelectedOffre(o); setView("offre-detail"); }}
              offresOuvertes={offresOuvertes}
            />
          )}

          {/* OFFRE DETAIL */}
          {view === "offre-detail" && selectedOffre && (() => {
            const offreCands = allCandidatures.filter(c => String(c.offreId) === String(selectedOffre.id));
            const nbAcc = offreCands.filter(c => c.statut === "ACCEPTEE").length;
            const scoresMini = offreCands.filter(c => c.score != null);
            const scoreMini = scoresMini.length > 0 ? Math.round(scoresMini.reduce((a, c) => a + c.score, 0) / scoresMini.length) : null;
            const getCandName = c => {
              const fromEnriched = [c.candidatPrenom, c.candidatNom].filter(Boolean).join(" ");
              if (fromEnriched) return fromEnriched;
              const d = candNames[c.candidatId];
              if (!d) return `Candidat #${c.candidatId}`;
              return [d.prenom, d.nom].filter(Boolean).join(" ") || d.email || `Candidat #${c.candidatId}`;
            };
            return (
              <>
                <header className="go-header" style={{ marginBottom: 24 }}>
                  <button className="go-back-btn" onClick={() => setView("offres")}><ArrowLeft size={16} /> Retour aux offres</button>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={() => handleToggleStatut(selectedOffre)}
                      style={{ padding: "10px 20px", background: selectedOffre.statut === "ouverte" ? "#fee2e2" : "#f0fdf4", color: selectedOffre.statut === "ouverte" ? "#dc2626" : "#d97820", border: `2px solid ${selectedOffre.statut === "ouverte" ? "#fecaca" : "#bbf7d0"}`, borderRadius: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>
                      {selectedOffre.statut === "ouverte" ? "Fermer l'offre" : "Rouvrir l'offre"}
                    </button>
                    <button onClick={() => { if (window.confirm("Supprimer cette offre ?")) { handleDelete(selectedOffre.id); setView("offres"); } }}
                      style={{ padding: "10px 16px", background: "#fee2e2", color: "#dc2626", border: "2px solid #fecaca", borderRadius: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                      <Trash2 size={15} /> Supprimer
                    </button>
                  </div>
                </header>
                <div className="go-offre-detail-hero">
                  <div style={{ position: "relative", zIndex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
                      {currentLogo ? <img src={currentLogo} alt="logo" style={{ width: 56, height: 56, borderRadius: 14, objectFit: "cover", border: "2px solid rgba(255,255,255,0.2)" }} /> : <div style={{ width: 56, height: 56, borderRadius: 14, background: "rgba(20,184,166,0.15)", border: "2px solid rgba(20,184,166,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}><Building2 size={24} color="#14b8a6" /></div>}
                      <div>
                        <div className="go-offre-detail-title">{selectedOffre.titre}</div>
                        <div className="go-offre-detail-company">🏢 {profilForm.nomEntreprise || user?.email}</div>
                      </div>
                    </div>
                    <div className="go-offre-detail-tags">
                      <span className="go-offre-detail-tag"><MapPin size={12} />{selectedOffre.localisation}</span>
                      <span className="go-offre-detail-tag">📋 {selectedOffre.typeContrat}</span>
                      {selectedOffre.salaireMin && selectedOffre.salaireMax && <span className="go-offre-detail-tag">💰 {selectedOffre.salaireMin} – {selectedOffre.salaireMax} {selectedOffre.devise||"TND"}</span>}
                      {selectedOffre.nombrePostes && <span className="go-offre-detail-tag"><UserCheck size={12} />{selectedOffre.nombrePostes} poste(s)</span>}
                      <span style={{ padding: "6px 14px", borderRadius: 8, fontSize: 12, fontWeight: 800, background: selectedOffre.statut === "ouverte" ? "rgba(20,184,166,0.2)" : "rgba(239,68,68,0.2)", color: selectedOffre.statut === "ouverte" ? "#14b8a6" : "#ef4444", border: `1px solid ${selectedOffre.statut === "ouverte" ? "rgba(20,184,166,0.4)" : "rgba(239,68,68,0.4)"}` }}>
                        {selectedOffre.statut === "ouverte" ? "✅ OUVERTE" : "🔒 FERMÉE"}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="go-offre-stat-row">
                  <div className="go-offre-stat-mini"><div className="go-offre-stat-mini-val" style={{ color: "#0f172a" }}>{offreCands.length}</div><div className="go-offre-stat-mini-label">Candidatures</div></div>
                  <div className="go-offre-stat-mini"><div className="go-offre-stat-mini-val" style={{ color: "#d97820" }}>{nbAcc}</div><div className="go-offre-stat-mini-label">Acceptées</div></div>
                  <div className="go-offre-stat-mini"><div className="go-offre-stat-mini-val" style={{ color: scoreMini != null ? getScoreColor(scoreMini) : "#94a3b8" }}>{scoreMini != null ? `${scoreMini}%` : "—"}</div><div className="go-offre-stat-mini-label">Score moyen IA</div></div>
                </div>
                <div className="go-offre-desc-card"><h3>Description du poste</h3><p className="go-offre-desc-body">{selectedOffre.description || "Aucune description fournie."}</p></div>
                <div className="go-offre-cands-section">
                  <div className="go-offre-cands-header">
                    <span className="go-offre-cands-title">👥 Candidats ({offreCands.length})</span>
                    <button onClick={() => setView("candidatures")} style={{ border: "none", background: "rgba(20,184,166,0.1)", color: "#14b8a6", cursor: "pointer", padding: "7px 14px", borderRadius: 8, fontWeight: 700, fontSize: 12, fontFamily: "inherit" }}>Voir tout →</button>
                  </div>
                  {offreCands.length === 0
                    ? <div style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>Aucune candidature</div>
                    : <table className="go-table">
                      <thead><tr><th>Candidat</th><th>Date</th><th>Score IA</th><th>Statut</th><th style={{ textAlign: "right" }}>Action</th></tr></thead>
                      <tbody>
                        {offreCands.map(c => (
                          <tr key={c.id}>
                            <td><div style={{ fontWeight: 700 }}>{getCandName(c)}</div></td>
                            <td style={{ color: "#64748b", fontSize: 13 }}>{new Date(c.dateEnvoi).toLocaleDateString("fr-FR")}</td>
                            <td>{c.score != null ? <span style={{ fontWeight: 800, color: getScoreColor(c.score) }}>{Math.round(c.score)}%</span> : <span style={{ color: "#94a3b8" }}>—</span>}</td>
                            <td>{getStatutBadge(c.statut)}</td>
                            <td style={{ textAlign: "right" }}>
                              <button onClick={e => handleOpenCandDetail(c, e)} style={{ border: "none", background: "#f0fdf4", color: "#d97820", cursor: "pointer", padding: "8px 14px", borderRadius: 8, fontWeight: 700, fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}>
                                <Eye size={14} /> Voir
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>}
                </div>
              </>
            );
          })()}

          {/* CANDIDATURES */}
          {view === "candidatures" && (
            <CandidaturesList
              offres={offres}
              filteredCand={filteredCand}
              allCandidatures={allCandidatures}
              candNames={candNames}
              loading={loading}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              filtreOffreId={filtreOffreId}
              setFiltreOffreId={setFiltreOffreId}
              sortField={sortField}
              setSortField={setSortField}
              sortDir={sortDir}
              setSortDir={setSortDir}
              openSortField={openSortField}
              setOpenSortField={setOpenSortField}
              openStatutId={openStatutId}
              setOpenStatutId={setOpenStatutId}
              onOpenDetail={c => handleOpenCandDetail(c, { stopPropagation: () => {} })}
              handleUpdateStatutCand={handleUpdateStatutCand}
              onSuiviVisa={handleSuiviVisa}
            />
          )}

          {/* CANDIDAT DETAIL */}
          {view === "candidat-detail" && (
            <CandidatDetailPage
              detailCandView={detailCandView}
              loadingDetail={loadingDetail}
              onBack={() => setView("candidatures")}
              handleUpdateStatutCand={handleUpdateStatutCand}
            />
          )}

          {/* STATISTIQUES */}
          {view === "statistiques" && (
            <Statistiques
              allCandidatures={allCandidatures}
              offres={offres}
              nbAcceptees={nbAcceptees}
              nbRefusees={nbRefusees}
              nbAttente={nbAttente}
              tauxAccept={tauxAccept}
              scoreMoyen={scoreMoyen}
            />
          )}

          {/* PROFIL */}
          {view === "profil" && (
            <ProfilEntreprise
              profilForm={profilForm}
              setProfilForm={setProfilForm}
              profilEdit={profilEdit}
              setProfilEdit={setProfilEdit}
              savingProfil={savingProfil}
              handleSaveProfil={handleSaveProfil}
              currentLogo={currentLogo}
              logoInputRef={logoInputRef}
              userEmail={user?.email}
            />
          )}

        </main>
      </div>

      {/* MODAL VISA - CORRIGÉE */}
      {showVisaModal && candidatureAcceptee && (
        <div className="go-overlay" onClick={() => setShowVisaModal(false)}>
          <div className="go-modal" style={{ maxWidth: 560, maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <div style={{ fontSize: 48, marginBottom: 8 }}>✈️</div>
              <h2 className="go-modal-title" style={{ textAlign: "center", marginBottom: 6 }}>Créer demande de visa</h2>
              <p style={{ color: "#64748b", fontSize: 14 }}>
                {(() => {
                  const fromEnriched = [candidatureAcceptee.candidatPrenom, candidatureAcceptee.candidatNom].filter(Boolean).join(" ");
                  if (fromEnriched) return fromEnriched;
                  const d = candNames[candidatureAcceptee.candidatId];
                  const full = d ? [d.prenom, d.nom].filter(Boolean).join(" ") : "";
                  return full || `Candidat #${candidatureAcceptee.candidatId}`;
                })()}
                {" · "}{candidatureAcceptee.offreTitre}
              </p>
            </div>

            <form onSubmit={handleCreerVisa}>
              {/* Infos visa */}
              <div className="go-field">
                <label>Pays de destination *</label>
                <input 
                  required 
                  placeholder="ex: France, Canada..." 
                  value={visaForm.pays} 
                  onChange={e => setVisaForm({ ...visaForm, pays: e.target.value })} 
                />
              </div>
              
              <div className="go-field">
                <label>Type de visa</label>
                <select value={visaForm.typeVisa} onChange={e => setVisaForm({ ...visaForm, typeVisa: e.target.value })}>
                  <option>Visa Travail</option>
                  <option>Visa Étudiant</option>
                  <option>Visa Affaires</option>
                  <option>Visa Touriste</option>
                </select>
              </div>
              
              <div className="go-field">
                <label>Date de début souhaitée (optionnel)</label>
                <input type="date" value={visaForm.dateDebut} onChange={e => setVisaForm({ ...visaForm, dateDebut: e.target.value })} />
              </div>

              {/* Documents requis */}
              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>
                  📄 Documents requis du candidat *
                </div>
                <div style={{ background: "#f8fafc", borderRadius: 12, padding: 14, border: "1px solid #e2e8f0", marginBottom: 12 }}>
                  {visaDocsRequis.map((doc, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderBottom: i < visaDocsRequis.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>📎 {doc}</span>
                      <button type="button" onClick={() => setVisaDocsRequis(prev => prev.filter((_, j) => j !== i))}
                        style={{ background: "#fee2e2", border: "none", borderRadius: 7, padding: "4px 8px", cursor: "pointer", color: "#dc2626", fontWeight: 700, fontSize: 11 }}>
                        <Minus size={12} />
                      </button>
                    </div>
                  ))}
                  {visaDocsRequis.length === 0 && <p style={{ color: "#94a3b8", fontSize: 13, textAlign: "center", margin: 0 }}>⚠️ Ajoutez au moins un document</p>}
                </div>
                
                {/* Ajouter un document */}
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    value={newDocName}
                    onChange={e => setNewDocName(e.target.value)}
                    placeholder="ex: Attestation de travail, Relevé bancaire..."
                    style={{ flex: 1, padding: "9px 12px", borderRadius: 9, border: "1.5px solid #e2e8f0", fontSize: 13, fontFamily: "inherit", outline: "none" }}
                    onKeyDown={e => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (newDocName.trim()) { setVisaDocsRequis(prev => [...prev, newDocName.trim()]); setNewDocName(""); }
                      }
                    }}
                  />
                  <button type="button"
                    onClick={() => { if (newDocName.trim()) { setVisaDocsRequis(prev => [...prev, newDocName.trim()]); setNewDocName(""); } }}
                    style={{ background: "#F28C28", color: "#fff", border: "none", borderRadius: 9, padding: "9px 14px", cursor: "pointer", fontWeight: 700, display: "flex", alignItems: "center", gap: 5 }}>
                    <Plus size={15} /> Ajouter
                  </button>
                </div>
              </div>

              <div style={{ background: "#f0fdf4", borderRadius: 12, padding: "12px 16px", margin: "20px 0 8px", border: "1px solid #bbf7d0" }}>
                <p style={{ fontSize: 13, color: "#d97820", margin: 0, lineHeight: 1.8 }}>
                  ✅ Le candidat sera notifié automatiquement par email<br />
                  📄 Il pourra uploader ses documents depuis son dashboard<br />
                  👁 Vous pourrez suivre et valider chaque document
                </p>
              </div>

              <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
                <button type="submit" disabled={submittingVisa || visaDocsRequis.length === 0}
                  style={{ flex: 1, padding: "13px", borderRadius: 12, background: (submittingVisa || visaDocsRequis.length === 0) ? "#94a3b8" : "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", fontWeight: 700, fontSize: 14, border: "none", cursor: (submittingVisa || visaDocsRequis.length === 0) ? "not-allowed" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                  {submittingVisa ? <><Loader size={16} className="spin" /> Création...</> : <><Plane size={15} /> Créer la demande</>}
                </button>
                <button type="button" onClick={() => setShowVisaModal(false)} style={{ padding: "12px 20px", borderRadius: 12, border: "2px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600, color: "#64748b", fontFamily: "inherit" }}>Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SUIVI DOCUMENTS VISA */}
      {showSuiviVisa && (
        <div className="go-overlay" onClick={() => setShowSuiviVisa(false)}>
          <div className="go-modal" style={{ maxWidth: 560, maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h2 className="go-modal-title" style={{ margin: 0 }}>📋 Suivi documents visa</h2>
                {suiviVisaData && <p style={{ color: "#64748b", fontSize: 13, margin: "4px 0 0" }}>{suiviVisaData.offreTitre}</p>}
              </div>
              <button onClick={() => setShowSuiviVisa(false)} style={{ border: "none", background: "#f1f5f9", borderRadius: 9, width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={16} /></button>
            </div>

            {loadingSuivi ? (
              <div style={{ textAlign: "center", padding: 40, color: "#94a3b8" }}>Chargement...</div>
            ) : suiviVisaDocs.length === 0 ? (
              <div style={{ textAlign: "center", padding: 40, color: "#94a3b8" }}>
                <FileText size={36} style={{ opacity: 0.3, marginBottom: 12 }} />
                <p style={{ fontWeight: 600 }}>Aucun document soumis pour l'instant</p>
                <p style={{ fontSize: 13, marginTop: 4 }}>Le candidat n'a pas encore uploadé ses documents</p>
              </div>
            ) : (
              <>
                {/* Barre progression */}
                {(() => {
                  const valides = suiviVisaDocs.filter(d => d.statut === "VALIDE").length;
                  const pct = Math.round((valides / suiviVisaDocs.length) * 100);
                  return (
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                        <span>Documents validés</span>
                        <span style={{ color: pct === 100 ? "#d97820" : "#d97706" }}>{valides}/{suiviVisaDocs.length} ({pct}%)</span>
                      </div>
                      <div style={{ height: 8, background: "#f1f5f9", borderRadius: 99 }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? "#F28C28" : "#f59e0b", borderRadius: 99 }} />
                      </div>
                    </div>
                  );
                })()}

                {/* Liste documents */}
                {suiviVisaDocs.map(doc => (
                  <div key={doc.id} style={{ background: "#f8fafc", borderRadius: 12, padding: "14px 16px", marginBottom: 10, border: `1.5px solid ${doc.statut === "VALIDE" ? "#bbf7d0" : doc.statut === "REFUSE" ? "#fecaca" : doc.statut === "FOURNI" ? "#bfdbfe" : "#e2e8f0"}` }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, color: "#1e293b" }}>{doc.nomDocument}</div>
                        <div style={{ fontSize: 12, marginTop: 4 }}>
                          {doc.statut === "VALIDE" && <span style={{ color: "#d97820", fontWeight: 700 }}>✅ Validé</span>}
                          {doc.statut === "REFUSE" && <span style={{ color: "#dc2626", fontWeight: 700 }}>❌ Refusé</span>}
                          {doc.statut === "FOURNI" && <span style={{ color: "#2563eb", fontWeight: 700 }}>📨 Fourni — en attente de validation</span>}
                          {doc.statut === "MANQUANT" && <span style={{ color: "#d97706", fontWeight: 700 }}>⏳ En attente</span>}
                        </div>
                      </div>
                      {doc.statut === "FOURNI" && (
                        <div style={{ display: "flex", gap: 7, flexShrink: 0 }}>
                          <button onClick={() => handleValiderDoc(doc.id, "VALIDE")}
                            style={{ background: "#f0fdf4", color: "#d97820", border: "1.5px solid #bbf7d0", borderRadius: 8, padding: "7px 12px", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>
                            <CheckCircle size={13} /> Valider
                          </button>
                          <button onClick={() => handleValiderDoc(doc.id, "REFUSE")}
                            style={{ background: "#fef2f2", color: "#dc2626", border: "1.5px solid #fecaca", borderRadius: 8, padding: "7px 12px", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>
                            <XCircle size={13} /> Refuser
                          </button>
                        </div>
                      )}
                      {doc.statut === "VALIDE" && <CheckCircle size={20} color="#d97820" />}
                      {doc.statut === "REFUSE" && <XCircle size={20} color="#dc2626" />}
                      {doc.statut === "MANQUANT" && <Clock size={20} color="#d97706" />}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default GestionOffres;