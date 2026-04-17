// ============================================================
// CandidaturesList.jsx — Liste candidats + tri + statut
// ============================================================
import React, { useRef } from "react";
import { Search, Eye, ChevronDown, MapPin, FileText, Download } from "lucide-react";
import api from "../../api/axiosConfig";
import { getStatutBadge, getScoreColor, getScoreBg, getExpiryBadge } from "./sharedGestion";

const ITEMS_PER_PAGE = 10;

// ── Composant Pagination ──
function PaginationBar({ total, page, setPage }) {
  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);
  if (totalPages <= 1) return null;
  const start = (page - 1) * ITEMS_PER_PAGE + 1;
  const end   = Math.min(page * ITEMS_PER_PAGE, total);
  const getPages = () => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (page <= 3) return [1, 2, 3, 4, 5];
    if (page >= totalPages - 2) return [totalPages-4, totalPages-3, totalPages-2, totalPages-1, totalPages];
    return [page-2, page-1, page, page+1, page+2];
  };
  const base = { width:34, height:34, borderRadius:8, border:"1px solid #e2e8f0", background:"#fff", color:"#334155", fontWeight:600, fontSize:13, cursor:"pointer" };
  const active = { ...base, background:"#0f172a", color:"#fff", border:"none", fontWeight:800 };
  const nav = { ...base, padding:"0 10px", width:"auto", fontSize:12 };
  const navDis = { ...nav, background:"#f8fafc", color:"#cbd5e1", cursor:"not-allowed" };
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"flex-end", gap:6, marginTop:16, flexWrap:"wrap" }}>
      <span style={{ fontSize:12, color:"#94a3b8", marginRight:8 }}>{start}–{end} sur {total}</span>
      <button style={page===1?navDis:nav} disabled={page===1} onClick={()=>setPage(p=>p-1)}>‹ Préc.</button>
      {getPages().map(n=><button key={n} style={page===n?active:base} onClick={()=>setPage(n)}>{n}</button>)}
      <button style={page===totalPages?navDis:nav} disabled={page===totalPages} onClick={()=>setPage(p=>p+1)}>Suiv. ›</button>
    </div>
  );
}

export default function CandidaturesList({
  offres,
  filteredCand,
  allCandidatures,
  candNames,
  loading,
  searchTerm,
  setSearchTerm,
  filtreOffreId,
  setFiltreOffreId,
  sortField,
  setSortField,
  sortDir,
  setSortDir,
  openSortField,
  setOpenSortField,
  openStatutId,
  setOpenStatutId,
  onOpenDetail,
  handleUpdateStatutCand,
  onSuiviVisa,
}) {
  const statutRef = useRef(null);
  const sortDropdownRef = useRef(null);
  const [page, setPage] = React.useState(1);

  // Reset page on filter change
  React.useEffect(() => { setPage(1); }, [searchTerm, filtreOffreId, sortField, sortDir]);

  const pagedCand = filteredCand.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const getCandName = (c) => {
    // ✅ Le backend enrichit déjà avec candidatPrenom + candidatNom
    const fromEnriched = [c.candidatPrenom, c.candidatNom].filter(Boolean).join(" ");
    if (fromEnriched) return fromEnriched;
    // Fallback candNames (chargé séparément)
    const d = candNames[c.candidatId];
    if (!d) return `Candidat #${c.candidatId}`;
    const full = [d.prenom, d.nom].filter(Boolean).join(" ");
    return full || d.email || `Candidat #${c.candidatId}`;
  };

  const sortOptions = {
    date: [
      { dir: "desc", label: "Plus récentes d'abord", icon: "🆕" },
      { dir: "asc", label: "Plus anciennes d'abord", icon: "📅" },
    ],
    score: [
      { dir: "desc", label: "Score le plus élevé", icon: "⬆️" },
      { dir: "asc", label: "Score le plus bas", icon: "⬇️" },
    ],
    statut: [
      { dir: "asc", label: "Acceptées en premier", icon: "✅" },
      { dir: "desc", label: "En attente en premier", icon: "⏳" },
      { dir: "none", label: "Refusées en premier", icon: "❌" },
    ],
  };

  const applySortOption = (field, dir) => { setSortField(field); setSortDir(dir); setOpenSortField(null); };

  const StatutDropdown = ({ cand }) => (
    <div className="go-statut-wrap" ref={openStatutId === cand.id ? statutRef : null}>
      <button onClick={e => { e.stopPropagation(); setOpenStatutId(openStatutId === cand.id ? null : cand.id); }}
        style={{ border: "none", background: "none", cursor: "pointer", padding: 0, display: "flex", alignItems: "center", gap: 4 }}>
        {getStatutBadge(cand.statut)}
        <ChevronDown size={12} color="#94a3b8" style={{ flexShrink: 0 }} />
      </button>
      {openStatutId === cand.id && (
        <div className="go-statut-dropdown">
          {[
            { val: "EN_ATTENTE", label: "En attente ⏳", color: "#d97706" },
            { val: "ACCEPTEE", label: "Acceptée ✅", color: "#d97820" },
            { val: "REFUSEE", label: "Refusée ❌", color: "#dc2626" },
          ].map(opt => (
            <div key={opt.val} className="go-statut-option"
              style={{ color: cand.statut === opt.val ? opt.color : "#334155", fontWeight: cand.statut === opt.val ? 800 : 600 }}
              onClick={e => { e.stopPropagation(); handleUpdateStatutCand(cand.id, opt.val); }}>
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const SortDropdownTh = ({ field, label }) => {
    const isOpen = openSortField === field;
    const isActive = sortField === field;
    const opts = sortOptions[field] || [];
    return (
      <th className="go-sort-th">
        <div className="go-sort-wrap" ref={isOpen ? sortDropdownRef : null}>
          <div className={`go-sort-th-inner${isActive ? " active" : ""}`}
            onClick={e => { e.stopPropagation(); setOpenSortField(isOpen ? null : field); }}>
            {label}
            <span className={`go-sort-chevron${isOpen ? " open" : ""}`}>
              <svg width="10" height="6" viewBox="0 0 10 6"><path d="M1 1L5 5L9 1" stroke={isActive ? "#14b8a6" : "#94a3b8"} strokeWidth="1.8" fill="none" strokeLinecap="round" /></svg>
            </span>
          </div>
          {isOpen && (
            <div className="go-sort-dropdown" onClick={e => e.stopPropagation()}>
              {opts.map(opt => {
                const selected = isActive && (opt.dir === "none" ? sortDir === "none" : sortDir === opt.dir);
                return (
                  <div key={opt.dir} className={`go-sort-option${selected ? " selected" : ""}`}
                    onClick={() => { if (opt.dir === "none") { setSortField("statut_refusee"); setSortDir("asc"); setOpenSortField(null); } else applySortOption(field, opt.dir); }}>
                    <span className="go-sort-option-icon">{opt.icon}</span>
                    {opt.label}
                    {selected && <span style={{ marginLeft: "auto", color: "#14b8a6" }}>✓</span>}
                  </div>
                );
              })}
              {isActive && (
                <div className="go-sort-option" style={{ borderTop: "1px solid #f1f5f9", color: "#94a3b8", fontWeight: 500 }}
                  onClick={() => { setSortField(null); setSortDir("asc"); setOpenSortField(null); }}>
                  <span className="go-sort-option-icon">↩️</span> Annuler le tri
                </div>
              )}
            </div>
          )}
        </div>
      </th>
    );
  };

  return (
    <>
      <header className="go-header">
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.5px" }}>Candidatures 👥</h1>
          <p style={{ color: "#64748b", fontSize: 14, marginTop: 4 }}>{allCandidatures.length} candidature(s) reçues</p>
        </div>
      </header>

      <div style={{ display: "flex", gap: 12, marginBottom: 24, alignItems: "center" }}>
        <div className="go-search-wrapper" style={{ flex: 1, marginBottom: 0 }}>
          <Search size={18} style={{ position: "absolute", left: 15, top: 13, color: "#94a3b8" }} />
          <input className="go-search-input" placeholder="Rechercher par offre..." onChange={e => setSearchTerm(e.target.value)} />
        </div>
        <select className="go-filter-select" value={filtreOffreId} onChange={e => setFiltreOffreId(e.target.value)}>
          <option value="tous">Toutes les offres</option>
          {offres.map(o => <option key={o.id} value={String(o.id)}>{o.titre}</option>)}
        </select>
      </div>

      <div className="go-card-table">
        {loading ? <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Chargement...</div> : (
          <table className="go-table">
            <thead>
              <tr>
                <th>Candidat</th>
                <th>Offre</th>
                <SortDropdownTh field="date" label="Date" />
                <SortDropdownTh field="score" label="Score IA" />
                <SortDropdownTh field="statut" label="Statut" />
                <th style={{ textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredCand.length === 0
                ? <tr><td colSpan={6} style={{ textAlign: "center", padding: 40, color: "#94a3b8" }}>Aucune candidature</td></tr>
                : pagedCand.map(c => (
                  <tr key={c.id} onClick={() => onOpenDetail(c)}>
                    <td>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>{getCandName(c)}</div>
                      {(c.candidatEmail || candNames[c.candidatId]?.email) && (
                        <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                          {c.candidatEmail || candNames[c.candidatId]?.email}
                        </div>
                      )}
                    </td>
                    <td style={{ color: "#64748b", fontSize: 13 }}>{c.offreTitre}</td>
                    <td style={{ color: "#64748b", fontSize: 13 }}>{new Date(c.dateEnvoi).toLocaleDateString("fr-FR")}</td>
                    <td>
                      {c.score != null ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{ width: 36, height: 36, borderRadius: 10, background: getScoreBg(c.score), display: "flex", alignItems: "center", justifyContent: "center", border: `2px solid ${getScoreColor(c.score)}22` }}>
                            <span style={{ fontSize: 11, fontWeight: 900, color: getScoreColor(c.score) }}>{Math.round(c.score)}%</span>
                          </div>
                        </div>
                      ) : <span style={{ color: "#94a3b8" }}>—</span>}
                    </td>
                    <td onClick={e => e.stopPropagation()}><StatutDropdown cand={c} /></td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        {c.cvId && (
                          <button
                            onClick={async e => {
                              e.stopPropagation();
                              try {
                                const res = await api.get(`/candidatures/${c.id}/cv`, { responseType: "blob" });
                                const blob = new Blob([res.data], { type: res.headers["content-type"] || "application/pdf" });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement("a");
                                a.href = url;
                                a.download = `CV_${c.candidatNom || c.candidatId}_${c.id}.pdf`;
                                document.body.appendChild(a); a.click();
                                document.body.removeChild(a); URL.revokeObjectURL(url);
                              } catch { alert("Erreur téléchargement CV"); }
                            }}
                            style={{ border: "none", background: "#f0fdf4", color: "#d97820", cursor: "pointer", padding: "8px 10px", borderRadius: 8, fontWeight: 700, fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}
                            title="Télécharger CV"
                          >
                            <Download size={13} /> CV
                          </button>
                        )}
                        <button onClick={e => { e.stopPropagation(); onOpenDetail(c); }}
                          style={{ border: "none", background: "#f0fdf4", color: "#d97820", cursor: "pointer", padding: "8px 14px", borderRadius: 8, fontWeight: 700, fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <Eye size={14} /> Voir
                        </button>
                        {c.statut === "ACCEPTEE" && onSuiviVisa && (
                          <button onClick={e => { e.stopPropagation(); onSuiviVisa(c); }}
                            style={{ border: "none", background: "#eff6ff", color: "#2563eb", cursor: "pointer", padding: "8px 14px", borderRadius: 8, fontWeight: 700, fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}>
                            ✈️ Suivi visa
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}