import React, { useRef } from "react";
import {
  Building2, Users, Search, Trash2, Edit, Clock,
  ChevronDown, Filter, CheckCircle2, Eye, Ban, RefreshCw, MapPin, Briefcase, X,
  AlertTriangle
} from "lucide-react";
import { EntLogo, PaginationBar } from "./AdminShared";

// ══════════════════════════════════════════════════════════════
// Page Entreprises
// ══════════════════════════════════════════════════════════════
export default function EntreprisesPage({
  entreprises, candidats,
  maxOffres = 20,
  searchTerm, setSearchTerm,
  filterStatus, setFilterStatus,
  onRefresh, onValidate, onDelete, onEdit, onViewDetail,
  page, setPage,
}) {
  const ITEMS_PER_PAGE = 8;
  const filterRef = useRef(null);
  const [showFilter, setShowFilter] = React.useState(false);

  React.useEffect(() => {
    const h = e => { if (filterRef.current && !filterRef.current.contains(e.target)) setShowFilter(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const pendingCount    = entreprises.filter(e => !e.validated).length;
  const overLimitCount  = entreprises.filter(e => (e.nombreOffres ?? 0) > maxOffres).length;

  const filtered = entreprises.filter(e => {
    const match = (e.email || "").toLowerCase().includes(searchTerm.toLowerCase())
      || (e.nomEntreprise || "").toLowerCase().includes(searchTerm.toLowerCase());
    if (filterStatus === "validated")  return match && e.validated;
    if (filterStatus === "pending")    return match && !e.validated;
    if (filterStatus === "overlimit")  return match && (e.nombreOffres ?? 0) > maxOffres;
    return match;
  });

  return (<>
    <header className="ad-topbar">
      <div>
        <h1 className="ad-page-title">Gestion des <span>Entreprises</span></h1>
        <p className="ad-page-sub">{entreprises.length} entreprises · {pendingCount} en attente{overLimitCount > 0 ? ` · ${overLimitCount} hors quota` : ""}</p>
      </div>
      <div className="ad-topbar-right">
        <div className="ad-search-bar">
          <Search size={16} color="#94a3b8"/>
          <input placeholder="Rechercher une entreprise..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}/>
        </div>
        <div className="ad-filter-wrap" ref={filterRef}>
          <button className={`ad-filter-btn ${filterStatus !== "all" ? "active" : ""}`} onClick={() => setShowFilter(v => !v)}>
            <Filter size={14}/>
            {filterStatus === "all"       ? "Tous"
             : filterStatus === "validated" ? "Validés"
             : filterStatus === "pending"   ? "En attente"
             : "Hors quota"}
            <ChevronDown size={13}/>
          </button>
          {showFilter && (
            <div className="ad-filter-dropdown">
              {[
                { val:"all",       label:"Tous" },
                { val:"validated", label:"Validés" },
                { val:"pending",   label:"En attente" },
                { val:"overlimit", label:`⚠️ Hors quota (>${maxOffres} offres)` },
              ].map(o => (
                <div key={o.val} className={`ad-filter-option ${filterStatus === o.val ? "selected" : ""}`}
                  onClick={() => { setFilterStatus(o.val); setShowFilter(false); }}>
                  {o.label}
                </div>
              ))}
            </div>
          )}
        </div>
        <button className="ad-filter-btn" onClick={onRefresh}><RefreshCw size={14}/></button>
      </div>
    </header>

    {/* Alerte hors quota */}
    {overLimitCount > 0 && (
      <div style={{ background:"rgba(239,68,68,0.06)", border:"1.5px solid rgba(239,68,68,0.2)", borderRadius:14, padding:"14px 20px", marginBottom:20, display:"flex", alignItems:"center", gap:12 }}>
        <AlertTriangle size={18} color="#ef4444"/>
        <div>
          <div style={{ fontWeight:700, fontSize:14, color:"#dc2626" }}>
            {overLimitCount} entreprise(s) ont dépassé le quota de {maxOffres} offres
          </div>
          <div style={{ fontSize:13, color:"#64748b" }}>
            Ces entreprises ont été automatiquement désactivées. Vous pouvez les réactiver manuellement si nécessaire.
          </div>
        </div>
        <button className="ad-filter-btn" style={{ marginLeft:"auto", whiteSpace:"nowrap" }}
          onClick={() => setFilterStatus("overlimit")}>
          Voir les concernées
        </button>
      </div>
    )}

    {/* Stats */}
    <div className="ad-stats">
      <div className="ad-stat"><div className="ad-stat-icon cyan"><Building2 size={22}/></div><div><div className="ad-stat-val">{entreprises.length}</div><div className="ad-stat-label">Entreprises</div></div></div>
      <div className="ad-stat"><div className="ad-stat-icon green"><CheckCircle2 size={22}/></div><div><div className="ad-stat-val">{entreprises.filter(e => e.validated).length}</div><div className="ad-stat-label">Validées</div></div></div>
      <div className="ad-stat"><div className="ad-stat-icon amber"><Clock size={22}/></div><div><div className="ad-stat-val">{pendingCount}</div><div className="ad-stat-label">En attente</div></div></div>
      <div className="ad-stat" style={{ cursor: overLimitCount > 0 ? "pointer" : "default" }} onClick={() => overLimitCount > 0 && setFilterStatus("overlimit")}>
        <div className="ad-stat-icon" style={{ background: overLimitCount > 0 ? "rgba(239,68,68,0.1)" : "rgba(242,140,40,0.1)", color: overLimitCount > 0 ? "#ef4444" : "#F28C28" }}>
          {overLimitCount > 0 ? <AlertTriangle size={22}/> : <Users size={22}/>}
        </div>
        <div>
          <div className="ad-stat-val">{overLimitCount > 0 ? overLimitCount : candidats.length}</div>
          <div className="ad-stat-label">{overLimitCount > 0 ? "Hors quota" : "Candidats"}</div>
        </div>
      </div>
    </div>

    <div className="ad-cards-header">
      <span className="ad-cards-title">Liste des entreprises</span>
      <span className="ad-cards-count">{filtered.length} résultat(s)</span>
    </div>

    {filtered.length === 0 ? (
      <div className="ad-empty">
        <div className="ad-empty-icon"><Building2 size={28}/></div>
        <p style={{ fontWeight:600 }}>Aucune entreprise trouvée</p>
      </div>
    ) : (<>
      <div className="ad-cards-grid">
        {filtered.slice((page-1)*ITEMS_PER_PAGE, page*ITEMS_PER_PAGE).map(ent => {
          const isOverLimit = (ent.nombreOffres ?? 0) > maxOffres;
          return (
            <div className="ad-ent-card" key={ent.id} style={isOverLimit ? { border:"1.5px solid rgba(239,68,68,0.35)", boxShadow:"0 0 0 3px rgba(239,68,68,0.06)" } : {}}>
              <div className="ad-ent-card-top">
                <EntLogo id={ent.id} nom={ent.nomEntreprise || ent.email}/>
                <div className="ad-ent-info">
                  <div className="ad-ent-name">
                    {ent.nomEntreprise || "—"}
                    {isOverLimit && (
                      <span title={`Dépasse le quota de ${maxOffres} offres`} style={{ marginLeft:6, fontSize:11, background:"rgba(239,68,68,0.12)", color:"#dc2626", padding:"1px 7px", borderRadius:5, fontWeight:700, verticalAlign:"middle" }}>
                        ⚠️ Hors quota
                      </span>
                    )}
                  </div>
                  <div className="ad-ent-email">{ent.email}</div>
                  <div className="ad-ent-meta">
                    {ent.ville   && <span className="ad-ent-tag"><MapPin size={11}/>{ent.ville}</span>}
                    {ent.secteur && <span className="ad-ent-tag"><Briefcase size={11}/>{ent.secteur}</span>}
                  </div>
                </div>
                <div className={`ad-status-dot ${ent.validated ? "valid" : "pending"}`}/>
              </div>
              <div className="ad-ent-card-mid">
                <div className="ad-ent-stat">
                  <div className="ad-ent-stat-val" style={isOverLimit ? { color:"#dc2626" } : {}}>
                    {ent.nombreOffres ?? 0}
                    {isOverLimit && <span style={{ fontSize:10, marginLeft:2 }}>/{maxOffres}</span>}
                  </div>
                  <div className="ad-ent-stat-label">Offres</div>
                </div>
                <div className="ad-ent-stat"><div className="ad-ent-stat-val">{ent.nombreCandidatures ?? 0}</div><div className="ad-ent-stat-label">Candidatures</div></div>
                <div className="ad-ent-stat"><div className="ad-ent-stat-val">{ent.taille || "—"}</div><div className="ad-ent-stat-label">Taille</div></div>
              </div>
              <div className="ad-ent-card-bot">
                {isOverLimit
                  ? <span style={{ fontSize:12, fontWeight:700, background:"rgba(239,68,68,0.1)", color:"#dc2626", padding:"3px 10px", borderRadius:8, border:"1px solid rgba(239,68,68,0.2)" }}>
                      🚫 Quota dépassé
                    </span>
                  : <span className={ent.validated ? "ad-badge-valid" : "ad-badge-pending"}>
                      {ent.validated ? "✓ Validé" : "⏳ En attente"}
                    </span>
                }
                <div className="ad-card-actions">
                  <button className="ad-act-btn view" title="Voir les détails" onClick={() => onViewDetail(ent.id)}><Eye size={15}/></button>
                  {!ent.validated
                    ? <button className="ad-act-btn validate" title="Valider" onClick={() => onValidate(ent)}><CheckCircle2 size={15}/></button>
                    : <button className="ad-act-btn suspend"  title="Suspendre" onClick={() => onValidate(ent)}><Ban size={15}/></button>}
                  <button className="ad-act-btn edit"  title="Modifier"   onClick={() => onEdit(ent)}><Edit size={15}/></button>
                  <button className="ad-act-btn del"   title="Supprimer"  onClick={() => onDelete(ent.id, "entreprise")}><Trash2 size={15}/></button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <PaginationBar total={filtered.length} page={page} setPage={setPage} itemsPerPage={ITEMS_PER_PAGE}/>
    </>)}
  </>);
}