// ============================================================
// OffresList.jsx — Liste des offres avec recherche, filtres et PAGINATION
// ============================================================
import React, { useState, useEffect } from "react";
import { Briefcase, MapPin, Search, Filter, Clock, FileText, Sparkles, ChevronLeft, ChevronRight, Heart, TrendingUp, CheckCircle, BarChart2, Bell } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { CONTRATS } from "./sharedStyles";
import EntrepriseAvatar from "./EntrepriseAvatar";


const ITEMS_PER_PAGE = 6; // Nombre d'offres par page

export default function OffresList({
  offres,
  offresFilrees,
  mesCandidatures,
  loading,
  search,
  setSearch,
  filtreContrat,
  setFiltreContrat,
  dejaCandidature,
  userId,
  nomAffiche,
  unreadCount = 0,
  onSelectOffre,
  onOpenModal,
  setView,
  favoris = [],
  onToggleFavori,
  isFavori,
}) {
  const { t, lang } = useLanguage();
  const [currentPage, setCurrentPage] = useState(1);

  // Réinitialiser la page quand les filtres changent
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filtreContrat, offresFilrees.length]);

  const totalPages = Math.ceil(offresFilrees.length / ITEMS_PER_PAGE);
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const offresPage = offresFilrees.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  const goTo = (page) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Générer les numéros de pages à afficher (max 5 boutons)
  const getPageNumbers = () => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 3) return [1, 2, 3, 4, 5];
    if (currentPage >= totalPages - 2) return [totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [currentPage - 2, currentPage - 1, currentPage, currentPage + 1, currentPage + 2];
  };

  return (
    <>
      <style>{`@keyframes bellPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.15); } }`}</style>
      {/* ── Bannière de bienvenue ── */}
      <div className="dc-welcome-banner">
        <div>
          <div className="dc-welcome-name">Bienvenue, {nomAffiche} 👋</div>
          <div className="dc-welcome-sub">Trouvez votre prochain emploi parmi {offres.length} offres disponibles</div>
        </div>
        <button
          onClick={() => setView("notifications")}
          title="Notifications"
          style={{
            position: "relative",
            background: "rgba(255,255,255,0.06)",
            border: "1.5px solid rgba(255,255,255,0.10)",
            borderRadius: 12, padding: "8px 10px",
            cursor: "pointer", display: "flex", alignItems: "center",
            color: "#94a3b8", transition: "all 0.2s",
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(242,140,40,0.15)"; e.currentTarget.style.borderColor = "rgba(242,140,40,0.4)"; e.currentTarget.style.color = "#F28C28"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.06)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.10)"; e.currentTarget.style.color = "#94a3b8"; }}
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span style={{
              position: "absolute", top: -6, right: -6,
              background: "#ef4444", color: "#fff", borderRadius: "50%",
              width: 19, height: 19, fontSize: 10, fontWeight: 800,
              display: "flex", alignItems: "center", justifyContent: "center",
              border: "2px solid #1e1e1e",
              animation: "bellPulse 1.5s ease infinite",
            }}>{unreadCount > 9 ? "9+" : unreadCount}</span>
          )}
        </button></div>

      {/* ── Stats enrichies ── */}
      <div className="dc-stats" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
        <div className="dc-stat">
          <div className="dc-stat-icon"><Briefcase size={20} /></div>
          <div>
            <h3 style={{ fontSize: 24, fontWeight: 800 }}>{offres.length}</h3>
            <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>Offres dispo</p>
          </div>
        </div>
        <div className="dc-stat">
          <div className="dc-stat-icon" style={{ background: "#f0fdf4", color: "#d97820" }}><FileText size={20} /></div>
          <div>
            <h3 style={{ fontSize: 24, fontWeight: 800, color: "#d97820" }}>{mesCandidatures.length}</h3>
            <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>Candidatures</p>
          </div>
        </div>
        <div className="dc-stat">
          <div className="dc-stat-icon" style={{ background: "#fef3c7", color: "#d97706" }}><Clock size={20} /></div>
          <div>
            <h3 style={{ fontSize: 24, fontWeight: 800, color: "#d97706" }}>{mesCandidatures.filter(c => c.statut === "EN_ATTENTE").length}</h3>
            <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>En attente</p>
          </div>
        </div>
        <div className="dc-stat" style={{ cursor: "pointer" }} onClick={() => setView("favoris")}>
          <div className="dc-stat-icon" style={{ background: "#fdf2f8", color: "#ec4899" }}><Heart size={20} /></div>
          <div>
            <h3 style={{ fontSize: 24, fontWeight: 800, color: "#ec4899" }}>{favoris.length}</h3>
            <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>Favoris</p>
          </div>
        </div>
      </div>

      {/* ── Dashboard Charts ── */}
      {mesCandidatures.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 28 }}>

          {/* Donut: statuts candidatures */}
          <div style={{ background: "var(--white,#fff)", borderRadius: 20, padding: 24, border: "1px solid var(--border,#e2e8f0)" }}>
            <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 18, display: "flex", alignItems: "center", gap: 8 }}>
              <BarChart2 size={18} color="var(--cyan)" /> Statut de mes candidatures
            </div>
            {(() => {
              const total = mesCandidatures.length;
              const attente = mesCandidatures.filter(c => c.statut === "EN_ATTENTE").length;
              const acceptee = mesCandidatures.filter(c => c.statut === "ACCEPTEE").length;
              const refusee = mesCandidatures.filter(c => c.statut === "REFUSEE").length;
              const enCours = total - attente - acceptee - refusee;
              const bars = [
                { label: "En attente", count: attente, color: "#f59e0b", bg: "#fef3c7" },
                { label: "Acceptée", count: acceptee, color: "#F28C28", bg: "#f0fdf4" },
                { label: "Refusée", count: refusee, color: "#ef4444", bg: "#fee2e2" },
                { label: "En cours", count: enCours, color: "#3b82f6", bg: "#eff6ff" },
              ].filter(b => b.count > 0);
              return (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {bars.map(b => (
                    <div key={b.label}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--dark,#0a1a0c)" }}>{b.label}</span>
                        <span style={{ fontSize: 13, fontWeight: 800, color: b.color }}>{b.count}</span>
                      </div>
                      <div style={{ height: 8, borderRadius: 8, background: b.bg, overflow: "hidden" }}>
                        <div style={{
                          height: "100%", borderRadius: 8, background: b.color,
                          width: `${Math.round((b.count / total) * 100)}%`,
                          transition: "width 0.8s ease",
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Activité: dernières semaines */}
          <div style={{ background: "var(--white,#fff)", borderRadius: 20, padding: 24, border: "1px solid var(--border,#e2e8f0)" }}>
            <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 18, display: "flex", alignItems: "center", gap: 8 }}>
              <TrendingUp size={18} color="var(--cyan)" /> Activité (8 dernières semaines)
            </div>
            {(() => {
              const now = new Date();
              const weeks = Array.from({ length: 8 }, (_, i) => {
                const start = new Date(now);
                start.setDate(now.getDate() - (7 * (7 - i)));
                const end = new Date(start);
                end.setDate(start.getDate() + 6);
                const count = mesCandidatures.filter(c => {
                  const d = new Date(c.datePostulation || c.createdAt);
                  return d >= start && d <= end;
                }).length;
                return { label: `S${i + 1}`, count };
              });
              const max = Math.max(...weeks.map(w => w.count), 1);
              return (
                <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 90 }}>
                  {weeks.map((w, i) => (
                    <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                      <span style={{ fontSize: 10, fontWeight: 800, color: w.count > 0 ? "var(--cyan)" : "transparent" }}>{w.count || ""}</span>
                      <div style={{
                        width: "100%", borderRadius: "4px 4px 0 0",
                        background: w.count > 0 ? "var(--cyan,#F28C28)" : "var(--border,#e2e8f0)",
                        height: `${Math.max((w.count / max) * 60, 4)}px`,
                        transition: "height 0.6s ease",
                        opacity: w.count > 0 ? 1 : 0.4,
                      }} />
                      <span style={{ fontSize: 9, color: "var(--muted)", fontWeight: 600 }}>{w.label}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

        </div>
      )}

      {/* Taux de réussite si assez de candidatures */}
      {mesCandidatures.length >= 3 && (() => {
        const acceptees = mesCandidatures.filter(c => c.statut === "ACCEPTEE").length;
        const traitees = mesCandidatures.filter(c => c.statut !== "EN_ATTENTE").length;
        const taux = traitees > 0 ? Math.round((acceptees / traitees) * 100) : 0;
        return (
          <div style={{
            background: taux >= 50 ? "linear-gradient(135deg,#f0fdf4,#dcfce7)" : taux >= 20 ? "linear-gradient(135deg,#fef3c7,#fde68a)" : "linear-gradient(135deg,#fff1f2,#fee2e2)",
            borderRadius: 16, padding: "16px 24px", marginBottom: 24,
            display: "flex", alignItems: "center", gap: 16,
            border: `1px solid ${taux >= 50 ? "#bbf7d0" : taux >= 20 ? "#fde68a" : "#fecdd3"}`,
          }}>
            <CheckCircle size={24} color={taux >= 50 ? "#d97820" : taux >= 20 ? "#d97706" : "#ef4444"} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: "#0a1a0c", marginBottom: 4 }}>
                Taux de succès : {taux}%
                {taux >= 50 ? " 🎉 Excellent !" : taux >= 20 ? " 💪 Continuez !" : " 🚀 Ne lâchez pas !"}
              </div>
              <div style={{ height: 6, borderRadius: 6, background: "rgba(0,0,0,0.08)", overflow: "hidden" }}>
                <div style={{ height: "100%", borderRadius: 6, width: `${taux}%`, transition: "width 1s ease",
                  background: taux >= 50 ? "#F28C28" : taux >= 20 ? "#f59e0b" : "#ef4444" }} />
              </div>
            </div>
            <span style={{ fontWeight: 900, fontSize: 22, color: taux >= 50 ? "#d97820" : taux >= 20 ? "#d97706" : "#ef4444" }}>{taux}%</span>
          </div>
        );
      })()}

      {/* ── Recherche ── */}
      <div className="dc-search-wrap">
        <Search size={18} style={{ position: "absolute", left: 14, top: 13, color: "#94a3b8" }} />
        <input className="dc-search-input" placeholder="Rechercher par titre, ville..."
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* ── Filtres ── */}
      <div className="dc-filters">
        <Filter size={16} style={{ color: "var(--muted)" }} />
        {CONTRATS.map(c => (
          <button key={c} className={`dc-filter-btn ${filtreContrat === c ? "active" : ""}`}
            onClick={() => setFiltreContrat(c)}>{c}</button>
        ))}
      </div>

      {/* ── Liste des offres (paginée) ── */}
      {loading
        ? <div style={{ textAlign: "center", padding: 60, color: "var(--muted)" }}>Chargement...</div>
        : offresFilrees.length === 0
          ? <div style={{ textAlign: "center", padding: 60, color: "var(--muted)" }}>
            <Sparkles size={40} style={{ marginBottom: 12, opacity: 0.3 }} />
            <p>Aucune offre trouvée</p>
          </div>
          : <>
            <div className="dc-grid">
              {offresPage.map(o => (
                <div key={o.id} className="dc-card" onClick={() => onSelectOffre(o)}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                    <div className="dc-card-header">
                      <EntrepriseAvatar entrepriseUserId={o.entrepriseUserId} nomEntreprise={o.nomEntreprise} size={42} />
                      <div>
                        <div className="dc-card-title">{o.titre}</div>
                        {o.nomEntreprise && <div className="dc-card-company">🏢 {o.nomEntreprise}</div>}
                        <div className="dc-card-loc"><MapPin size={11} style={{ verticalAlign: "middle" }} /> {o.localisation}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
                      {/* Bouton Favori */}
                      {onToggleFavori && (
                        <button
                          onClick={e => { e.stopPropagation(); onToggleFavori(o, e); }}
                          title={isFavori && isFavori(o.id) ? "Retirer des favoris" : "Ajouter aux favoris"}
                          style={{
                            background: isFavori && isFavori(o.id) ? "#fdf2f8" : "transparent",
                            border: "1px solid " + (isFavori && isFavori(o.id) ? "#fbcfe8" : "#e2e8f0"),
                            borderRadius: 8, padding: "5px 7px", cursor: "pointer",
                            color: "#ec4899", display: "flex", alignItems: "center", transition: "0.2s",
                          }}
                        >
                          <Heart size={15} fill={isFavori && isFavori(o.id) ? "#ec4899" : "none"} />
                        </button>
                      )}
                      {dejaCandidature.has(o.id) && (
                        <span style={{ background: "#f0fdf4", color: "#d97820", fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 8 }}>✅ Postulé</span>
                      )}
                    </div>
                  </div>
                  <div className="dc-card-tags">
                    <span className="dc-tag dc-tag-contrat">{o.typeContrat}</span>
                    {o.nombrePostes && <span className="dc-tag dc-tag-postes">👥 {o.nombrePostes} poste(s)</span>}
                    {o.salaireMin && o.salaireMax && <span className="dc-tag dc-tag-salaire">💰 {o.salaireMin}–{o.salaireMax} {o.devise||"TND"}</span>}
                    {o.dateExpiration && <span className="dc-tag" style={{ background: "#f1f5f9", color: "#64748b" }}>⏰ {new Date(o.dateExpiration).toLocaleDateString('fr-FR')}</span>}
                  </div>
                  <div className="dc-card-footer">
                    <span style={{ fontSize: 12, color: "var(--muted)" }}>Voir détails →</span>
                    <button className="dc-btn-postuler" disabled={dejaCandidature.has(o.id)}
                      onClick={e => { e.stopPropagation(); onOpenModal(o); }}>
                      {dejaCandidature.has(o.id) ? "Postulé ✅" : t("candidat.postuler")}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* ── PAGINATION ── */}
            {totalPages > 1 && (
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "center",
                gap: 8, marginTop: 32, marginBottom: 8, flexWrap: "wrap"
              }}>
                {/* Info résultats */}
                <span style={{ fontSize: 13, color: "var(--muted)", marginRight: 8 }}>
                  {startIdx + 1}–{Math.min(startIdx + ITEMS_PER_PAGE, offresFilrees.length)} sur {offresFilrees.length}
                </span>

                {/* Bouton Précédent */}
                <button
                  onClick={() => goTo(currentPage - 1)}
                  disabled={currentPage === 1}
                  style={{
                    display: "flex", alignItems: "center", gap: 4,
                    padding: "8px 14px", borderRadius: 10, border: "1px solid #e2e8f0",
                    background: currentPage === 1 ? "#f8fafc" : "#fff",
                    color: currentPage === 1 ? "#cbd5e1" : "#334155",
                    cursor: currentPage === 1 ? "not-allowed" : "pointer",
                    fontWeight: 600, fontSize: 13, transition: "0.15s"
                  }}
                >
                  <ChevronLeft size={15} /> Préc.
                </button>

                {/* Numéros de pages */}
                {getPageNumbers().map(num => (
                  <button
                    key={num}
                    onClick={() => goTo(num)}
                    style={{
                      width: 38, height: 38, borderRadius: 10,
                      border: currentPage === num ? "none" : "1px solid #e2e8f0",
                      background: currentPage === num ? "var(--cyan, #26c1c9)" : "#fff",
                      color: currentPage === num ? "#fff" : "#334155",
                      fontWeight: currentPage === num ? 800 : 600,
                      fontSize: 14, cursor: "pointer", transition: "0.15s"
                    }}
                  >
                    {num}
                  </button>
                ))}

                {/* Bouton Suivant */}
                <button
                  onClick={() => goTo(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  style={{
                    display: "flex", alignItems: "center", gap: 4,
                    padding: "8px 14px", borderRadius: 10, border: "1px solid #e2e8f0",
                    background: currentPage === totalPages ? "#f8fafc" : "#fff",
                    color: currentPage === totalPages ? "#cbd5e1" : "#334155",
                    cursor: currentPage === totalPages ? "not-allowed" : "pointer",
                    fontWeight: 600, fontSize: 13, transition: "0.15s"
                  }}
                >
                  Suiv. <ChevronRight size={15} />
                </button>
              </div>
            )}
          </>
      }
    </>
  );
}