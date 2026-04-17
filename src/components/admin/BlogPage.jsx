import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  BookOpen, Plus, Search, Trash2, Edit, Eye, EyeOff,
  X, FileText, Tag, Clock, TrendingUp
} from "lucide-react";
import { API } from "./adminStyles";
import { PaginationBar } from "./AdminShared";

const CATEGORIES = [
  "Tous",
  "CV & Lettre de motivation",
  "Entretien",
  "Carrière",
  "Marché de l'emploi",
  "Soft Skills",
  "Reconversion",
];

const CAT_COLORS = {
  "CV & Lettre de motivation": { bg: "rgba(242,140,40,0.1)",  color: "#F28C28" },
  "Entretien":                 { bg: "rgba(38,193,201,0.1)",  color: "#26c1c9" },
  "Carrière":                  { bg: "rgba(16,185,129,0.1)",  color: "#10b981" },
  "Marché de l'emploi":        { bg: "rgba(245,158,11,0.1)",  color: "#f59e0b" },
  "Soft Skills":               { bg: "rgba(236,72,153,0.1)",  color: "#ec4899" },
  "Reconversion":              { bg: "rgba(239,68,68,0.1)",   color: "#ef4444" },
};

const ITEMS_PER_PAGE = 6;
const EMPTY_FORM = { titre: "", categorie: "Entretien", contenu: "", resume: "", tempsLecture: 5, publie: false };

function CatBadge({ cat }) {
  const c = CAT_COLORS[cat] || { bg: "#f1f5f9", color: "#64748b" };
  return (
    <span style={{ background: c.bg, color: c.color, fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 8, display: "inline-flex", alignItems: "center", gap: 4 }}>
      <Tag size={9} /> {cat}
    </span>
  );
}

const DEMO_ARTICLES = [
  { id: 1, publie: true, vues: 142, titre: "5 erreurs à éviter absolument en entretien d'embauche", categorie: "Entretien", resume: "Évitez ces pièges classiques qui font échouer même les meilleurs candidats.", contenu: "Contenu de l'article...", tempsLecture: 4, dateCreation: new Date(Date.now() - 86400000 * 3).toISOString() },
  { id: 2, publie: true, vues: 98,  titre: "Comment rédiger un CV qui passe les filtres ATS", categorie: "CV & Lettre de motivation", resume: "Les systèmes ATS rejettent 75% des CV avant qu'un humain les lise.", contenu: "Contenu de l'article...", tempsLecture: 5, dateCreation: new Date(Date.now() - 86400000 * 7).toISOString() },
  { id: 3, publie: false, vues: 0,  titre: "Se reconvertir à 35 ans : mode d'emploi", categorie: "Reconversion", resume: "La reconversion professionnelle est possible à tout âge.", contenu: "Contenu de l'article...", tempsLecture: 6, dateCreation: new Date().toISOString() },
];

export default function BlogPage() {
  const [articles,    setArticles]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState("");
  const [filterCat,   setFilterCat]   = useState("Tous");
  const [filterPub,   setFilterPub]   = useState("tous");
  const [page,        setPage]        = useState(1);
  const [showForm,    setShowForm]    = useState(false);
  const [editing,     setEditing]     = useState(null);
  const [form,        setForm]        = useState(EMPTY_FORM);
  const [saving,      setSaving]      = useState(false);
  const [preview,     setPreview]     = useState(null);

  const token = () => localStorage.getItem("token");

  useEffect(() => { fetchArticles(); }, []);

  const fetchArticles = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API}/blog`, { headers: { Authorization: token() } });
      setArticles(r.data);
    } catch {
      setArticles(DEMO_ARTICLES);
    } finally {
      setLoading(false);
    }
  };

  const filtered = articles.filter(a => {
    const matchSearch = (a.titre || "").toLowerCase().includes(search.toLowerCase()) || (a.resume || "").toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === "Tous" || a.categorie === filterCat;
    const matchPub = filterPub === "tous" || (filterPub === "publie" && a.publie) || (filterPub === "brouillon" && !a.publie);
    return matchSearch && matchCat && matchPub;
  });

  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);
  const totalPublies    = articles.filter(a => a.publie).length;
  const totalBrouillons = articles.filter(a => !a.publie).length;

  const openNew  = () => { setEditing(null); setForm(EMPTY_FORM); setShowForm(true); };
  const openEdit = (a) => { setEditing(a); setForm({ titre: a.titre, categorie: a.categorie, contenu: a.contenu, resume: a.resume, tempsLecture: a.tempsLecture, publie: a.publie }); setShowForm(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.titre.trim() || !form.contenu.trim()) { toast.error("Titre et contenu obligatoires"); return; }
    setSaving(true);
    try {
      if (editing) {
        await axios.put(`${API}/blog/${editing.id}`, form, { headers: { Authorization: token() } });
        toast.success("Article modifié ✓");
      } else {
        await axios.post(`${API}/blog`, form, { headers: { Authorization: token() } });
        toast.success("Article créé ✓");
      }
      setShowForm(false); fetchArticles();
    } catch {
      if (editing) {
        setArticles(prev => prev.map(a => a.id === editing.id ? { ...a, ...form } : a));
        toast.success("Article modifié (démo) ✓");
      } else {
        setArticles(prev => [{ ...form, id: Date.now(), dateCreation: new Date().toISOString(), vues: 0 }, ...prev]);
        toast.success("Article créé (démo) ✓");
      }
      setShowForm(false);
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer cet article ?")) return;
    try { await axios.delete(`${API}/blog/${id}`, { headers: { Authorization: token() } }); toast.success("Supprimé"); }
    catch { toast.success("Supprimé (démo)"); }
    setArticles(prev => prev.filter(a => a.id !== id));
  };

  const handleTogglePublie = async (article) => {
    const updated = { ...article, publie: !article.publie };
    try { await axios.put(`${API}/blog/${article.id}`, updated, { headers: { Authorization: token() } }); } catch { }
    setArticles(prev => prev.map(a => a.id === article.id ? updated : a));
    toast.success(updated.publie ? "Article publié ✓" : "Mis en brouillon");
  };

  return (
    <>
      <header className="ad-topbar">
        <div>
          <h1 className="ad-page-title">Blog & <span>Conseils emploi</span></h1>
          <p className="ad-page-sub">{articles.length} article(s) — {totalPublies} publiés, {totalBrouillons} brouillons</p>
        </div>
        <div className="ad-topbar-right">
          <button className="ad-filter-btn active" onClick={openNew}><Plus size={15} /> Nouvel article</button>
        </div>
      </header>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}>
        {[
          { label: "Total articles", val: articles.length, icon: <FileText size={20} />, color: "#26c1c9", bg: "rgba(38,193,201,0.1)" },
          { label: "Publiés",        val: totalPublies,    icon: <Eye size={20} />,      color: "#10b981", bg: "rgba(16,185,129,0.1)" },
          { label: "Brouillons",     val: totalBrouillons, icon: <EyeOff size={20} />,   color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
        ].map(s => (
          <div key={s.label} style={{ background: "#fff", borderRadius: 20, border: "1.5px solid #e2e8f0", padding: "20px 24px", display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: s.bg, color: s.color, display: "flex", alignItems: "center", justifyContent: "center" }}>{s.icon}</div>
            <div><div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a" }}>{s.val}</div><div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>{s.label}</div></div>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
        <div className="ad-search-bar" style={{ width: 260 }}>
          <Search size={16} color="#94a3b8" />
          <input placeholder="Rechercher..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select value={filterCat} onChange={e => { setFilterCat(e.target.value); setPage(1); }}
          style={{ padding: "11px 14px", borderRadius: 13, border: "1.5px solid #e2e8f0", background: "#fff", fontSize: 13, fontWeight: 600, color: "#64748b", cursor: "pointer", fontFamily: "inherit" }}>
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
        {["tous", "publie", "brouillon"].map(v => (
          <button key={v} className={`ad-filter-btn ${filterPub === v ? "active" : ""}`} onClick={() => { setFilterPub(v); setPage(1); }}>
            {v === "tous" ? "Tous" : v === "publie" ? "Publiés" : "Brouillons"}
          </button>
        ))}
      </div>

      <div className="ad-cards-header">
        <span className="ad-cards-title">Articles</span>
        <span className="ad-cards-count">{filtered.length} résultat(s)</span>
      </div>

      {loading ? (
        <div className="ad-empty"><div className="ad-empty-icon"><BookOpen size={28} /></div><p>Chargement...</p></div>
      ) : paginated.length === 0 ? (
        <div className="ad-empty"><div className="ad-empty-icon"><BookOpen size={28} /></div><p style={{ fontWeight: 600 }}>Aucun article trouvé</p><p style={{ fontSize: 13, marginTop: 6 }}>Créez votre premier article !</p></div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {paginated.map(art => (
            <div key={art.id} style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 18, padding: "20px 24px", display: "flex", alignItems: "center", gap: 16, transition: "0.2s" }}
              onMouseEnter={e => e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,0,0,0.06)"}
              onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}>
              <div style={{ width: 48, height: 48, borderRadius: 14, flexShrink: 0, background: (CAT_COLORS[art.categorie] || { bg: "#f1f5f9" }).bg, color: (CAT_COLORS[art.categorie] || { color: "#64748b" }).color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <FileText size={20} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{art.titre}</span>
                  <CatBadge cat={art.categorie} />
                  <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6, background: art.publie ? "rgba(16,185,129,0.1)" : "rgba(245,158,11,0.1)", color: art.publie ? "#10b981" : "#f59e0b" }}>
                    {art.publie ? "Publié" : "Brouillon"}
                  </span>
                </div>
                <div style={{ fontSize: 13, color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {art.resume || (art.contenu?.substring(0, 100) + "...")}
                </div>
                <div style={{ display: "flex", gap: 12, marginTop: 6 }}>
                  <span style={{ fontSize: 11, color: "#94a3b8", display: "flex", alignItems: "center", gap: 3 }}><Clock size={10} /> {art.tempsLecture} min</span>
                  <span style={{ fontSize: 11, color: "#94a3b8", display: "flex", alignItems: "center", gap: 3 }}><TrendingUp size={10} /> {art.vues || 0} vues</span>
                  {art.dateCreation && <span style={{ fontSize: 11, color: "#94a3b8" }}>{new Date(art.dateCreation).toLocaleDateString("fr-FR")}</span>}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
                <button className="ad-act-btn view"     title="Prévisualiser"               onClick={() => setPreview(art)}><Eye size={15} /></button>
                <button className={`ad-act-btn ${art.publie ? "suspend" : "validate"}`} title={art.publie ? "Dépublier" : "Publier"} onClick={() => handleTogglePublie(art)}>
                  {art.publie ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                <button className="ad-act-btn edit"     title="Modifier"                   onClick={() => openEdit(art)}><Edit size={15} /></button>
                <button className="ad-act-btn del"      title="Supprimer"                  onClick={() => handleDelete(art.id)}><Trash2 size={15} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <PaginationBar total={filtered.length} page={page} setPage={setPage} itemsPerPage={ITEMS_PER_PAGE} />

      {/* Modal Formulaire */}
      {showForm && (
        <div className="ad-overlay" onClick={() => setShowForm(false)}>
          <div className="ad-modal" style={{ width: 640 }} onClick={e => e.stopPropagation()}>
            <button className="ad-modal-close" onClick={() => setShowForm(false)}><X size={16} /></button>
            <div className="ad-modal-head">
              <div className="ad-modal-icon"><BookOpen size={20} /></div>
              <div>
                <div className="ad-modal-title">{editing ? "Modifier l'article" : "Nouvel article"}</div>
                <div style={{ fontSize: 13, color: "#64748b" }}>Contenu visible par les candidats</div>
              </div>
            </div>
            <form onSubmit={handleSave}>
              <div className="ad-field">
                <label>Titre *</label>
                <input value={form.titre} onChange={e => setForm({ ...form, titre: e.target.value })} placeholder="Ex: 5 erreurs à éviter en entretien" required />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="ad-field">
                  <label>Catégorie</label>
                  <select value={form.categorie} onChange={e => setForm({ ...form, categorie: e.target.value })}>
                    {CATEGORIES.filter(c => c !== "Tous").map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="ad-field">
                  <label>Temps de lecture (min)</label>
                  <input type="number" min={1} max={60} value={form.tempsLecture} onChange={e => setForm({ ...form, tempsLecture: parseInt(e.target.value) || 5 })} />
                </div>
              </div>
              <div className="ad-field">
                <label>Résumé court (affiché dans la liste)</label>
                <input value={form.resume} onChange={e => setForm({ ...form, resume: e.target.value })} placeholder="Une phrase qui donne envie de lire..." />
              </div>
              <div className="ad-field">
                <label>Contenu complet *</label>
                <textarea value={form.contenu} onChange={e => setForm({ ...form, contenu: e.target.value })}
                  placeholder="Rédigez le contenu de l'article ici..." required
                  style={{ width: "100%", minHeight: 180, padding: "13px 16px", borderRadius: 12, background: "#f8fafc", border: "1.5px solid #e2e8f0", fontFamily: "inherit", fontSize: 14, resize: "vertical", outline: "none", color: "#0f172a", lineHeight: 1.6 }}
                  onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.background = "#fff"; }}
                  onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.background = "#f8fafc"; }}
                />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 12, cursor: "pointer", background: form.publie ? "rgba(16,185,129,0.07)" : "#f8fafc", border: `1.5px solid ${form.publie ? "rgba(16,185,129,0.25)" : "#e2e8f0"}`, borderRadius: 12, padding: "14px 18px", transition: "0.2s" }}>
                  <input type="checkbox" checked={form.publie} onChange={e => setForm({ ...form, publie: e.target.checked })} style={{ width: 18, height: 18, accentColor: "#10b981", flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: form.publie ? "#10b981" : "#475569" }}>
                      {form.publie ? "✅ Publié — visible sur la Landing Page" : "📝 Brouillon — non visible publiquement"}
                    </div>
                    <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
                      Les articles publiés apparaissent dans la section « Conseils carrière » de la page d'accueil
                    </div>
                  </div>
                </label>
              </div>
              <button type="submit" className="ad-modal-btn" disabled={saving}>
                {saving ? "Enregistrement..." : editing ? "Sauvegarder les modifications" : "Créer l'article"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Prévisualisation */}
      {preview && (
        <div className="ad-overlay" onClick={() => setPreview(null)}>
          <div className="ad-modal" style={{ width: 660, maxHeight: "85vh" }} onClick={e => e.stopPropagation()}>
            <button className="ad-modal-close" onClick={() => setPreview(null)}><X size={16} /></button>
            <div style={{ marginBottom: 16, display: "flex", gap: 8, alignItems: "center" }}>
              <CatBadge cat={preview.categorie} />
              <span style={{ fontSize: 12, color: "#94a3b8", display: "flex", alignItems: "center", gap: 4 }}><Clock size={11} /> {preview.tempsLecture} min</span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginBottom: 12, lineHeight: 1.3 }}>{preview.titre}</h2>
            {preview.resume && <p style={{ fontSize: 15, color: "#26c1c9", fontWeight: 600, marginBottom: 20, fontStyle: "italic" }}>{preview.resume}</p>}
            <div style={{ fontSize: 14, color: "#374151", lineHeight: 1.8, whiteSpace: "pre-wrap" }}>{preview.contenu}</div>
          </div>
        </div>
      )}
    </>
  );
}
