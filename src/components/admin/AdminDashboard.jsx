import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Building2, Users, LogOut, ShieldCheck, BarChart2, Settings, Edit, X, BookOpen, GraduationCap, Plane } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useApp } from "../../context/AppContext";
import LanguageSwitcher from "../LanguageSwitcher";
import NotificationBell from "../NotificationBell";
import { API } from "./adminStyles";
import EntreprisesPage   from "./EntreprisesPage";
import CandidatsPage     from "./CandidatsPage";
import StatistiquesPage  from "./StatistiquesPage";
import ParametresPage    from "./ParametresPage";
import BlogPage          from "./BlogPage";
import AdminCoursPage    from "./AdminCoursPage";
import { EntrepriseDetailModal, CandidatDetailModal } from "./AdminModals";
import AdminVisaEntreprisePage from "./AdminVisaEntreprisePage";

// ══════════════════════════════════════════════════════════════
// AdminDashboard — orchestrateur principal
// ══════════════════════════════════════════════════════════════
function AdminDashboard({ onLogout }) {
  const { t } = useLanguage();
  const { platformName, updatePlatformName } = useApp();

  // ── Données globales ──
  const [entreprises,  setEntreprises]  = useState([]);
  const [candidats,    setCandidats]    = useState([]);
  const [stats,        setStats]        = useState(null);
  const [maxOffres,    setMaxOffres]    = useState(20);

  // ── Navigation ──
  const [activeNav, setActiveNav] = useState("entreprises");

  // ── Filtres / recherche entreprises ──
  const [searchEntreprises, setSearchEntreprises] = useState("");
  const [filterStatus,      setFilterStatus]      = useState("all");
  const [entPage,           setEntPage]           = useState(1);

  // ── Filtres / recherche candidats ──
  const [searchCandidats, setSearchCandidats] = useState("");
  const [candPage,        setCandPage]        = useState(1);

  // ── Modals ──
  const [detailEntId,  setDetailEntId]  = useState(null);
  const [detailCandId, setDetailCandId] = useState(null);
  const [editEnt,      setEditEnt]      = useState(null);

  const token = () => localStorage.getItem("token");

  // ── Chargement initial ──
  useEffect(() => { fetchAll(); }, []);

  // ── Reset pagination ──
  useEffect(() => { setEntPage(1); },  [searchEntreprises, filterStatus]);
  useEffect(() => { setCandPage(1); }, [searchCandidats, activeNav]);

  const fetchAll = () => { fetchParametres(); fetchEntreprises(); fetchCandidats(); fetchStats(); };

  // ── Chargement paramètres (nom plateforme + max offres) ──
  const fetchParametres = async () => {
    try {
      const r = await axios.get(`${API}/admin/parametres`, { headers: { Authorization: token() } });
      const params = r.data;
      const nomP = params.find(p => p.cle === "NOM_PLATEFORME");
      const maxO = params.find(p => p.cle === "MAX_OFFRES_PAR_ENTREPRISE");
      if (nomP?.valeur) updatePlatformName(nomP.valeur);
      if (maxO?.valeur) setMaxOffres(parseInt(maxO.valeur, 10) || 20);
    } catch { /* silencieux — pas critique */ }
  };

  const fetchEntreprises = async () => {
    try {
      const r = await axios.get(`${API}/admin/all`, { headers:{ Authorization:token() } });
      const liste = r.data;

      // ── Enrichir : calculer nombreOffres + nombreCandidatures si le backend les retourne à 0 ──
      const listeEnrichie = await Promise.all(
        liste.map(async (ent) => {
          if ((ent.nombreOffres ?? 0) > 0 || (ent.nombreCandidatures ?? 0) > 0) return ent;
          try {
            const rOffres = await axios.get(`${API}/offres/entreprise/${ent.id}`, { headers:{ Authorization:token() } });
            const offres = rOffres.data || [];
            const candCounts = await Promise.all(
              offres.map(async (o) => {
                try {
                  const rC = await axios.get(`${API}/candidatures/entreprise/${o.id}`, { headers:{ Authorization:token() } });
                  return (rC.data || []).length;
                } catch { return 0; }
              })
            );
            const totalCandidatures = candCounts.reduce((s, n) => s + n, 0);
            return { ...ent, nombreOffres: offres.length, nombreCandidatures: totalCandidatures };
          } catch {
            return ent;
          }
        })
      );

      setEntreprises(listeEnrichie);

      // ── Auto-désactivation : entreprise qui dépasse le quota d'offres ──
      const currentMax = maxOffres;
      const aDesactiver = listeEnrichie.filter(e => e.validated && (e.nombreOffres ?? 0) > currentMax);
      for (const ent of aDesactiver) {
        try {
          await axios.put(`${API}/admin/update/${ent.id}`, { ...ent, validated: false }, { headers:{ Authorization:token() } });
          toast.warn(`⚠️ ${ent.nomEntreprise || ent.email} désactivée — quota de ${currentMax} offres dépassé`, { autoClose: 6000 });
        } catch { /* ignore */ }
      }
      if (aDesactiver.length > 0) {
        const r2 = await axios.get(`${API}/admin/all`, { headers:{ Authorization:token() } });
        setEntreprises(r2.data);
      }
    } catch { toast.error("Erreur chargement entreprises"); }
  };

  const fetchCandidats = async () => {
    try { const r = await axios.get(`${API}/admin/candidats`, { headers:{ Authorization:token() } }); setCandidats(r.data); }
    catch { toast.error("Erreur chargement candidats"); }
  };

  const fetchStats = async () => {
    try { const r = await axios.get(`${API}/admin/stats`, { headers:{ Authorization:token() } }); setStats(r.data); }
    catch { toast.error("Erreur chargement statistiques"); }
  };

  // ── Actions entreprises ──
  const handleValidate = async (entreprise) => {
    try {
      if (!entreprise.validated)
        await axios.put(`${API}/admin/validate/${entreprise.id}`, {}, { headers:{ Authorization:token() } });
      else
        await axios.put(`${API}/admin/update/${entreprise.id}`, { ...entreprise, validated:false }, { headers:{ Authorization:token() } });
      toast.success(entreprise.validated ? "Compte suspendu" : "Compte validé ✓");
      fetchEntreprises();
    } catch { toast.error("Action échouée"); }
  };

  const handleDelete = async (id, type) => {
    if (!window.confirm("Confirmer la suppression ?")) return;
    try {
      await axios.delete(`${API}/admin/delete/${id}`, { headers:{ Authorization:token() } });
      toast.success("Supprimé avec succès");
      type === "candidat" ? fetchCandidats() : fetchEntreprises();
    } catch { toast.error("Erreur suppression"); }
  };

  const handleUpdateEntreprise = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API}/admin/update/${editEnt.id}`, editEnt, { headers:{ Authorization:token() } });
      toast.success("Modifié ✓");
      setEditEnt(null);
      fetchEntreprises();
    } catch { toast.error("Erreur modification"); }
  };

  const nav = (id) => { setActiveNav(id); setSearchEntreprises(""); setSearchCandidats(""); setFilterStatus("all"); };
  const pendingCount = entreprises.filter(e => !e.validated).length;

  // Get userId for notification bell
  const currentUserId = JSON.parse(localStorage.getItem("user") || "{}").id;

  return (
    <>
      <div className="ad-root">
        {/* ── SIDEBAR (unchanged except removing NotificationBell) ── */}
        <aside className="ad-sidebar">
          <div className="ad-brand">
            <div className="ad-brand-icon"><ShieldCheck size={18}/></div>
            <span className="ad-brand-name">{platformName}</span>
          </div>

          <nav className="ad-nav">
            <div className="ad-nav-section">Navigation</div>

            <div className={`ad-nav-item ${activeNav==="entreprises"?"active":""}`} onClick={() => nav("entreprises")}>
              <Building2 size={17}/><span>Entreprises</span>
              {pendingCount > 0 && <span className="ad-nav-badge warn">{pendingCount}</span>}
            </div>

            <div className={`ad-nav-item ${activeNav==="candidats"?"active":""}`} onClick={() => nav("candidats")}>
              <Users size={17}/><span>Candidats</span>
              <span className="ad-nav-badge" style={{ background:"rgba(255,255,255,0.1)", color:"#94a3b8" }}>{candidats.length}</span>
            </div>

            <div className={`ad-nav-item ${activeNav==="statistiques"?"active":""}`} onClick={() => nav("statistiques")}>
              <BarChart2 size={17}/><span>Statistiques</span>
            </div>

            <div className={`ad-nav-item ${activeNav==="blog"?"active":""}`} onClick={() => nav("blog")}>
              <BookOpen size={17}/><span>Blog & Conseils</span>
            </div>
            <div className={`ad-nav-item ${activeNav==="cours"?"active":""}`} onClick={() => nav("cours")}>
              <GraduationCap size={17}/><span>Formations</span>
            </div>

            <div className={`ad-nav-item ${activeNav==="visa"?"active":""}`} onClick={() => nav("visa")}>
              <Plane size={17}/><span>Visa Entreprise</span>
            </div>

            <div className="ad-nav-section">Configuration</div>

            <div className={`ad-nav-item ${activeNav==="parametres"?"active":""}`} onClick={() => nav("parametres")}>
              <Settings size={17}/><span>Paramètres</span>
            </div>
          </nav>

          <div className="ad-sidebar-bottom">
            <LanguageSwitcher variant="dark"/>
            {/* ✅ NotificationBell removed from here */}
            <div className="ad-logout" onClick={onLogout}><LogOut size={16}/><span>Déconnexion</span></div>
          </div>
        </aside>

        {/* ── MAIN ── */}
        <main className="ad-main">
          {/* ✅ Top bar with notification bell (added here) */}
          <div style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            padding: "12px 24px",
            background: "transparent",
            borderBottom: "1px solid #f1f5f9",
            marginBottom: "8px"
          }}>
            <NotificationBell
              userId={currentUserId}
            />
          </div>

          {activeNav === "entreprises" && (
            <EntreprisesPage
              entreprises={entreprises}
              candidats={candidats}
              maxOffres={maxOffres}
              searchTerm={searchEntreprises}
              setSearchTerm={setSearchEntreprises}
              filterStatus={filterStatus}
              setFilterStatus={setFilterStatus}
              onRefresh={() => { fetchAll(); toast.success("Actualisé"); }}
              onValidate={handleValidate}
              onDelete={handleDelete}
              onEdit={ent => setEditEnt({ ...ent })}
              onViewDetail={id => setDetailEntId(id)}
              page={entPage}
              setPage={setEntPage}
            />
          )}

          {activeNav === "candidats" && (
            <CandidatsPage
              candidats={candidats}
              searchTerm={searchCandidats}
              setSearchTerm={setSearchCandidats}
              onDelete={handleDelete}
              onViewDetail={id => setDetailCandId(id)}
              page={candPage}
              setPage={setCandPage}
            />
          )}

          {activeNav === "statistiques" && (
            <StatistiquesPage
              stats={stats}
              entreprises={entreprises}
              onRefresh={() => { fetchStats(); toast.success("Actualisé"); }}
            />
          )}

          {activeNav === "parametres" && <ParametresPage onSaved={fetchParametres}/>}

          {activeNav === "blog" && <BlogPage/>}
          {activeNav === "cours" && <AdminCoursPage/>}
          {activeNav === "visa" && <AdminVisaEntreprisePage/>}

        </main>
      </div>

      {/* ── Modal Edit Entreprise ── */}
      {editEnt && (
        <div className="ad-overlay" onClick={() => setEditEnt(null)}>
          <div className="ad-modal" onClick={e => e.stopPropagation()}>
            <button className="ad-modal-close" onClick={() => setEditEnt(null)}><X size={16}/></button>
            <div className="ad-modal-head">
              <div className="ad-modal-icon"><Edit size={20}/></div>
              <div>
                <div className="ad-modal-title">Modifier l'entreprise</div>
                <div style={{ fontSize:13, color:"var(--muted)" }}>{editEnt.email}</div>
              </div>
            </div>
            <form onSubmit={handleUpdateEntreprise}>
              <div className="ad-field"><label>Email</label><input type="email" value={editEnt.email||""} onChange={e => setEditEnt({ ...editEnt, email:e.target.value })} required/></div>
              <div className="ad-field"><label>Nom entreprise</label><input value={editEnt.nomEntreprise||""} onChange={e => setEditEnt({ ...editEnt, nomEntreprise:e.target.value })}/></div>
              <div className="ad-field"><label>Secteur</label><input value={editEnt.secteur||""} onChange={e => setEditEnt({ ...editEnt, secteur:e.target.value })}/></div>
              <div className="ad-field"><label>Ville</label><input value={editEnt.ville||""} onChange={e => setEditEnt({ ...editEnt, ville:e.target.value })}/></div>
              <div className="ad-field">
                <label>Statut</label>
                <select value={editEnt.validated} onChange={e => setEditEnt({ ...editEnt, validated:e.target.value==="true" })}>
                  <option value="true">✓ Validé</option>
                  <option value="false">⏳ En attente</option>
                </select>
              </div>
              <button type="submit" className="ad-modal-btn">Sauvegarder</button>
            </form>
          </div>
        </div>
      )}

      {/* ── Modals Détail ── */}
      {detailEntId  && <EntrepriseDetailModal userId={detailEntId}  onClose={() => setDetailEntId(null)}/>}
      {detailCandId && <CandidatDetailModal   userId={detailCandId} onClose={() => setDetailCandId(null)}/>}
    </>
  );
}

export default AdminDashboard;