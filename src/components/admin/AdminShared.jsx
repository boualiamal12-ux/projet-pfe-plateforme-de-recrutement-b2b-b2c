import React, { useState } from "react";
import { API } from "./adminStyles";

// ── Logo entreprise avec fallback initiale ──
export function EntLogo({ id, nom, size = 52, radius = 14 }) {
  const [err, setErr] = useState(false);
  const letter = (nom || "?")[0].toUpperCase();
  const style = { width: size, height: size, borderRadius: radius, flexShrink: 0 };
  if (err) return <div className="ad-ent-logo-fallback" style={style}>{letter}</div>;
  return (
    <img
      className="ad-ent-logo"
      src={`${API}/entreprises/${id}/logo/view`}
      alt={nom}
      onError={() => setErr(true)}
      style={style}
    />
  );
}

// ── Pagination ──
export function PaginationBar({ total, page, setPage, itemsPerPage }) {
  const totalPages = Math.ceil(total / itemsPerPage);
  if (totalPages <= 1) return null;
  const start = (page - 1) * itemsPerPage + 1;
  const end   = Math.min(page * itemsPerPage, total);

  const getPages = () => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (page <= 3) return [1, 2, 3, 4, 5];
    if (page >= totalPages - 2) return [totalPages-4, totalPages-3, totalPages-2, totalPages-1, totalPages];
    return [page-2, page-1, page, page+1, page+2];
  };

  const base    = { width:36, height:36, borderRadius:8, border:"1px solid #e2e8f0", background:"#fff", color:"#334155", fontWeight:600, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" };
  const active  = { ...base, background:"#060b13", color:"#fff", border:"none", fontWeight:800 };
  const nav     = { ...base, padding:"0 12px", width:"auto", gap:4, fontSize:12 };
  const navDis  = { ...nav, background:"#f8fafc", color:"#cbd5e1", cursor:"not-allowed" };

  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, marginTop:24, flexWrap:"wrap" }}>
      <span style={{ fontSize:12, color:"#94a3b8", marginRight:8 }}>{start}–{end} sur {total}</span>
      <button style={page===1 ? navDis : nav} disabled={page===1} onClick={() => setPage(p => p-1)}>‹ Préc.</button>
      {getPages().map(n => <button key={n} style={page===n ? active : base} onClick={() => setPage(n)}>{n}</button>)}
      <button style={page===totalPages ? navDis : nav} disabled={page===totalPages} onClick={() => setPage(p => p+1)}>Suiv. ›</button>
    </div>
  );
}