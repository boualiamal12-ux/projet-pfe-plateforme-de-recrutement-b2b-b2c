// ============================================================
// Statistiques.jsx — Graphiques et indicateurs de recrutement
// ============================================================
import React from "react";
import { getScoreColor } from "./sharedGestion";

export default function Statistiques({
  allCandidatures,
  offres,
  nbAcceptees,
  nbRefusees,
  nbAttente,
  tauxAccept,
  scoreMoyen,
}) {
  return (
    <>
      <header className="go-header">
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.5px" }}>Statistiques 📊</h1>
          <p style={{ color: "#64748b", fontSize: 14, marginTop: 4 }}>Vue d'ensemble de vos recrutements</p>
        </div>
      </header>

      <div className="go-stats-5">
        {[
          { label: "Total candidatures", val: allCandidatures.length, color: "#0f172a" },
          { label: "✅ Acceptées", val: nbAcceptees, color: "#d97820" },
          { label: "❌ Refusées", val: nbRefusees, color: "#dc2626" },
          { label: "⏳ En attente", val: nbAttente, color: "#d97706" },
          { label: "🤖 Score moyen", val: scoreMoyen != null ? `${scoreMoyen}%` : "—", color: scoreMoyen != null ? getScoreColor(scoreMoyen) : "#94a3b8" }
        ].map(s => (
          <div key={s.label} className="go-stat-card-sm">
            <p style={{ fontSize: 12, color: "#64748b", fontWeight: 700, marginBottom: 8 }}>{s.label}</p>
            <h3 style={{ fontSize: 28, fontWeight: 900, color: s.color }}>{s.val}</h3>
          </div>
        ))}
      </div>

      {/* Taux d'acceptation */}
      <div style={{ background: "#fff", borderRadius: 20, border: "1px solid #e2e8f0", padding: 28, marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3 style={{ fontWeight: 800, fontSize: 16 }}>Taux d'acceptation</h3>
          <span style={{ fontSize: 28, fontWeight: 900, color: tauxAccept >= 50 ? "#d97820" : "#d97706" }}>{tauxAccept}%</span>
        </div>
        <div className="go-taux-bar">
          <div style={{ height: "100%", width: `${tauxAccept}%`, background: tauxAccept >= 50 ? "#d97820" : "#d97706", borderRadius: 99, transition: "width 1s ease" }} />
        </div>
        <div style={{ display: "flex", gap: 24, marginTop: 16 }}>
          {[
            { color: "#d97820", label: `Acceptées: ${nbAcceptees}` },
            { color: "#dc2626", label: `Refusées: ${nbRefusees}` },
            { color: "#d97706", label: `En attente: ${nbAttente}` }
          ].map(x => (
            <div key={x.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: x.color }} />
              <span style={{ fontSize: 13, color: "#64748b" }}>{x.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Candidatures par offre */}
      <div style={{ background: "#fff", borderRadius: 20, border: "1px solid #e2e8f0", padding: 28 }}>
        <h3 style={{ fontWeight: 800, fontSize: 16, marginBottom: 20 }}>Candidatures par offre</h3>
        {offres.map(o => {
          const cands = allCandidatures.filter(c => String(c.offreId) === String(o.id));
          const pct = allCandidatures.length > 0 ? Math.round((cands.length / allCandidatures.length) * 100) : 0;
          return (
            <div key={o.id} style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{o.titre}</span>
                <span style={{ fontSize: 13, fontWeight: 800, color: "var(--primary-cyan)" }}>{cands.length}</span>
              </div>
              <div style={{ width: "100%", height: 8, background: "#f1f5f9", borderRadius: 99, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: "var(--primary-cyan)", borderRadius: 99 }} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
