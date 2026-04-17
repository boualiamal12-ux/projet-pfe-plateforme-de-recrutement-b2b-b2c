// ============================================================
// CandidatDetailPage.jsx — Profil complet d'un candidat
// ============================================================
import React from "react";
import { ArrowLeft, MapPin, Phone, Globe, Mail, Users, FileText } from "lucide-react";
import { getStatutBadge, getScoreColor, getScoreBg } from "./sharedGestion";

function InfoItem({ icon, label, value, span }) {
  if (!value) return null;
  return (
    <div className="go-cand-info-item" style={span ? { gridColumn: "span 2" } : {}}>
      <div className="go-cand-info-icon">{icon}</div>
      <div>
        <div className="go-cand-info-label">{label}</div>
        <div className="go-cand-info-val">{value}</div>
      </div>
    </div>
  );
}

export default function CandidatDetailPage({
  detailCandView,
  loadingDetail,
  onBack,
  handleUpdateStatutCand,
}) {
  if (loadingDetail) return (
    <div style={{ textAlign: "center", padding: 80, color: "#64748b", fontSize: 16 }}>Chargement du profil...</div>
  );

  const getInitials = data => {
    if (data?.prenom) return data.prenom[0].toUpperCase();
    if (data?.candidature?.candidatId) return data.candidature.candidatId.toString()[0];
    return "?";
  };
  const getFullName = data => {
    const name = [data?.prenom, data?.nom].filter(Boolean).join(" ");
    return name || `Candidat #${data?.candidature?.candidatId}`;
  };
  const parseCompetences = comp => {
    if (!comp) return [];
    if (Array.isArray(comp)) return comp;
    return comp.split(",").map(c => c.trim()).filter(Boolean);
  };

  return (
    <>
      <header className="go-header" style={{ marginBottom: 24 }}>
        <button className="go-back-btn" onClick={onBack}>
          <ArrowLeft size={16} /> Retour aux candidatures
        </button>
        {detailCandView && detailCandView.candidature?.statut === "EN_ATTENTE" && (
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={() => { handleUpdateStatutCand(detailCandView.candidature.id, "ACCEPTEE"); onBack(); }}
              style={{ padding: "10px 20px", background: "#f0fdf4", color: "#d97820", border: "2px solid #bbf7d0", borderRadius: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 14 }}>Accepter ✅</button>
            <button onClick={() => { handleUpdateStatutCand(detailCandView.candidature.id, "REFUSEE"); onBack(); }}
              style={{ padding: "10px 20px", background: "#fee2e2", color: "#dc2626", border: "2px solid #fecaca", borderRadius: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 14 }}>Refuser ❌</button>
          </div>
        )}
      </header>

      {!detailCandView ? (
        <div style={{ textAlign: "center", padding: 80, color: "#94a3b8" }}>Profil introuvable</div>
      ) : (
        <div style={{ maxWidth: 900 }}>
          {/* En-tête candidat */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, background: "#fff", borderRadius: 20, border: "1px solid #e2e8f0", padding: 28 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <div className="go-detail-avatar">
                {detailCandView.photoUrl
                  ? <img src={`http://localhost:8081/api/candidats/${detailCandView.candidature?.candidatId}/photo`} alt="photo" onError={e => { e.target.style.display = "none"; }} />
                  : getInitials(detailCandView)
                }
              </div>
              <div>
                <h1 style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.5px", marginBottom: 6 }}>{getFullName(detailCandView)}</h1>
                <p style={{ color: "#64748b", fontSize: 14, marginBottom: 4 }}>
                  Candidature pour : <strong style={{ color: "#0f172a" }}>{detailCandView.candidature?.offreTitre}</strong>
                </p>
                {(detailCandView.ville || detailCandView.nationalite) && (
                  <p style={{ color: "#94a3b8", fontSize: 13, display: "flex", alignItems: "center", gap: 4 }}>
                    <MapPin size={13} /> {[detailCandView.ville, detailCandView.nationalite].filter(Boolean).join(", ")}
                  </p>
                )}
              </div>
            </div>
            {getStatutBadge(detailCandView.candidature?.statut)}
          </div>

          {/* Grille 2 colonnes */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

            {/* Infos personnelles */}
            <div className="go-detail-card">
              <h3>Informations personnelles</h3>
              <div className="go-cand-info-grid">
                <InfoItem icon={<Users size={15} color="#14b8a6" />} label="Prénom" value={detailCandView.prenom} />
                <InfoItem icon={<Users size={15} color="#14b8a6" />} label="Nom" value={detailCandView.nom} />
                <InfoItem icon={<Mail size={15} color="#14b8a6" />} label="Email" value={detailCandView.email} span />
                <InfoItem icon={<Phone size={15} color="#14b8a6" />} label="Téléphone" value={detailCandView.telephone} />
                <InfoItem icon={<MapPin size={15} color="#14b8a6" />} label="Ville" value={detailCandView.ville} />
                <InfoItem icon={<Globe size={15} color="#14b8a6" />} label="Nationalité" value={detailCandView.nationalite} />
              </div>
            </div>

            {/* Score IA */}
            {detailCandView.candidature?.score != null && (
              <div className="go-detail-card">
                <h3>Score IA 🤖</h3>
                <div style={{ background: getScoreBg(detailCandView.candidature.score), borderRadius: 16, padding: 20, border: `2px solid ${getScoreColor(detailCandView.candidature.score)}22` }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Compatibilité</span>
                    <span style={{ fontSize: 36, fontWeight: 900, color: getScoreColor(detailCandView.candidature.score) }}>{Math.round(detailCandView.candidature.score)}%</span>
                  </div>
                  <div style={{ width: "100%", height: 12, background: "#e2e8f0", borderRadius: 99, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${detailCandView.candidature.score}%`, background: getScoreColor(detailCandView.candidature.score), borderRadius: 99 }} />
                  </div>
                  <div style={{ marginTop: 10, fontSize: 13, fontWeight: 700, color: getScoreColor(detailCandView.candidature.score) }}>
                    {detailCandView.candidature.score >= 70 ? "✅ Excellent profil" : detailCandView.candidature.score >= 40 ? "⚠️ Profil moyen" : "❌ Profil faible"}
                  </div>
                </div>
              </div>
            )}

            {/* Compétences */}
            {detailCandView.competences && (
              <div className="go-detail-card" style={{ gridColumn: "span 2" }}>
                <h3>Compétences</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {parseCompetences(detailCandView.competences).map((comp, i) => (
                    <span key={i} className="go-skill-tag">{comp}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Lettre de motivation */}
            {detailCandView.candidature?.lettreMotivation && (
              <div className="go-detail-card" style={{ gridColumn: "span 2" }}>
                <h3>Lettre de motivation</h3>
                <p style={{ fontSize: 14, color: "#475569", lineHeight: 1.8, whiteSpace: "pre-wrap" }}>{detailCandView.candidature.lettreMotivation}</p>
              </div>
            )}

            {/* Analyse IA */}
            {detailCandView.candidature?.aiFeedback && detailCandView.candidature.aiFeedback !== "Analyse indisponible pour le moment." && (
              <div className="go-detail-card" style={{ gridColumn: "span 2" }}>
                <h3>Analyse IA 🤖</h3>
                <div style={{ background: "#f0f9ff", borderRadius: 12, padding: 16, fontSize: 14, lineHeight: 1.7, color: "#0c4a6e", border: "1px solid #bae6fd" }}>
                  {detailCandView.candidature.aiFeedback}
                </div>
              </div>
            )}

            {/* CV */}
            {detailCandView.candidature?.cvId && (
              <div className="go-detail-card" style={{ gridColumn: "span 2" }}>
                <h3>CV</h3>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {/* Télécharger */}
                  <a
                    href={`http://localhost:8081/api/candidatures/${detailCandView.candidature.id}/cv`}
                    download={`CV_${[detailCandView.prenom, detailCandView.nom].filter(Boolean).join("_") || "candidat"}.pdf`}
                    style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 20px", background: "#060b13", color: "#fff", borderRadius: 12, fontWeight: 700, fontSize: 14, textDecoration: "none" }}>
                    <FileText size={16} /> Télécharger le CV
                  </a>
                  {/* Visualiser dans un onglet */}
                  <a
                    href={`http://localhost:8081/api/candidatures/${detailCandView.candidature.id}/cv`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 20px", background: "#f0fdf4", color: "#d97820", borderRadius: 12, fontWeight: 700, fontSize: 14, textDecoration: "none", border: "2px solid #bfdbfe" }}>
                    👁 Visualiser
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
