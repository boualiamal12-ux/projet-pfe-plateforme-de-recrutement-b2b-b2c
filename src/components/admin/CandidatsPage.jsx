import React from "react";
import { Users, Search, Trash2, Eye, MapPin } from "lucide-react";
import { PaginationBar } from "./AdminShared";

// ══════════════════════════════════════════════════════════════
// Page Candidats
// ══════════════════════════════════════════════════════════════
export default function CandidatsPage({
  candidats,
  searchTerm, setSearchTerm,
  onDelete, onViewDetail,
  page, setPage,
}) {
  const ITEMS_PER_PAGE = 8;

  const filtered = candidats.filter(c =>
    (c.email || "").toLowerCase().includes(searchTerm.toLowerCase())
    || (c.nom  || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (<>
    <header className="ad-topbar">
      <div>
        <h1 className="ad-page-title">Gestion des <span>Candidats</span></h1>
        <p className="ad-page-sub">{candidats.length} candidats enregistrés</p>
      </div>
      <div className="ad-topbar-right">
        <div className="ad-search-bar">
          <Search size={16} color="#94a3b8"/>
          <input placeholder="Rechercher un candidat..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}/>
        </div>
      </div>
    </header>

    <div className="ad-cards-header">
      <span className="ad-cards-title">Liste des candidats</span>
      <span className="ad-cards-count">{filtered.length} résultat(s)</span>
    </div>

    {filtered.length === 0 ? (
      <div className="ad-empty">
        <div className="ad-empty-icon"><Users size={28}/></div>
        <p style={{ fontWeight:600 }}>Aucun candidat trouvé</p>
      </div>
    ) : (<>
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {filtered.slice((page-1)*ITEMS_PER_PAGE, page*ITEMS_PER_PAGE).map(cand => (
          <div className="ad-cand-card" key={cand.id} onClick={() => onViewDetail(cand.id)}>
            <div className="ad-cand-avatar-fallback">
              {(cand.nom || cand.email || "?")[0].toUpperCase()}
            </div>
            <div className="ad-cand-info">
              <div className="ad-cand-name">
                {cand.nom && cand.prenom ? `${cand.prenom} ${cand.nom}` : cand.email}
              </div>
              <div className="ad-cand-email">{cand.email}</div>
              <div className="ad-cand-meta">
                {cand.ville && <span className="ad-ent-tag"><MapPin size={11}/>{cand.ville}</span>}
              </div>
            </div>
            <span style={{ display:"flex", alignItems:"center", gap:6, fontSize:12, color:"#26c1c9", fontWeight:600, flexShrink:0 }}>
              <Eye size={14}/> Voir le profil
            </span>
            <div className="ad-cand-actions" onClick={e => e.stopPropagation()}>
              <button className="ad-act-btn del" onClick={() => onDelete(cand.id, "candidat")}><Trash2 size={15}/></button>
            </div>
          </div>
        ))}
      </div>
      <PaginationBar total={filtered.length} page={page} setPage={setPage} itemsPerPage={ITEMS_PER_PAGE}/>
    </>)}
  </>);
}