import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Settings, Briefcase, UserCheck, RefreshCw, Save, Plus, AlertTriangle, Info, Trash2, X, Globe } from "lucide-react";
import { API } from "./adminStyles";
import { useApp } from "../../context/AppContext";

// ── Groupes logiques ──
const GROUPES = [
  {
    id: "plateforme",
    label: "Plateforme",
    icon: <Settings size={16}/>,
    color: "#26c1c9",
    bg: "rgba(38,193,201,0.1)",
    cles: ["NOM_PLATEFORME", "URL_FRONTEND", "EMAIL_SUPPORT"],
  },
  {
    id: "landing",
    label: "Landing Page",
    icon: <Globe size={16}/>,
    color: "#f59e0b",
    bg: "rgba(245,158,11,0.1)",
    cles: ["LANDING_MAX_OFFRES", "LANDING_STAT_OFFRES", "LANDING_STAT_ENTREPRISES", "LANDING_STAT_CANDIDATS"],
  },
  {
    id: "offres",
    label: "Gestion des offres",
    icon: <Briefcase size={16}/>,
    color: "#F28C28",
    bg: "rgba(242,140,40,0.1)",
    cles: ["MAX_OFFRES_PAR_ENTREPRISE", "DELAI_EXPIRATION_OFFRE_JOURS"],
  },
  {
    id: "acces",
    label: "Accès & inscriptions",
    icon: <UserCheck size={16}/>,
    color: "#10b981",
    bg: "rgba(16,185,129,0.1)",
    cles: ["INSCRIPTION_CANDIDAT_OUVERTE", "INSCRIPTION_ENTREPRISE_OUVERTE", "MAINTENANCE_MODE"],
  },
];

// ── Badge type ──
function TypeBadge({ type }) {
  const map = {
    STRING:  { bg:"#f1f5f9",               color:"#64748b", label:"Texte"   },
    INTEGER: { bg:"rgba(242,140,40,0.1)",  color:"#F28C28", label:"Nombre"  },
    BOOLEAN: { bg:"rgba(16,185,129,0.1)",  color:"#10b981", label:"Booléen" },
    EMAIL:   { bg:"rgba(38,193,201,0.1)",  color:"#26c1c9", label:"Email"   },
    URL:     { bg:"rgba(245,158,11,0.1)",  color:"#f59e0b", label:"URL"     },
  };
  const m = map[type] || map.STRING;
  return <span className="prm-type-badge" style={{ background:m.bg, color:m.color }}>{m.label}</span>;
}

// ── Input adapté selon le type ──
function ParamInput({ param, value, onChange }) {
  if (param.type === "BOOLEAN") {
    return (
      <label className="prm-toggle">
        <input type="checkbox" checked={value === "true" || value === true} onChange={e => onChange(e.target.checked ? "true" : "false")}/>
        <span className="prm-toggle-slider"/>
      </label>
    );
  }
  if (param.type === "INTEGER") {
    return <input type="number" className="prm-text-input" value={value} onChange={e => onChange(e.target.value)} style={{ width:140 }}/>;
  }
  return (
    <input
      type={param.type === "EMAIL" ? "email" : param.type === "URL" ? "url" : "text"}
      className="prm-text-input"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={`Valeur de ${param.cle}`}
    />
  );
}

// ══════════════════════════════════════════════════════════════
// Page Paramètres
// ══════════════════════════════════════════════════════════════
export default function ParametresPage({ onSaved }) {
  const { updatePlatformName } = useApp();
  const [parametres,   setParametres]   = useState([]);
  const [localValues,  setLocalValues]  = useState({});
  const [dirty,        setDirty]        = useState(false);
  const [saving,       setSaving]       = useState(false);
  const [loading,      setLoading]      = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newParam,     setNewParam]     = useState({ cle:"", valeur:"", type:"STRING", description:"" });
  const token = localStorage.getItem("token");

  const LANDING_DEFAULTS = [
    { cle: "LANDING_MAX_OFFRES",        valeur: "6",    type: "INTEGER", description: "Nombre d'offres affichées sur la landing page" },
    { cle: "LANDING_STAT_OFFRES",       valeur: "12k+", type: "STRING",  description: "Statistique offres affichée dans le hero" },
    { cle: "LANDING_STAT_ENTREPRISES",  valeur: "500+", type: "STRING",  description: "Statistique entreprises affichée dans le hero" },
    { cle: "LANDING_STAT_CANDIDATS",    valeur: "25k",  type: "STRING",  description: "Statistique candidats affichée dans le hero" },
  ];

  const load = () => {
    setLoading(true);
    axios.get(`${API}/admin/parametres`, { headers: { Authorization: token } })
      .then(async r => {
        const existing = r.data;
        const existingCles = new Set(existing.map(p => p.cle));
        // Auto-créer les clés landing manquantes
        const missing = LANDING_DEFAULTS.filter(d => !existingCles.has(d.cle));
        if (missing.length > 0) {
          await Promise.all(missing.map(p =>
            axios.post(`${API}/admin/parametres`, p, { headers: { Authorization: token } }).catch(() => {})
          ));
          // Recharger après création
          const r2 = await axios.get(`${API}/admin/parametres`, { headers: { Authorization: token } });
          const all = r2.data;
          setParametres(all);
          const init = {};
          all.forEach(p => { init[p.id] = p.valeur; });
          setLocalValues(init);
        } else {
          setParametres(existing);
          const init = {};
          existing.forEach(p => { init[p.id] = p.valeur; });
          setLocalValues(init);
        }
        setDirty(false);
      })
      .catch(() => toast.error("Erreur chargement paramètres"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleChange = (id, val) => {
    setLocalValues(prev => ({ ...prev, [id]: val }));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const changed = {};
      parametres.forEach(p => {
        if (String(localValues[p.id]) !== String(p.valeur)) changed[p.cle] = localValues[p.id];
      });
      if (Object.keys(changed).length === 0) { toast.info("Aucune modification"); setSaving(false); return; }
      await axios.put(`${API}/admin/parametres/bulk`, changed, { headers: { Authorization: token } });
      toast.success(`✅ ${Object.keys(changed).length} paramètre(s) sauvegardé(s)`);
      // Mettre à jour le nom de la plateforme en temps réel si modifié
      if (changed["NOM_PLATEFORME"]) updatePlatformName(changed["NOM_PLATEFORME"]);
      load();
      if (onSaved) onSaved(); // Notifie le parent (nom plateforme, etc.)
    } catch { toast.error("Erreur sauvegarde"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id, cle) => {
    if (!window.confirm(`Supprimer "${cle}" ?`)) return;
    try {
      await axios.delete(`${API}/admin/parametres/${id}`, { headers: { Authorization: token } });
      toast.success("Paramètre supprimé");
      load();
    } catch { toast.error("Erreur suppression"); }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/admin/parametres`, newParam, { headers: { Authorization: token } });
      toast.success("✅ Paramètre créé");
      setShowAddModal(false);
      setNewParam({ cle:"", valeur:"", type:"STRING", description:"" });
      load();
    } catch { toast.error("Erreur création"); }
  };

  const parametreMap = Object.fromEntries(parametres.map(p => [p.cle, p]));
  const groupedCles  = new Set(GROUPES.flatMap(g => g.cles));
  const autresParams = parametres.filter(p => !groupedCles.has(p.cle));

  // Nom de la plateforme en temps réel
  const nomPlatformeId = parametreMap["NOM_PLATEFORME"]?.id;
  const currentPlatformName = nomPlatformeId ? (localValues[nomPlatformeId] ?? parametreMap["NOM_PLATEFORME"]?.valeur ?? "RecruitPro") : "RecruitPro";

  const renderRow = (p) => {
    const changed = String(localValues[p.id]) !== String(p.valeur);
    return (
      <div key={p.id} className="prm-row" style={changed ? { background:"rgba(38,193,201,0.03)", borderLeft:"3px solid #26c1c9" } : {}}>
        <div className="prm-row-info">
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
            <span className="prm-row-key">{p.cle}</span>
            <TypeBadge type={p.type}/>
            {changed && <span style={{ fontSize:10, color:"#26c1c9", fontWeight:700, background:"rgba(38,193,201,0.1)", padding:"1px 7px", borderRadius:5 }}>● modifié</span>}
          </div>
          <div className="prm-row-desc">{p.description || p.cle}</div>
        </div>
        <div className="prm-row-input">
          <ParamInput param={p} value={localValues[p.id] ?? p.valeur} onChange={val => handleChange(p.id, val)}/>
        </div>
        <button className="ad-act-btn del" onClick={() => handleDelete(p.id, p.cle)}><Trash2 size={14}/></button>
      </div>
    );
  };

  const renderGroup = (groupe) => {
    const items = groupe.cles.map(cle => parametreMap[cle]).filter(Boolean);
    if (items.length === 0) return null;
    return (
      <div key={groupe.id} className="prm-group">
        <div className="prm-group-header">
          <div className="prm-group-icon" style={{ background:groupe.bg, color:groupe.color }}>{groupe.icon}</div>
          <div>
            <div className="prm-group-title">{groupe.label}</div>
            <div className="prm-group-sub">{items.length} paramètre(s)</div>
          </div>
        </div>
        {items.map(renderRow)}
      </div>
    );
  };

  if (loading) return <div style={{ padding:60, textAlign:"center", color:"#64748b" }}>Chargement des paramètres…</div>;

  const maintenanceId = parametreMap["MAINTENANCE_MODE"]?.id;

  return (
    <div style={{ position:"relative" }}>
      <header className="ad-topbar">
        <div>
          <h1 className="ad-page-title">Paramètres <span>système</span></h1>
          <p className="ad-page-sub">{parametres.length} paramètre(s) configurables</p>
        </div>
        <div style={{ display:"flex", gap:12, alignItems:"center" }}>
          {/* Preview nom plateforme */}
          <div style={{ display:"flex", alignItems:"center", gap:10, background:"rgba(38,193,201,0.08)", border:"1px solid rgba(38,193,201,0.2)", borderRadius:12, padding:"8px 16px" }}>
            <div style={{ width:28, height:28, borderRadius:8, background:"linear-gradient(135deg,#26c1c9,#0891b2)", display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontWeight:900, fontSize:14 }}>
              {currentPlatformName.charAt(0).toUpperCase()}
            </div>
            <span style={{ fontWeight:700, fontSize:14, color:"#26c1c9" }}>{currentPlatformName}</span>
            <span style={{ fontSize:11, color:"#64748b", background:"rgba(255,255,255,0.5)", padding:"2px 7px", borderRadius:6 }}>Live preview</span>
          </div>
          <button className="ad-filter-btn" onClick={load}><RefreshCw size={14}/> Actualiser</button>
          <button className="prm-add-btn" onClick={() => setShowAddModal(true)}><Plus size={15}/> Nouveau paramètre</button>
        </div>
      </header>

      {/* Alerte maintenance */}
      {localValues[maintenanceId] === "true" && (
        <div style={{ background:"rgba(239,68,68,0.06)", border:"1.5px solid rgba(239,68,68,0.2)", borderRadius:14, padding:"14px 20px", marginBottom:24, display:"flex", alignItems:"center", gap:12 }}>
          <AlertTriangle size={18} color="#ef4444"/>
          <div>
            <div style={{ fontWeight:700, fontSize:14, color:"#dc2626" }}>Mode maintenance activé</div>
            <div style={{ fontSize:13, color:"#64748b" }}>L'accès public est bloqué. Désactivez MAINTENANCE_MODE pour rétablir l'accès.</div>
          </div>
        </div>
      )}

      {/* Groupes */}
      {GROUPES.map(renderGroup)}

      {/* Autres */}
      {autresParams.length > 0 && (
        <div className="prm-group">
          <div className="prm-group-header">
            <div className="prm-group-icon" style={{ background:"#f1f5f9", color:"#64748b" }}><Settings size={16}/></div>
            <div>
              <div className="prm-group-title">Autres</div>
              <div className="prm-group-sub">{autresParams.length} paramètre(s)</div>
            </div>
          </div>
          {autresParams.map(renderRow)}
        </div>
      )}

      {/* Barre sticky */}
      {dirty && (
        <div className="prm-save-bar">
          <div style={{ fontSize:13, color:"#64748b", display:"flex", alignItems:"center", gap:8 }}>
            <Info size={15} color="#26c1c9"/> Des modifications non sauvegardées sont en attente
          </div>
          <div style={{ display:"flex", gap:10 }}>
            <button className="ad-filter-btn" onClick={load}>Annuler</button>
            <button className="prm-save-btn" onClick={handleSave} disabled={saving}>
              <Save size={15}/> {saving ? "Sauvegarde…" : "Sauvegarder les modifications"}
            </button>
          </div>
        </div>
      )}

      {/* Modal ajout */}
      {showAddModal && (
        <div className="ad-overlay" onClick={() => setShowAddModal(false)}>
          <div className="ad-modal" onClick={e => e.stopPropagation()}>
            <button className="ad-modal-close" onClick={() => setShowAddModal(false)}><X size={16}/></button>
            <div className="ad-modal-head">
              <div className="ad-modal-icon"><Plus size={20}/></div>
              <div>
                <div className="ad-modal-title">Nouveau paramètre</div>
                <div style={{ fontSize:13, color:"var(--muted)" }}>Ajouter une clé de configuration</div>
              </div>
            </div>
            <form onSubmit={handleAdd}>
              <div className="ad-field">
                <label>Clé *</label>
                <input required placeholder="MA_CLE_PARAMETRE" value={newParam.cle}
                  onChange={e => setNewParam({ ...newParam, cle: e.target.value.toUpperCase().replace(/ /g,"_") })}
                  style={{ fontFamily:"monospace" }}/>
              </div>
              <div className="ad-field">
                <label>Type *</label>
                <select value={newParam.type} onChange={e => setNewParam({ ...newParam, type:e.target.value })}>
                  {["STRING","INTEGER","BOOLEAN","EMAIL","URL"].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="ad-field">
                <label>Valeur *</label>
                {newParam.type === "BOOLEAN"
                  ? <select value={newParam.valeur} onChange={e => setNewParam({ ...newParam, valeur:e.target.value })}>
                      <option value="false">false</option>
                      <option value="true">true</option>
                    </select>
                  : <input required placeholder="Valeur initiale" value={newParam.valeur}
                      type={newParam.type === "INTEGER" ? "number" : newParam.type === "EMAIL" ? "email" : newParam.type === "URL" ? "url" : "text"}
                      onChange={e => setNewParam({ ...newParam, valeur:e.target.value })}/>
                }
              </div>
              <div className="ad-field">
                <label>Description</label>
                <input placeholder="Description de ce paramètre" value={newParam.description}
                  onChange={e => setNewParam({ ...newParam, description:e.target.value })}/>
              </div>
              <button type="submit" className="ad-modal-btn">Créer le paramètre</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}