// ============================================================
// VisaStatutDetail.jsx — Candidat : Détail complet d'un visa
// Timeline, progression documents, note de l'entreprise
// ============================================================
import React from "react";
import {
  Plane, CheckCircle, Clock, XCircle, FileText, Send,
  Upload, ArrowLeft, Building2, MapPin, Calendar,
  MessageSquare, AlertCircle, Info, TrendingUp, Eye, Download
} from "lucide-react";

// ── Timeline steps selon statut ──
function getTimeline(statut) {
  const steps = [
    {
      key: "init",
      label: "Demande initiée",
      desc: "Votre employeur a créé la demande de visa",
      icon: <Building2 size={16} />,
      done: true,
    },
    {
      key: "DOCUMENTS_REQUIS",
      label: "Documents requis",
      desc: "Vous devez uploader vos pièces justificatives",
      icon: <FileText size={16} />,
      done: ["DOCUMENTS_REQUIS", "SOUMIS", "EN_COURS", "APPROUVE", "REFUSE"].includes(statut),
      active: statut === "DOCUMENTS_REQUIS",
    },
    {
      key: "SOUMIS",
      label: "Dossier soumis",
      desc: "Tous vos documents ont été envoyés",
      icon: <Send size={16} />,
      done: ["SOUMIS", "EN_COURS", "APPROUVE", "REFUSE"].includes(statut),
      active: statut === "SOUMIS",
    },
    {
      key: "EN_COURS",
      label: "En cours de traitement",
      desc: "Votre dossier est en cours d'examen",
      icon: <Clock size={16} />,
      done: ["EN_COURS", "APPROUVE", "REFUSE"].includes(statut),
      active: statut === "EN_COURS",
    },
    {
      key: "final",
      label: statut === "REFUSE" ? "Demande refusée" : "Visa approuvé",
      desc: statut === "REFUSE"
        ? "Votre demande n'a pas été acceptée"
        : "Félicitations, votre visa est approuvé !",
      icon: statut === "REFUSE" ? <XCircle size={16} /> : <CheckCircle size={16} />,
      done: ["APPROUVE", "REFUSE"].includes(statut),
      active: ["APPROUVE", "REFUSE"].includes(statut),
      isEnd: true,
      refused: statut === "REFUSE",
    },
  ];
  return steps;
}

function statutConfig(statut) {
  const map = {
    EN_COURS:         { color: "#d97706", bg: "#fef3c7", label: "⏱ En cours",         icon: <Clock size={18}/> },
    DOCUMENTS_REQUIS: { color: "#d97706", bg: "#fef3c7", label: "📄 Documents requis", icon: <FileText size={18}/> },
    SOUMIS:           { color: "#2563eb", bg: "#eff6ff", label: "📨 Soumis",            icon: <Send size={18}/> },
    APPROUVE:         { color: "#059669", bg: "#f0fdf4", label: "✅ Approuvé",          icon: <CheckCircle size={18}/> },
    REFUSE:           { color: "#dc2626", bg: "#fee2e2", label: "❌ Refusé",            icon: <XCircle size={18}/> },
  };
  return map[statut] || map.EN_COURS;
}

export default function VisaStatutDetail({ visa, visaDocs, onBack, handleUploadDoc }) {
  if (!visa) return null;

  const st       = statutConfig(visa.statut);
  const timeline = getTimeline(visa.statut);
  const nbFournis  = visaDocs.filter(d => ["FOURNI", "VALIDE"].includes(d.statut)).length;
  const nbTotal    = visaDocs.length;
  const pct        = nbTotal > 0 ? Math.round((nbFournis / nbTotal) * 100) : 0;
  const docsManquants = visaDocs.filter(d => !["FOURNI", "VALIDE"].includes(d.statut));

  return (
    <div style={{ maxWidth: 700, margin: "0 auto" }}>

      {/* ── Back button ── */}
      <button onClick={onBack}
        style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer", color: "#64748b", fontWeight: 700, fontSize: 13, padding: "0 0 20px", fontFamily: "inherit" }}>
        <ArrowLeft size={16} /> Retour à mes visas
      </button>

      {/* ── Header card ── */}
      <div style={{ background: "#fff", borderRadius: 20, border: "2px solid #f1f5f9", padding: "24px 28px", marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: st.bg, display: "flex", alignItems: "center", justifyContent: "center", color: st.color, flexShrink: 0 }}>
            <Plane size={26} />
          </div>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", margin: 0 }}>{visa.typeVisa}</h2>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4, color: "#64748b", fontSize: 13, fontWeight: 600 }}>
              <MapPin size={13} /> {visa.pays}
            </div>
          </div>
        </div>
        <div style={{ background: st.bg, color: st.color, padding: "10px 18px", borderRadius: 12, fontWeight: 800, fontSize: 14, display: "flex", alignItems: "center", gap: 8 }}>
          {st.icon} {st.label}
        </div>
      </div>

      {/* ── Infos rapides ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12, marginBottom: 20 }}>
        {[
          { icon: <Calendar size={15}/>, label: "Date création",  val: visa.dateCreation || "—" },
          { icon: <Calendar size={15}/>, label: "Date début",     val: visa.dateDebut || "—" },
          { icon: <FileText size={15}/>, label: "Documents",      val: `${nbFournis}/${nbTotal} fournis` },
          { icon: <TrendingUp size={15}/>, label: "Progression",  val: `${pct}%` },
        ].map(info => (
          <div key={info.label} style={{ background: "#fff", borderRadius: 14, border: "2px solid #f1f5f9", padding: "14px 16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#94a3b8", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
              {info.icon} {info.label}
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{info.val}</div>
          </div>
        ))}
      </div>

      {/* ── Timeline ── */}
      <div style={{ background: "#fff", borderRadius: 20, border: "2px solid #f1f5f9", padding: "24px 28px", marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 20 }}>
          📍 Progression de la demande
        </div>
        <div style={{ position: "relative" }}>
          {/* Ligne verticale */}
          <div style={{ position: "absolute", left: 19, top: 0, bottom: 0, width: 2, background: "#f1f5f9", zIndex: 0 }} />

          {timeline.map((step, idx) => {
            const lineColor = step.done ? (step.refused ? "#dc2626" : "#26c1c9") : "#e2e8f0";
            const iconBg    = step.done ? (step.refused ? "#fee2e2" : step.active && step.isEnd ? "#f0fdf4" : "linear-gradient(135deg,#26c1c9,#0891b2)") : "#f1f5f9";
            const iconColor = step.done ? (step.refused ? "#dc2626" : "#fff") : "#cbd5e1";

            return (
              <div key={step.key} style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: idx < timeline.length - 1 ? 24 : 0, position: "relative", zIndex: 1 }}>
                {/* Cercle */}
                <div style={{ width: 40, height: 40, borderRadius: "50%", background: iconBg, display: "flex", alignItems: "center", justifyContent: "center", color: iconColor, flexShrink: 0, border: step.active ? `3px solid ${step.refused ? "#dc2626" : "#26c1c9"}` : "3px solid #fff", boxShadow: step.active ? `0 0 0 3px ${step.refused ? "rgba(220,38,38,0.15)" : "rgba(38,193,201,0.15)"}` : "none", transition: "0.3s" }}>
                  {step.icon}
                </div>
                {/* Texte */}
                <div style={{ paddingTop: 8 }}>
                  <div style={{ fontWeight: 800, fontSize: 14, color: step.done ? "#0f172a" : "#94a3b8" }}>
                    {step.label}
                    {step.active && !step.isEnd && (
                      <span style={{ marginLeft: 8, fontSize: 10, background: "rgba(38,193,201,0.1)", color: "#26c1c9", padding: "2px 8px", borderRadius: 20, fontWeight: 700 }}>Étape actuelle</span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 3, fontWeight: 500 }}>{step.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Note de l'entreprise ── */}
      {visa.noteEntreprise || visa.noteAdmin ? (
        <div style={{ background: "rgba(37,99,235,0.04)", border: "1.5px solid rgba(37,99,235,0.18)", borderRadius: 16, padding: "18px 22px", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <MessageSquare size={16} color="#2563eb" />
            <div style={{ fontSize: 12, fontWeight: 800, color: "#2563eb", textTransform: "uppercase", letterSpacing: 1 }}>Message de votre employeur</div>
          </div>
          <p style={{ fontSize: 14, color: "#334155", margin: 0, lineHeight: 1.7, fontStyle: "italic" }}>
            "{visa.noteEntreprise || visa.noteAdmin}"
          </p>
        </div>
      ) : null}

      {/* ── Alerte si refusé ── */}
      {visa.statut === "REFUSE" && (
        <div style={{ background: "rgba(220,38,38,0.05)", border: "1.5px solid rgba(220,38,38,0.2)", borderRadius: 16, padding: "16px 20px", marginBottom: 20, display: "flex", gap: 12, alignItems: "flex-start" }}>
          <AlertCircle size={18} color="#dc2626" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontWeight: 800, fontSize: 14, color: "#dc2626", marginBottom: 4 }}>Demande refusée</div>
            <div style={{ fontSize: 13, color: "#64748b", lineHeight: 1.6 }}>
              Votre demande de visa a été refusée. Veuillez contacter votre employeur pour plus d'informations sur les prochaines étapes.
            </div>
          </div>
        </div>
      )}

      {/* ── Alerte si approuvé ── */}
      {visa.statut === "APPROUVE" && (
        <div style={{ background: "rgba(5,150,105,0.05)", border: "1.5px solid rgba(5,150,105,0.25)", borderRadius: 16, padding: "16px 20px", marginBottom: 20, display: "flex", gap: 12, alignItems: "flex-start" }}>
          <CheckCircle size={18} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontWeight: 800, fontSize: 14, color: "#059669", marginBottom: 4 }}>🎉 Visa approuvé !</div>
            <div style={{ fontSize: 13, color: "#64748b", lineHeight: 1.6 }}>
              Félicitations ! Votre visa a été approuvé. Vous pouvez préparer votre départ pour <strong>{visa.pays}</strong>.
            </div>
          </div>
        </div>
      )}

      {/* ── Documents ── */}
      {nbTotal > 0 && (
        <div style={{ background: "#fff", borderRadius: 20, border: "2px solid #f1f5f9", padding: "24px 28px", marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1 }}>
              📎 Documents
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, color: pct === 100 ? "#059669" : "#d97706" }}>
              {nbFournis}/{nbTotal} ({pct}%)
            </span>
          </div>

          {/* Barre progression */}
          <div style={{ height: 8, background: "#f1f5f9", borderRadius: 99, overflow: "hidden", marginBottom: 20 }}>
            <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? "#059669" : "linear-gradient(90deg,#26c1c9,#0891b2)", borderRadius: 99, transition: "width 0.5s" }} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {visaDocs.map(doc => {
              const fourni = ["FOURNI", "VALIDE"].includes(doc.statut);
              return (
                <div key={doc.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", borderRadius: 12, background: fourni ? "rgba(5,150,105,0.04)" : "rgba(217,119,6,0.04)", border: `1.5px solid ${fourni ? "rgba(5,150,105,0.2)" : "rgba(217,119,6,0.2)"}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: fourni ? "rgba(5,150,105,0.1)" : "#fef3c7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {fourni ? <CheckCircle size={18} color="#059669" /> : <FileText size={18} color="#d97706" />}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>{doc.nomDocument}</div>
                      <div style={{ fontSize: 11, color: fourni ? "#059669" : "#d97706", fontWeight: 700, marginTop: 2 }}>
                        {fourni ? "✅ Fourni" : "⏳ Manquant"}
                      </div>
                    </div>
                  </div>
                  {fourni ? (
                    // ── Document fourni : boutons Voir + Télécharger ──
                    <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                      {doc.url && (
                        <>
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ background: "rgba(5,150,105,0.1)", color: "#059669", padding: "7px 14px", borderRadius: 9, fontWeight: 700, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, textDecoration: "none", border: "1.5px solid rgba(5,150,105,0.25)" }}
                          >
                            <Eye size={12} /> Voir
                          </a>
                          <a
                            href={doc.url}
                            download
                            style={{ background: "#f0fdf4", color: "#059669", padding: "7px 14px", borderRadius: 9, fontWeight: 700, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, textDecoration: "none", border: "1.5px solid rgba(5,150,105,0.25)" }}
                          >
                            <Download size={12} /> Télécharger
                          </a>
                        </>
                      )}
                    </div>
                  ) : handleUploadDoc && (
                    <label style={{ background: "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", padding: "7px 14px", borderRadius: 9, fontWeight: 700, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                      <Upload size={12} /> Uploader
                      <input type="file" style={{ display: "none" }}
                        onChange={e => { if (e.target.files[0]) handleUploadDoc(doc.id, e.target.files[0]); }} />
                    </label>
                  )}
                </div>
              );
            })}
          </div>

          {/* Rappel si docs manquants */}
          {docsManquants.length > 0 && visa.statut !== "APPROUVE" && visa.statut !== "REFUSE" && (
            <div style={{ marginTop: 16, background: "rgba(217,119,6,0.06)", border: "1.5px dashed rgba(217,119,6,0.3)", borderRadius: 12, padding: "12px 16px", display: "flex", gap: 10, alignItems: "center" }}>
              <Info size={15} color="#d97706" style={{ flexShrink: 0 }} />
              <div style={{ fontSize: 12, color: "#92400e", fontWeight: 600 }}>
                Il vous reste <strong>{docsManquants.length} document{docsManquants.length > 1 ? "s" : ""}</strong> à uploader pour compléter votre dossier.
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
}