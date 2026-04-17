// ============================================================
// FavorisView.jsx — Offres sauvegardées (favoris) du candidat
// ============================================================
import React from "react";
import { Heart, MapPin, Sparkles } from "lucide-react";
import EntrepriseAvatar from "./EntrepriseAvatar";

export default function FavorisView({
  favoris,
  dejaCandidature,
  mesCandidatures,
  onSelectOffre,
  onOpenModal,
  onToggleFavori,
}) {
  return (
    <>
      {/* ── Header ── */}
      <div className="dc-welcome-banner">
        <div>
          <div className="dc-welcome-name">Mes favoris ❤️</div>
          <div className="dc-welcome-sub">
            {favoris.length === 0
              ? "Aucune offre sauvegardée pour l'instant"
              : `${favoris.length} offre${favoris.length > 1 ? "s" : ""} sauvegardée${favoris.length > 1 ? "s" : ""}`}
          </div>
        </div>
      </div>

      {/* ── Stats rapides ── */}
      {favoris.length > 0 && (
        <div className="dc-stats" style={{ gridTemplateColumns: "repeat(2,1fr)", marginBottom: 28 }}>
          <div className="dc-stat">
            <div className="dc-stat-icon" style={{ background: "#fdf2f8", color: "#ec4899" }}>
              <Heart size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: 24, fontWeight: 800, color: "#ec4899" }}>{favoris.length}</h3>
              <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>Offres sauvegardées</p>
            </div>
          </div>
          <div className="dc-stat">
            <div className="dc-stat-icon" style={{ background: "#f0fdf4", color: "#d97820" }}>
              <span style={{ fontSize: 18 }}>✅</span>
            </div>
            <div>
              <h3 style={{ fontSize: 24, fontWeight: 800, color: "#d97820" }}>
                {favoris.filter(f => dejaCandidature?.has(f.id)).length}
              </h3>
              <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>Déjà postulé</p>
            </div>
          </div>
        </div>
      )}

      {/* ── Liste ── */}
      {favoris.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 20px", color: "var(--muted)" }}>
          <Heart size={48} style={{ marginBottom: 16, opacity: 0.2 }} />
          <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Pas encore de favoris</p>
          <p style={{ fontSize: 13 }}>Cliquez sur le ❤️ sur une offre pour la sauvegarder ici</p>
        </div>
      ) : (
        <div className="dc-grid">
          {favoris.map(o => (
            <div key={o.id} className="dc-card" onClick={() => onSelectOffre(o)}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                <div className="dc-card-header">
                  <EntrepriseAvatar entrepriseId={o.entrepriseId} nomEntreprise={o.nomEntreprise} size={42} />
                  <div>
                    <div className="dc-card-title">{o.titre}</div>
                    {o.nomEntreprise && <div className="dc-card-company">🏢 {o.nomEntreprise}</div>}
                    <div className="dc-card-loc"><MapPin size={11} style={{ verticalAlign: "middle" }} /> {o.localisation}</div>
                  </div>
                </div>
                {/* Bouton retirer favori */}
                <button
                  onClick={e => onToggleFavori(o, e)}
                  title="Retirer des favoris"
                  style={{
                    background: "#fdf2f8", border: "none", borderRadius: 10,
                    padding: "6px 8px", cursor: "pointer", color: "#ec4899",
                    display: "flex", alignItems: "center", flexShrink: 0,
                    transition: "0.2s",
                  }}
                >
                  <Heart size={16} fill="#ec4899" />
                </button>
              </div>

              <div className="dc-card-tags">
                <span className="dc-tag dc-tag-contrat">{o.typeContrat}</span>
                {o.nombrePostes && <span className="dc-tag dc-tag-postes">👥 {o.nombrePostes} poste(s)</span>}
                {o.salaireMin && o.salaireMax && (
                  <span className="dc-tag dc-tag-salaire">💰 {o.salaireMin}–{o.salaireMax} DT</span>
                )}
                {o.dateExpiration && (
                  <span className="dc-tag" style={{ background: "#f1f5f9", color: "#64748b" }}>
                    ⏰ {new Date(o.dateExpiration).toLocaleDateString("fr-FR")}
                  </span>
                )}
                {dejaCandidature?.has(o.id) && (
                  <span style={{ background: "#f0fdf4", color: "#d97820", fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 8 }}>
                    ✅ Postulé
                  </span>
                )}
              </div>

              <div className="dc-card-footer">
                <span style={{ fontSize: 12, color: "var(--muted)" }}>Voir détails →</span>
                <button
                  className="dc-btn-postuler"
                  disabled={dejaCandidature?.has(o.id)}
                  onClick={e => { e.stopPropagation(); onOpenModal(o); }}
                >
                  {dejaCandidature?.has(o.id) ? "Postulé ✅" : "Postuler"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
