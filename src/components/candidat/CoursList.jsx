// ============================================================
// CoursList.jsx — Catalogue de formations avec filtres
// ============================================================
import React from "react";
import { Search, Play, ExternalLink, X } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { CATEGORIES_COURS, CAT_COLORS } from "./sharedStyles";

function NiveauBadge({ niveau }) {
  const map = { "Débutant": "dc-niveau-debutant", "Intermédiaire": "dc-niveau-intermediaire", "Avancé": "dc-niveau-avance" };
  return <span className={`dc-niveau-badge ${map[niveau] || "dc-niveau-debutant"}`}>{niveau}</span>;
}

function CoursCard({ cours, onClick }) {
  const { t } = useLanguage();
  const [videoPlaying, setVideoPlaying] = React.useState(false);
  const cat = CAT_COLORS[cours.categorie] || { bg: "#f1f5f9", color: "#475569", icon: "📖" };

  // Extract YouTube ID
  const ytMatch = cours.urlVideo && cours.urlVideo.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/);
  const ytId = ytMatch ? ytMatch[1] : null;
  const isYoutube = !!ytId;
  const thumbUrl = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null;

  const handlePlayClick = (e) => {
    e.stopPropagation();
    if (ytId) {
      setVideoPlaying(true);
    } else if (cours.urlVideo) {
      window.open(cours.urlVideo, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="dc-cours-card" onClick={() => onClick(cours)}>
      <div className="dc-cours-thumb-placeholder" style={{ position: "relative", overflow: "hidden" }}>
        {/* ── Player YouTube inline ── */}
        {videoPlaying && ytId ? (
          <div style={{ position: "absolute", inset: 0, zIndex: 10, background: "#000" }} onClick={e => e.stopPropagation()}>
            <iframe
              src={`https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1`}
              title={cours.titre}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ width: "100%", height: "100%", border: "none", display: "block" }}
            />
            <button
              onClick={e => { e.stopPropagation(); setVideoPlaying(false); }}
              style={{ position: "absolute", top: 6, right: 6, background: "rgba(0,0,0,0.7)", border: "none", borderRadius: 6, color: "#fff", cursor: "pointer", padding: "4px 8px", fontSize: 12, fontWeight: 700, zIndex: 11 }}
            >✕</button>
          </div>
        ) : (
          <>
            {/* Thumbnail YouTube ou image ou gradient */}
            {thumbUrl
              ? <img src={thumbUrl} alt={cours.titre} style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }} />
              : cours.imageUrl
                ? <img src={cours.imageUrl} alt={cours.titre} style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }} />
                : <>
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg,#060b13 0%,#0c1f3d 100%)" }} />
                  <div style={{ position: "absolute", top: -20, right: -20, width: 100, height: 100, background: "#26c1c9", borderRadius: "50%", opacity: 0.07 }} />
                  <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                    <div style={{ fontSize: 32 }}>{cat.icon}</div>
                    <div style={{ background: "rgba(38,193,201,0.2)", border: "1px solid rgba(38,193,201,0.3)", borderRadius: 8, padding: "3px 10px", fontSize: 10, fontWeight: 800, color: "#26c1c9", textTransform: "uppercase", letterSpacing: 1 }}>{cours.categorie}</div>
                  </div>
                </>
            }
            {/* Overlay play button */}
            {cours.urlVideo && (
              <div
                className="dc-cours-play-overlay"
                style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.35)", opacity: 0, transition: "0.25s", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 6 }}
                onClick={handlePlayClick}
              >
                <div style={{ width: 52, height: 52, background: isYoutube ? "#dc2626" : "#26c1c9", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 20px rgba(0,0,0,0.4)" }}>
                  <Play size={22} color="#fff" fill="#fff" />
                </div>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#fff", background: isYoutube ? "#dc2626" : "#26c1c9", padding: "2px 8px", borderRadius: 5, letterSpacing: 0.5 }}>
                  {isYoutube ? "▶ YouTube" : "▶ Vidéo"}
                </span>
              </div>
            )}
          </>
        )}
      </div>
      <div className="dc-cours-body">
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
          <span style={{ background: cat.bg, color: cat.color, padding: "3px 8px", borderRadius: 6, fontSize: 10, fontWeight: 800 }}>{cat.icon} {cours.categorie}</span>
          <NiveauBadge niveau={cours.niveau} />
        </div>
        <div className="dc-cours-title">{cours.titre}</div>
        {cours.instructeurNom && <div style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600, marginBottom: 6, display: "flex", alignItems: "center", gap: 4 }}>👤 {cours.instructeurNom}</div>}
        <div className="dc-cours-desc">{cours.description || t("candidat.aucun_cours")}</div>
        <div className="dc-cours-footer">
          {cours.dureeMinutes && <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>⏱ {cours.dureeMinutes} min</span>}
          <span style={{ fontSize: 11, color: "#26c1c9", fontWeight: 700 }}>Voir le cours →</span>
        </div>
      </div>
    </div>
  );
}

export default function CoursList({
  cours,
  coursLoading,
  coursFiltres,
  filtreCategorie,
  setFiltreCategorie,
  coursSearch,
  setCoursSearch,
  selectedCours,
  setSelectedCours,
  showCoursModal,
  setShowCoursModal,
}) {
  const { t } = useLanguage();
  const cat = selectedCours ? (CAT_COLORS[selectedCours.categorie] || { bg: "#f1f5f9", color: "#475569", icon: "📖" }) : null;

  return (
    <>
      {/* ── Bannière ── */}
      <div style={{ background: "linear-gradient(135deg,#060b13 0%,#0c2240 55%,#0f2a4a 100%)", borderRadius: 24, padding: "32px 40px", marginBottom: 32, display: "flex", alignItems: "center", justifyContent: "space-between", border: "1px solid rgba(38,193,201,0.15)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -60, right: 80, width: 220, height: 220, background: "#26c1c9", borderRadius: "50%", opacity: 0.06, pointerEvents: "none" }} />
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <div style={{ background: "rgba(38,193,201,0.15)", border: "1px solid rgba(38,193,201,0.3)", borderRadius: 8, padding: "4px 12px", fontSize: 11, fontWeight: 800, color: "#26c1c9", textTransform: "uppercase", letterSpacing: 1 }}>🎓 Formation</div>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: "#fff", marginBottom: 6, letterSpacing: "-0.5px" }}>Développez vos compétences</h1>
          <p style={{ fontSize: 13, color: "#94a3b8", maxWidth: 420, lineHeight: 1.6 }}>Accédez à des cours sélectionnés pour booster votre profil et décrocher l'emploi idéal.</p>
        </div>
        <div style={{ display: "flex", gap: 24, position: "relative", zIndex: 1 }}>
          {[{ icon: "📚", val: cours.length, label: t("candidat.cours_label") }, { icon: "🏷️", val: new Set(cours.map(c => c.categorie)).size, label: t("candidat.categories_label") }, { icon: "🎯", val: cours.filter(c => c.niveau === "Débutant").length, label: t("candidat.debutant_label") }].map(s => (
            <div key={s.label} style={{ textAlign: "center", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: "16px 20px", minWidth: 80 }}>
              <div style={{ fontSize: 22 }}>{s.icon}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#fff", lineHeight: 1.2, marginTop: 4 }}>{s.val}</div>
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Recherche + filtres ── */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
          <Search size={16} style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <input style={{ width: "100%", padding: "11px 12px 11px 40px", borderRadius: 12, border: "2px solid #e2e8f0", background: "#fff", fontFamily: "inherit", fontSize: 13, outline: "none", transition: "0.3s" }}
            placeholder={t("candidat.rechercher_cours")} value={coursSearch} onChange={e => setCoursSearch(e.target.value)}
            onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
            onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }} />
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {CATEGORIES_COURS.map(cat => (
            <button key={cat} onClick={() => setFiltreCategorie(cat)}
              style={{ padding: "9px 16px", borderRadius: 10, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", transition: "0.25s", border: filtreCategorie === cat ? "2px solid #26c1c9" : "2px solid #e2e8f0", background: filtreCategorie === cat ? "rgba(38,193,201,0.08)" : "#fff", color: filtreCategorie === cat ? "#26c1c9" : "#64748b" }}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {!coursLoading && coursFiltres.length > 0 && (
        <div style={{ fontSize: 13, color: "#94a3b8", fontWeight: 600, marginBottom: 16 }}>
          {coursFiltres.length} {coursFiltres.length > 1 ? t("candidat.cours_trouves_pl") : t("candidat.cours_trouves")}
          {filtreCategorie !== "Tous" && <span style={{ color: "#26c1c9" }}> · {filtreCategorie}</span>}
          {coursSearch && <span> pour "<strong style={{ color: "#0f172a" }}>{coursSearch}</strong>"</span>}
        </div>
      )}

      {/* ── Grid cours ── */}
      {coursLoading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20 }}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} style={{ background: "#fff", borderRadius: 20, border: "2px solid #e2e8f0", overflow: "hidden" }}>
              <div style={{ height: 140, background: "linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%)", backgroundSize: "400% 100%", animation: "shimmer 1.5s infinite" }} />
              <div style={{ padding: 18 }}>
                <div style={{ height: 10, background: "#f1f5f9", borderRadius: 6, width: "40%", marginBottom: 10 }} />
                <div style={{ height: 14, background: "#f1f5f9", borderRadius: 6, width: "80%", marginBottom: 6 }} />
                <div style={{ height: 12, background: "#f1f5f9", borderRadius: 6, width: "60%" }} />
              </div>
            </div>
          ))}
        </div>
      ) : coursFiltres.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 20px", background: "#fff", borderRadius: 24, border: "2px dashed #e2e8f0" }}>
          <div style={{ fontSize: 52, marginBottom: 16 }}>📭</div>
          <p style={{ fontWeight: 800, fontSize: 16, color: "#0f172a", marginBottom: 8 }}>
            {coursSearch || filtreCategorie !== "Tous" ? t("candidat.aucun_cours") : "Aucun cours disponible"}
          </p>
          <p style={{ fontSize: 13, color: "#94a3b8", marginBottom: 20 }}>
            {coursSearch || filtreCategorie !== "Tous" ? "Essayez d'autres mots-clés ou une autre catégorie" : t("candidat.cours_bientot")}
          </p>
          {(coursSearch || filtreCategorie !== "Tous") && (
            <button onClick={() => { setCoursSearch(""); setFiltreCategorie("Tous"); }}
              style={{ background: "#060b13", color: "#fff", border: "none", padding: "10px 24px", borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
              Réinitialiser les filtres
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20 }}>
          {coursFiltres.map(c => (
            <CoursCard key={c.id} cours={c} onClick={c => { setSelectedCours(c); setShowCoursModal(true); }} />
          ))}
        </div>
      )}

      {/* ── MODAL DÉTAIL COURS ── */}
      {showCoursModal && selectedCours && cat && (
        <div className="dc-overlay" onClick={() => setShowCoursModal(false)}>
          <div style={{ background: "#fff", width: 640, borderRadius: 24, maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div style={{ width: "100%", height: 200, position: "relative", overflow: "hidden", borderRadius: "24px 24px 0 0", background: "linear-gradient(135deg,#060b13 0%,#0c1f3d 100%)" }}>
              {selectedCours.imageUrl && <img src={selectedCours.imageUrl} alt={selectedCours.titre} style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0, opacity: 0.6 }} />}
              <div style={{ position: "absolute", top: -30, right: 40, width: 160, height: 160, background: "#26c1c9", borderRadius: "50%", opacity: 0.08 }} />
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12 }}>
                <div style={{ fontSize: 48 }}>{cat.icon}</div>
                <div style={{ background: "rgba(38,193,201,0.2)", border: "1px solid rgba(38,193,201,0.4)", borderRadius: 10, padding: "5px 14px", fontSize: 11, fontWeight: 800, color: "#26c1c9", textTransform: "uppercase", letterSpacing: 1 }}>{selectedCours.categorie}</div>
              </div>
              <button onClick={() => setShowCoursModal(false)} style={{ position: "absolute", top: 14, right: 14, background: "rgba(255,255,255,0.12)", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 10, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#fff" }}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: 32 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                <span style={{ background: cat.bg, color: cat.color, padding: "4px 10px", borderRadius: 7, fontSize: 11, fontWeight: 800 }}>{cat.icon} {selectedCours.categorie}</span>
                <NiveauBadge niveau={selectedCours.niveau} />
                {selectedCours.dureeMinutes && <span style={{ background: "#f1f5f9", color: "#475569", padding: "4px 10px", borderRadius: 7, fontSize: 11, fontWeight: 700 }}>⏱ {selectedCours.dureeMinutes} min</span>}
              </div>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginBottom: 12, lineHeight: 1.3 }}>{selectedCours.titre}</h2>
              {selectedCours.instructeurNom && (
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, padding: "10px 14px", background: "#f8fafc", borderRadius: 12, border: "1px solid #e2e8f0" }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#26c1c9,#0891b2)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: 14, flexShrink: 0 }}>{selectedCours.instructeurNom[0].toUpperCase()}</div>
                  <div><div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{selectedCours.instructeurNom}</div><div style={{ fontSize: 11, color: "#26c1c9", fontWeight: 600 }}>Instructeur</div></div>
                </div>
              )}
              <div style={{ height: 2, background: "#f1f5f9", borderRadius: 2, marginBottom: 16 }} />
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>À propos de ce cours</div>
                <p style={{ fontSize: 14, color: "#475569", lineHeight: 1.8 }}>{selectedCours.description || t("candidat.aucun_cours")}</p>
              </div>
              <div style={{ background: "linear-gradient(135deg,#f0fdfc,#f8fafc)", border: "1.5px solid #99f6e4", borderRadius: 14, padding: "18px 20px", marginBottom: 24 }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: "#0f172a", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}><span>✨</span> Ce que vous allez apprendre</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {[t("candidat.concepts"), t("candidat.pratiques"), t("candidat.bonnes_pratiques"), t("candidat.cas_usage")].map(item => (
                    <div key={item} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", fontWeight: 600 }}>
                      <div style={{ width: 18, height: 18, background: "#26c1c9", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <span style={{ fontSize: 9, color: "#060b13", fontWeight: 900 }}>✓</span>
                      </div>
                      {item}
                    </div>
                  ))}
                </div>
              </div>
              {/* ── Player vidéo intégré ── */}
              {selectedCours.urlVideo ? (() => {
                const url = selectedCours.urlVideo;
                // Extraire l'ID YouTube
                const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/);
                const ytId = ytMatch ? ytMatch[1] : null;
                const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
                const vimeoId = vimeoMatch ? vimeoMatch[1] : null;

                if (ytId) {
                  return (
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>▶ Vidéo du cours</div>
                      <div style={{ position: "relative", paddingTop: "56.25%", borderRadius: 14, overflow: "hidden", background: "#000", border: "2px solid #e2e8f0" }}>
                        <iframe
                          src={`https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`}
                          title={selectedCours.titre}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: "none" }}
                        />
                      </div>
                      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
                        <a href={url} target="_blank" rel="noopener noreferrer"
                          style={{ fontSize: 12, color: "#dc2626", fontWeight: 700, display: "flex", alignItems: "center", gap: 4, textDecoration: "none" }}>
                          <ExternalLink size={12} /> Ouvrir sur YouTube
                        </a>
                      </div>
                    </div>
                  );
                } else if (vimeoId) {
                  return (
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>▶ Vidéo du cours</div>
                      <div style={{ position: "relative", paddingTop: "56.25%", borderRadius: 14, overflow: "hidden", background: "#000", border: "2px solid #e2e8f0" }}>
                        <iframe
                          src={`https://player.vimeo.com/video/${vimeoId}`}
                          title={selectedCours.titre}
                          allow="autoplay; fullscreen; picture-in-picture"
                          allowFullScreen
                          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: "none" }}
                        />
                      </div>
                    </div>
                  );
                } else {
                  // Lien direct (mp4 ou autre)
                  return (
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>▶ Vidéo du cours</div>
                      <video controls style={{ width: "100%", borderRadius: 14, border: "2px solid #e2e8f0", background: "#000" }}>
                        <source src={url} />
                        Votre navigateur ne supporte pas la lecture vidéo.
                      </video>
                    </div>
                  );
                }
              })() : (
                <div style={{ marginBottom: 20, padding: 18, borderRadius: 14, background: "#f8fafc", border: "2px dashed #e2e8f0", textAlign: "center" }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>🎥</div>
                  <div style={{ fontSize: 13, color: "#94a3b8", fontWeight: 700 }}>Vidéo bientôt disponible</div>
                </div>
              )}

              <div style={{ display: "flex", gap: 12 }}>
                {selectedCours.urlRessource && (
                  <a href={selectedCours.urlRessource} target="_blank" rel="noopener noreferrer"
                    style={{ flex: 1, padding: "14px 20px", borderRadius: 12, background: "#f1f5f9", color: "#0f172a", fontWeight: 700, fontSize: 14, textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, border: "2px solid #e2e8f0" }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = "#26c1c9"}
                    onMouseLeave={e => e.currentTarget.style.borderColor = "#e2e8f0"}>
                    <ExternalLink size={15} /> Télécharger les ressources
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}