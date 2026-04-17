// ============================================================
// MesCandidatures.jsx — Suivi des candidatures du candidat
// ============================================================
import React from "react";
import { FileText, Eye, Plane } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import EntrepriseAvatar from "./EntrepriseAvatar";

function ProgressTracker({ statut }) {
  const { t } = useLanguage();
  const steps = [
    { key: "EN_ATTENTE", label: t("candidat.step_envoyee"), icon: "📤" },
    { key: "EN_COURS", label: t("candidat.step_encours"), icon: "🔍" },
    { key: "ACCEPTEE", label: t("candidat.step_acceptee"), icon: "✅" },
  ];
  const refusee = statut === "REFUSEE";
  const currentIdx = refusee ? -1 : steps.findIndex(s => s.key === statut);
  const activeIdx = currentIdx === -1 ? 0 : currentIdx;

  if (refusee) return (
    <div style={{ marginTop: 14, background: "#fee2e2", borderRadius: 12, padding: "12px 16px", display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ fontSize: 18 }}>❌</span>
      <span style={{ fontSize: 13, fontWeight: 700, color: "#dc2626" }}>Candidature refusée</span>
    </div>
  );

  return (
    <div className="dc-progress-steps">
      {steps.map((step, i) => {
        const isDone = i < activeIdx, isActive = i === activeIdx;
        return (
          <div key={step.key} className="dc-step">
            {i < steps.length - 1 && (
              <div className={`dc-step-line ${isDone ? "dc-step-line-done" : "dc-step-line-pending"}`} />
            )}
            <div className={`dc-step-circle ${isDone ? "dc-step-done" : isActive ? "dc-step-active" : "dc-step-pending"}`}>
              {isDone ? "✓" : step.icon}
            </div>
            <span className="dc-step-label" style={{ color: isActive ? "var(--cyan)" : isDone ? "#d97820" : "var(--muted)" }}>
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function getStatutBadge(statut, t) {
  const map = {
    EN_ATTENTE: { label: t("candidat.statut_attente"), cls: "dc-status-attente" },
    EN_COURS:   { label: t("candidat.statut_encours"),   cls: "dc-status-encours" },
    ACCEPTEE:   { label: t("candidat.statut_acceptee"),   cls: "dc-status-acceptee" },
    REFUSEE:    { label: t("candidat.statut_refusee"),    cls: "dc-status-refusee" },
  };
  const s = map[statut] || map.EN_ATTENTE;
  return <span className={`dc-status-badge ${s.cls}`}>{s.label}</span>;
}

export default function MesCandidatures({ mesCandidatures, offres, setView, onVoirCv }) {
  const { t, lang } = useLanguage();

  return (
    <>
      <header className="dc-header">
        <div>
          <h1 className="dc-title">Mes candidatures 📋</h1>
          <p className="dc-subtitle">{mesCandidatures.length} {t("candidat.candidature_s")}</p>
        </div>
      </header>

      {mesCandidatures.length === 0 ? (
        <div style={{ textAlign: "center", padding: 80, color: "var(--muted)" }}>
          <FileText size={48} style={{ opacity: 0.2, marginBottom: 16 }} />
          <p style={{ fontWeight: 600 }}>Aucune candidature</p>
          <button onClick={() => setView("offres")} className="dc-btn-postuler" style={{ marginTop: 20 }}>
            Voir les offres →
          </button>
        </div>
      ) : (
        <div className="dc-cand-list">
          {mesCandidatures.map(c => {
            const offre = offres.find(o => o.id === c.offreId);
            return (
              <div key={c.id} className="dc-cand-item">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <EntrepriseAvatar entrepriseId={offre?.entrepriseId} nomEntreprise={offre?.nomEntreprise} size={44} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{offre?.titre || "Offre #" + c.offreId}</div>
                      {offre?.nomEntreprise && (
                        <div style={{ fontSize: 12, color: "var(--cyan)", fontWeight: 600, marginTop: 2 }}>{offre.nomEntreprise}</div>
                      )}
                      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                        Envoyée le {new Date(c.dateEnvoi).toLocaleDateString(lang === "ar" ? "ar-TN" : lang === "de" ? "de-DE" : lang === "es" ? "es-ES" : lang === "en" ? "en-GB" : "fr-FR")}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    {getStatutBadge(c.statut, t)}
                    {c.cvId && (
                      <button onClick={() => onVoirCv(c)}
                        style={{ border: "none", background: "#f0fdf4", color: "#d97820", cursor: "pointer", padding: "6px 12px", borderRadius: 8, fontWeight: 700, fontSize: 12, display: "flex", alignItems: "center", gap: 4 }}>
                        <Eye size={13} /> CV
                      </button>
                    )}
                    {c.statut === "ACCEPTEE" && (
                      <button onClick={() => setView("visas")}
                        style={{ border: "none", background: "rgba(37,99,235,0.1)", color: "#2563eb", cursor: "pointer", padding: "6px 12px", borderRadius: 8, fontWeight: 700, fontSize: 12, display: "flex", alignItems: "center", gap: 4 }}>
                        <Plane size={13} /> Mes visas ✈️
                      </button>
                    )}
                  </div>
                </div>

                <ProgressTracker statut={c.statut} />

                {c.statut === "ACCEPTEE" && (
                  <div style={{ marginTop: 10, background: "rgba(37,99,235,0.06)", border: "1.5px solid rgba(37,99,235,0.15)", borderRadius: 10, padding: "10px 14px", fontSize: 12, color: "#1d4ed8", display: "flex", alignItems: "center", gap: 8 }}>
                    ✈️ <span>{t("candidat.visa_tip")}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}