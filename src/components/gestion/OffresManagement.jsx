// ============================================================
// OffresManagement.jsx — v5: edit + filtre statut + pagination + notifs + export
// ============================================================
import React, { useState, useEffect, useRef } from "react";
import {
  Plus, Search, MapPin, Trash2, ToggleLeft, ToggleRight,
  UserCheck, Building2, X, Pencil, Filter, Bell,
  ChevronLeft, ChevronRight, Download, FileText, Lock
} from "lucide-react";
import { getExpiryBadge } from "./sharedGestion";
import PaymentModal from "./PaymentModal";
import api from "../../api/axiosConfig";

const PAGE_SIZE = 5;
const QUOTA_GRATUIT = 20;

export default function OffresManagement({
  offres,
  allCandidatures,
  loading,
  searchTerm,
  setSearchTerm,
  filteredOffres: filteredOffresFromParent,
  currentLogo,
  profilForm,
  userEmail,
  showModal,
  setShowModal,
  formData,
  setFormData,
  handleSubmit,
  handleToggleStatut,
  handleDelete,
  onSelectOffre,
  offresOuvertes,
  onEditOffre,
}) {

  const [filtreStatut, setFiltreStatut] = useState("tous");
  const [page, setPage] = useState(1);
  const [editOffre, setEditOffre] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [newCandIds, setNewCandIds] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const notifRef = useRef(null);
  const exportRef = useRef(null);

  const [showPayment, setShowPayment] = useState(false);
  const [quotaTotal, setQuotaTotal] = useState(QUOTA_GRATUIT);
  const [quotaLoading, setQuotaLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchQuota = async () => {
      try {
        setQuotaLoading(true);
        const res = await api.get("/entreprises/quota");
        if (!cancelled && res.data?.quotaTotal !== undefined) {
          setQuotaTotal(res.data.quotaTotal);
        }
      } catch {
        // fallback
      } finally {
        if (!cancelled) setQuotaLoading(false);
      }
    };
    fetchQuota();
    return () => { cancelled = true; };
  }, []);

  const quotaAtteint = offres.length >= quotaTotal;
  const quotaPct = Math.min(100, Math.round((offres.length / quotaTotal) * 100));

  useEffect(() => {
    const seen = JSON.parse(localStorage.getItem("seen_cand_ids") || "[]");
    setNewCandIds(allCandidatures.filter(c => c.statut === "EN_ATTENTE" && !seen.includes(c.id)));
  }, [allCandidatures]);

  const markAllSeen = () => {
    const seen = JSON.parse(localStorage.getItem("seen_cand_ids") || "[]");
    const allIds = [...new Set([...seen, ...allCandidatures.map(c => c.id)])];
    localStorage.setItem("seen_cand_ids", JSON.stringify(allIds));
    setNewCandIds([]);
    setShowNotif(false);
  };

  useEffect(() => {
    const h = e => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setShowExportMenu(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const filteredWithStatut = filteredOffresFromParent.filter(o =>
    filtreStatut === "tous" ? true : o.statut === filtreStatut
  );

  const totalPages = Math.max(1, Math.ceil(filteredWithStatut.length / PAGE_SIZE));
  const paginated = filteredWithStatut.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [searchTerm, filtreStatut]);

  const openEdit = (e, offre) => {
    e.stopPropagation();
    setEditOffre(offre);
    setEditForm({
      titre: offre.titre || "",
      localisation: offre.localisation || "",
      typeContrat: offre.typeContrat || "CDI",
      salaireMin: offre.salaireMin || "",
      salaireMax: offre.salaireMax || "",
      devise: offre.devise || "TND",
      nombrePostes: offre.nombrePostes || 1,
      dateExpiration: offre.dateExpiration ? offre.dateExpiration.split("T")[0] : "",
      description: offre.description || "",
    });
  };

  const handleSaveEdit = async e => {
    e.preventDefault();
    if (!onEditOffre) return;
    setSavingEdit(true);
    await onEditOffre({ ...editOffre, ...editForm });
    setSavingEdit(false);
    setEditOffre(null);
  };

  const exportCSV = () => {
    const headers = ["ID","Titre","Localisation","Contrat","Postes","Salaire Min","Salaire Max","Expiration","Statut","Candidatures"];
    const rows = offres.map(o => {
      const nb = allCandidatures.filter(c => String(c.offreId) === String(o.id)).length;
      return [o.id,`"${o.titre}"`,`"${o.localisation}"`,o.typeContrat,o.nombrePostes,o.salaireMin,o.salaireMax,o.dateExpiration?o.dateExpiration.split("T")[0]:"",o.statut,nb].join(",");
    });
    const blob = new Blob([[headers.join(","),...rows].join("\n")],{type:"text/csv;charset=utf-8;"});
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `offres_${new Date().toISOString().split("T")[0]}.csv`; a.click();
  };

  const exportJSON = () => {
    const data = offres.map(o=>({...o,nombreCandidatures:allCandidatures.filter(c=>String(c.offreId)===String(o.id)).length}));
    const blob = new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `offres_${new Date().toISOString().split("T")[0]}.json`; a.click();
  };

  return (
    <>
      <header className="go-header">
        <div style={{ display:"flex", alignItems:"center", gap:16 }}>
          {currentLogo && <img src={currentLogo} alt="Logo" style={{ width:52, height:52, borderRadius:14, objectFit:"cover", border:"2px solid #e2e8f0", boxShadow:"0 4px 12px rgba(0,0,0,0.08)" }} />}
          <div>
            <h1 style={{ fontSize:28, fontWeight:800, color:"#0f172a", letterSpacing:"-0.5px" }}>Mes offres</h1>
            <p style={{ color:"#64748b", fontSize:14, marginTop:4 }}>{profilForm.nomEntreprise || userEmail}</p>
          </div>
        </div>
        <div style={{ display:"flex", gap:10, alignItems:"center" }}>
          <div ref={notifRef} style={{ position:"relative" }}>
            <button onClick={() => setShowNotif(v=>!v)} style={{ position:"relative", width:42, height:42, borderRadius:12, border:"2px solid #e2e8f0", background:"#fff", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>
              <Bell size={18} color={newCandIds.length > 0 ? "#f59e0b" : "#64748b"} />
              {newCandIds.length > 0 && (
                <span style={{ position:"absolute", top:-6, right:-6, background:"#ef4444", color:"#fff", borderRadius:99, width:18, height:18, fontSize:10, fontWeight:800, display:"flex", alignItems:"center", justifyContent:"center", border:"2px solid #fff" }}>{newCandIds.length}</span>
              )}
            </button>
            {showNotif && (
              <div style={{ position:"absolute", top:"calc(100% + 10px)", right:0, background:"#fff", borderRadius:16, border:"1.5px solid #e2e8f0", boxShadow:"0 12px 32px rgba(0,0,0,0.12)", zIndex:200, minWidth:300, overflow:"hidden" }}>
                <div style={{ padding:"14px 18px", borderBottom:"1px solid #f1f5f9", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <span style={{ fontWeight:800, fontSize:14, color:"#0f172a" }}>🔔 Notifications</span>
                  {newCandIds.length > 0 && <button onClick={markAllSeen} style={{ fontSize:11, fontWeight:700, color:"#14b8a6", border:"none", background:"none", cursor:"pointer" }}>Tout marquer vu</button>}
                </div>
                <div style={{ maxHeight:280, overflowY:"auto" }}>
                  {newCandIds.length === 0
                    ? <div style={{ padding:"24px 18px", textAlign:"center", color:"#94a3b8", fontSize:13 }}>✅ Aucune nouvelle candidature</div>
                    : newCandIds.map(c => (
                      <div key={c.id} style={{ padding:"12px 18px", borderBottom:"1px solid #f8fafc", display:"flex", gap:10, alignItems:"flex-start" }}>
                        <div style={{ width:8, height:8, borderRadius:"50%", background:"#f59e0b", marginTop:5, flexShrink:0 }} />
                        <div>
                          <div style={{ fontSize:13, fontWeight:700, color:"#0f172a" }}>Nouvelle candidature</div>
                          <div style={{ fontSize:12, color:"#64748b", marginTop:2 }}>{c.offreTitre || `Offre #${c.offreId}`}</div>
                        </div>
                      </div>
                    ))
                  }
                </div>
              </div>
            )}
          </div>
          <div ref={exportRef} style={{ position:"relative" }}>
            <button onClick={() => setShowExportMenu(v=>!v)} style={{ padding:"10px 16px", borderRadius:12, border:"2px solid #e2e8f0", background:"#fff", display:"flex", alignItems:"center", gap:8, cursor:"pointer", fontWeight:700, fontSize:13, color:"#475569", fontFamily:"inherit" }}>
              <Download size={16} /> Exporter
            </button>
            {showExportMenu && (
              <div style={{ position:"absolute", top:"calc(100% + 8px)", right:0, background:"#fff", borderRadius:14, border:"1.5px solid #e2e8f0", boxShadow:"0 8px 24px rgba(0,0,0,0.1)", zIndex:200, overflow:"hidden", minWidth:160 }}>
                {[
                  { label:"Export CSV", icon:<FileText size={15} color="#F28C28"/>, fn:exportCSV },
                  { label:"Export JSON", icon:<Download size={15} color="#6366f1"/>, fn:exportJSON },
                ].map((item,i) => (
                  <div key={i} onClick={() => { item.fn(); setShowExportMenu(false); }}
                    style={{ padding:"12px 18px", display:"flex", alignItems:"center", gap:10, cursor:"pointer", fontSize:13, fontWeight:600, color:"#334155", borderTop: i>0?"1px solid #f1f5f9":"none" }}
                    onMouseEnter={e=>e.currentTarget.style.background="#f8fafc"}
                    onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                    {item.icon} {item.label}
                  </div>
                ))}
              </div>
            )}
          </div>
          <button
            className="go-btn-add"
            onClick={() => quotaAtteint ? setShowPayment(true) : setShowModal(true)}
            style={quotaAtteint ? { background: "#f59e0b", borderColor: "#f59e0b" } : {}}
          >
            {quotaAtteint ? <><Lock size={16}/> Débloquer</> : <><Plus size={18}/> Publier une offre</>}
          </button>
        </div>
      </header>

      <div className="go-stats">
        <div className="go-stat-card"><div className="go-stat-icon"><Building2 size={20}/></div><div><h3 style={{fontSize:24,fontWeight:800}}>{offres.length}</h3><p style={{fontSize:12,color:"#64748b",fontWeight:700}}>Total offres</p></div></div>
        <div className="go-stat-card"><div className="go-stat-icon" style={{background:"#f0fdf4",color:"#d97820"}}><ToggleRight size={20}/></div><div><h3 style={{fontSize:24,fontWeight:800,color:"#d97820"}}>{offresOuvertes}</h3><p style={{fontSize:12,color:"#64748b",fontWeight:700}}>Offres ouvertes</p></div></div>
        <div className="go-stat-card"><div className="go-stat-icon"><UserCheck size={20}/></div><div><h3 style={{fontSize:24,fontWeight:800}}>{allCandidatures.length}</h3><p style={{fontSize:12,color:"#64748b",fontWeight:700}}>Candidatures</p></div></div>
      </div>

      <div style={{
        background: quotaAtteint ? "#fff7ed" : "#fff",
        border: `1.5px solid ${quotaAtteint ? "#fed7aa" : "#e2e8f0"}`,
        borderRadius: 16, padding: "16px 22px", marginBottom: 20,
        display: "flex", alignItems: "center", gap: 18,
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {quotaAtteint ? <Lock size={14} color="#f59e0b" /> : <Building2 size={14} color="#64748b" />}
              <span style={{ fontSize: 13, fontWeight: 700, color: quotaAtteint ? "#92400e" : "#374151" }}>
                {quotaAtteint ? "⚠️ Quota atteint — Abonnez-vous pour publier plus" : "Quota d'offres"}
              </span>
            </div>
            <span style={{ fontSize: 13, fontWeight: 800, color: quotaAtteint ? "#f59e0b" : "#0f172a" }}>
              {offres.length} / {quotaLoading ? "…" : quotaTotal === 9999 ? "∞" : quotaTotal}
            </span>
          </div>
          <div style={{ height: 8, background: "#f1f5f9", borderRadius: 99, overflow: "hidden" }}>
            <div style={{
              height: "100%",
              width: `${quotaPct}%`,
              borderRadius: 99,
              background: quotaPct >= 100 ? "linear-gradient(90deg,#f59e0b,#ef4444)" : quotaPct >= 75 ? "linear-gradient(90deg,#F28C28,#f59e0b)" : "linear-gradient(90deg,#F28C28,#d97820)",
              transition: "width 0.4s ease",
            }} />
          </div>
          {!quotaAtteint && (
            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 5, fontWeight: 600 }}>
              {quotaTotal - offres.length} offre{quotaTotal - offres.length > 1 ? "s" : ""} restante{quotaTotal - offres.length > 1 ? "s" : ""} dans votre quota gratuit
            </div>
          )}
        </div>
        {quotaAtteint && (
          <button onClick={() => setShowPayment(true)} style={{ padding: "10px 18px", borderRadius: 12, background: "linear-gradient(135deg,#f59e0b,#d97706)", color: "#fff", border: "none", fontWeight: 800, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", flexShrink: 0, boxShadow: "0 4px 14px rgba(245,158,11,0.35)" }}>
            <Lock size={14} /> Débloquer
          </button>
        )}
      </div>

      <div style={{ display:"flex", gap:12, marginBottom:25, alignItems:"center" }}>
        <div className="go-search-wrapper" style={{ flex:1, marginBottom:0 }}>
          <Search size={18} style={{ position:"absolute", left:15, top:13, color:"#94a3b8" }} />
          <input className="go-search-input" placeholder="Rechercher une offre..." value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} />
        </div>
        <div style={{ display:"flex", gap:6 }}>
          {[
            { key:"tous", label:"Toutes", icon:<Filter size={13}/> },
            { key:"ouverte", label:"Ouverte", dot:"#d97820" },
            { key:"fermée", label:"Fermée", dot:"#94a3b8" },
          ].map(s => (
            <button key={s.key} onClick={() => setFiltreStatut(s.key)} style={{ padding:"10px 16px", borderRadius:10, border:"2px solid", borderColor:filtreStatut===s.key?"var(--primary)":"#e2e8f0", background:filtreStatut===s.key?"rgba(242,140,40,0.1)":"#fff", color:filtreStatut===s.key?"#d97820":"#64748b", fontWeight:700, fontSize:12, cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
              {s.icon || <span style={{ width:8, height:8, borderRadius:"50%", background:s.dot, display:"inline-block" }} />}
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="go-card-table">
        {loading ? <div style={{padding:40,textAlign:"center",color:"#64748b"}}>Chargement...</div> : (
          <table className="go-table">
            <thead><tr><th>Logo</th><th>Poste</th><th>Contrat</th><th>Postes</th><th>Salaire</th><th>Expiration</th><th>Statut</th><th style={{textAlign:"right"}}>Action</th></tr></thead>
            <tbody>
              {paginated.length === 0
                ? <tr><td colSpan={8} style={{textAlign:"center",padding:40,color:"#94a3b8"}}>Aucune offre trouvée</td></tr>
                : paginated.map(o => (
                  <tr key={o.id} style={{opacity:o.statut==="fermée"?0.6:1,cursor:"pointer"}} onClick={()=>onSelectOffre(o)}>
                    <td>{currentLogo ? <img src={currentLogo} alt="logo" style={{width:38,height:38,borderRadius:8,objectFit:"cover",border:"1px solid #e2e8f0"}}/> : <div style={{width:38,height:38,borderRadius:8,background:"#f1f5f9",display:"flex",alignItems:"center",justifyContent:"center"}}><Building2 size={16} color="#94a3b8"/></div>}</td>
                    <td><div style={{fontWeight:700}}>{o.titre}</div><div style={{fontSize:12,color:"#94a3b8",marginTop:2}}><MapPin size={11} style={{verticalAlign:"middle"}}/> {o.localisation}</div></td>
                    <td><span className="go-badge" style={{background:"#f0fdf4",color:"#d97820"}}>{o.typeContrat}</span></td>
                    <td><div style={{display:"flex",alignItems:"center",gap:6}}><UserCheck size={14} color="#14b8a6"/><span style={{fontWeight:700}}>{o.nombrePostes||1}</span></div></td>
                    <td>{o.salaireMin&&o.salaireMax?<span style={{fontSize:13,fontWeight:600}}>{o.salaireMin} – {o.salaireMax} {o.devise||"TND"}</span>:<span style={{color:"#94a3b8"}}>—</span>}</td>
                    <td>{getExpiryBadge(o.dateExpiration)}</td>
                    <td><button onClick={e=>{e.stopPropagation();handleToggleStatut(o);}} style={{border:"none",background:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:6,padding:"6px 10px",borderRadius:8}}>
                      {o.statut==="ouverte" ? <><ToggleRight size={20} color="#14b8a6"/><span style={{fontSize:11,fontWeight:800,color:"#14b8a6"}}>OUVERTE</span></> : <><ToggleLeft size={20} color="#94a3b8"/><span style={{fontSize:11,fontWeight:800,color:"#94a3b8"}}>FERMÉE</span></>}
                    </button></td>
                    <td style={{textAlign:"right"}}>
                      <div style={{display:"flex",gap:6,justifyContent:"flex-end"}}>
                        <button onClick={e=>openEdit(e,o)} title="Modifier" style={{border:"none",background:"rgba(242,140,40,0.1)",color:"#d97820",cursor:"pointer",padding:8,borderRadius:8,display:"flex",alignItems:"center"}}><Pencil size={15}/></button>
                        <button onClick={e=>{e.stopPropagation();handleDelete(o.id);}} title="Supprimer" style={{border:"none",background:"#fee2e2",color:"#ef4444",cursor:"pointer",padding:8,borderRadius:8}}><Trash2 size={15}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
        {!loading && filteredWithStatut.length > PAGE_SIZE && (
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 24px",borderTop:"1px solid #f1f5f9"}}>
            <span style={{fontSize:13,color:"#64748b",fontWeight:600}}>{(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE,filteredWithStatut.length)} sur {filteredWithStatut.length} offres</span>
            <div style={{display:"flex",gap:6}}>
              <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} style={{width:36,height:36,borderRadius:9,border:"2px solid #e2e8f0",background:page===1?"#f8fafc":"#fff",cursor:page===1?"default":"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:page===1?"#cbd5e1":"#475569"}}><ChevronLeft size={16}/></button>
              {Array.from({length:totalPages},(_,i)=>i+1).map(p=>(
                <button key={p} onClick={()=>setPage(p)} style={{width:36,height:36,borderRadius:9,border:"2px solid",borderColor:p===page?"var(--primary)":"#e2e8f0",background:p===page?"rgba(242,140,40,0.1)":"#fff",cursor:"pointer",fontWeight:800,fontSize:13,color:p===page?"#d97820":"#64748b"}}>{p}</button>
              ))}
              <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} style={{width:36,height:36,borderRadius:9,border:"2px solid #e2e8f0",background:page===totalPages?"#f8fafc":"#fff",cursor:page===totalPages?"default":"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:page===totalPages?"#cbd5e1":"#475569"}}><ChevronRight size={16}/></button>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="go-overlay" onClick={()=>setShowModal(false)}>
          <div className="go-modal" onClick={e=>e.stopPropagation()}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
              <h2 className="go-modal-title" style={{margin:0}}>📋 Publier une offre</h2>
              <button onClick={()=>setShowModal(false)} style={{border:"none",background:"#f1f5f9",borderRadius:9,width:32,height:32,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"#64748b"}}><X size={16}/></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="go-field"><label>Titre du poste *</label><input required placeholder="ex: Développeur Fullstack" onChange={e=>setFormData({...formData,titre:e.target.value})}/></div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:15}}>
                <div className="go-field"><label>Type de contrat</label><select onChange={e=>setFormData({...formData,typeContrat:e.target.value})}><option>CDI</option><option>STAGE</option><option>CDD</option><option>FREELANCE</option></select></div>
                <div className="go-field"><label>Localisation *</label><input required placeholder="ex: Tunis" onChange={e=>setFormData({...formData,localisation:e.target.value})}/></div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:15}}>
                <div className="go-field"><label>Salaire Min</label><input type="number" placeholder="1500" onChange={e=>setFormData({...formData,salaireMin:e.target.value})}/></div>
                <div className="go-field"><label>Salaire Max</label><input type="number" placeholder="3000" onChange={e=>setFormData({...formData,salaireMax:e.target.value})}/></div>
                <div className="go-field"><label>Devise</label><select onChange={e=>setFormData({...formData,devise:e.target.value})} defaultValue="TND"><option value="TND">TND</option><option value="EUR">EUR</option><option value="USD">USD</option><option value="GBP">GBP</option><option value="CAD">CAD</option><option value="CHF">CHF</option><option value="MAD">MAD</option><option value="DZD">DZD</option></select></div>
                <div className="go-field"><label>Nb. postes</label><input type="number" min="1" defaultValue="1" onChange={e=>setFormData({...formData,nombrePostes:parseInt(e.target.value)})}/></div>
              </div>
              <div className="go-field"><label>Date d'expiration *</label><input type="date" required min={new Date().toISOString().split("T")[0]} onChange={e=>setFormData({...formData,dateExpiration:e.target.value})}/></div>
              <div className="go-field"><label>Description</label><textarea rows="4" placeholder="Décrivez le poste..." onChange={e=>setFormData({...formData,description:e.target.value})}/></div>
              <div style={{display:"flex",gap:12}}>
                <button type="submit" className="go-btn-add" style={{flex:1,justifyContent:"center"}}><Plus size={18}/> Publier l'offre</button>
                <button type="button" onClick={()=>setShowModal(false)} style={{padding:"12px 20px",borderRadius:12,border:"2px solid #e2e8f0",background:"#fff",cursor:"pointer",fontWeight:600,color:"#64748b"}}>Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editOffre && (
        <div className="go-overlay" onClick={()=>setEditOffre(null)}>
          <div className="go-modal" onClick={e=>e.stopPropagation()}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
              <h2 className="go-modal-title" style={{margin:0}}>✏️ Modifier l'offre</h2>
              <button onClick={()=>setEditOffre(null)} style={{border:"none",background:"#f1f5f9",borderRadius:9,width:32,height:32,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"#64748b"}}><X size={16}/></button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="go-field"><label>Titre du poste *</label><input required value={editForm.titre} onChange={e=>setEditForm({...editForm,titre:e.target.value})}/></div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:15}}>
                <div className="go-field"><label>Type de contrat</label><select value={editForm.typeContrat} onChange={e=>setEditForm({...editForm,typeContrat:e.target.value})}><option>CDI</option><option>STAGE</option><option>CDD</option><option>FREELANCE</option></select></div>
                <div className="go-field"><label>Localisation *</label><input required value={editForm.localisation} onChange={e=>setEditForm({...editForm,localisation:e.target.value})}/></div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:15}}>
                <div className="go-field"><label>Salaire Min</label><input type="number" value={editForm.salaireMin} onChange={e=>setEditForm({...editForm,salaireMin:e.target.value})}/></div>
                <div className="go-field"><label>Salaire Max</label><input type="number" value={editForm.salaireMax} onChange={e=>setEditForm({...editForm,salaireMax:e.target.value})}/></div>
                <div className="go-field"><label>Devise</label><select value={editForm.devise||"TND"} onChange={e=>setEditForm({...editForm,devise:e.target.value})}><option value="TND">TND</option><option value="EUR">EUR</option><option value="USD">USD</option><option value="GBP">GBP</option><option value="CAD">CAD</option><option value="CHF">CHF</option><option value="MAD">MAD</option><option value="DZD">DZD</option></select></div>
                <div className="go-field"><label>Nb. postes</label><input type="number" min="1" value={editForm.nombrePostes} onChange={e=>setEditForm({...editForm,nombrePostes:parseInt(e.target.value)})}/></div>
              </div>
              <div className="go-field"><label>Date d'expiration *</label><input type="date" required value={editForm.dateExpiration} min={new Date().toISOString().split("T")[0]} onChange={e=>setEditForm({...editForm,dateExpiration:e.target.value})}/></div>
              <div className="go-field"><label>Description</label><textarea rows="4" value={editForm.description} onChange={e=>setEditForm({...editForm,description:e.target.value})}/></div>
              <div style={{display:"flex",gap:12}}>
                <button type="submit" disabled={savingEdit} style={{flex:1,padding:"13px 20px",borderRadius:12,background:"#0f172a",color:"#fff",border:"none",fontWeight:700,fontSize:14,cursor:savingEdit?"default":"pointer",opacity:savingEdit?0.7:1,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                  {savingEdit?"Enregistrement...":<><Pencil size={16}/> Enregistrer</>}
                </button>
                <button type="button" onClick={()=>setEditOffre(null)} style={{padding:"12px 20px",borderRadius:12,border:"2px solid #e2e8f0",background:"#fff",cursor:"pointer",fontWeight:600,color:"#64748b"}}>Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPayment && (
        <PaymentModal
          offresCount={offres.length}
          onClose={() => setShowPayment(false)}
          onSuccess={async (result) => {
            try {
              if (result && result.quotaTotal !== undefined) {
                setQuotaTotal(result.quotaTotal);
              }
              setShowPayment(false);
              setShowModal(true);
            } catch (error) {
              console.error("Erreur mise à jour quota:", error);
            }
          }}
        />
      )}
    </>
  );
}