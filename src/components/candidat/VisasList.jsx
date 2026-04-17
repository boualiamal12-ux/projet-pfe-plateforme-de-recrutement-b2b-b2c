// ============================================================
// VisasList.jsx — Candidat : consulte ses visas + uploade documents
// La demande est créée par l'entreprise (à l'acceptation de candidature)
// ============================================================
import React, { useRef, useState } from "react";
import { Plane, Upload, X, FilePlus, Search, CheckCircle, Clock, XCircle, FileText, Send, Info, Eye } from "lucide-react";

// ── Badge statut ──
function VisaBadge({ statut }) {
  const map = {
    EN_COURS:         <span className="dc-visa-badge-encours">⏱ En cours</span>,
    DOCUMENTS_REQUIS: <span className="dc-visa-badge-docs">📄 Docs requis</span>,
    SOUMIS:           <span className="dc-visa-badge-soumis">📨 Soumis</span>,
    APPROUVE:         <span className="dc-visa-badge-approuve">✅ Approuvé</span>,
    REFUSE:           <span className="dc-visa-badge-refuse">❌ Refusé</span>,
  };
  return map[statut] || map.EN_COURS;
}

function statutStyle(statut) {
  const s = {
    APPROUVE:         { bg: "#f0fdf4", color: "#d97820", icon: <CheckCircle size={20}/> },
    REFUSE:           { bg: "#fee2e2", color: "#dc2626", icon: <XCircle size={20}/> },
    SOUMIS:           { bg: "#eff6ff", color: "#2563eb", icon: <Send size={20}/> },
    DOCUMENTS_REQUIS: { bg: "#fef3c7", color: "#d97706", icon: <FileText size={20}/> },
    EN_COURS:         { bg: "#f0fdf4", color: "#d97820", icon: <Clock size={20}/> },
  };
  return s[statut] || s.EN_COURS;
}

const FILTRES = [
  { val: "TOUS",             label: "Tous" },
  { val: "EN_COURS",         label: "⏱ En cours" },
  { val: "DOCUMENTS_REQUIS", label: "📄 Docs requis" },
  { val: "SOUMIS",           label: "📨 Soumis" },
  { val: "APPROUVE",         label: "✅ Approuvés" },
  { val: "REFUSE",           label: "❌ Refusés" },
];

export default function VisasList({
  mesVisas,
  handleVoirDocs,
  showDocsModal, setShowDocsModal,
  selectedVisa,
  visaDocs,
  handleUploadDoc,
  handleAddExtraDoc,
  onVoirDetail,
}) {
  const [search,         setSearch]         = useState("");
  const [filtre,         setFiltre]         = useState("TOUS");
  const [showExtraForm,  setShowExtraForm]  = useState(false);
  const [extraDocName,   setExtraDocName]   = useState("");
  const [extraFile,      setExtraFile]      = useState(null);
  const [uploadingExtra, setUploadingExtra] = useState(false);
  const extraFileRef = useRef(null);

  const handleSubmitExtra = async (e) => {
    e.preventDefault();
    if (!extraDocName.trim() || !extraFile) return;
    setUploadingExtra(true);
    try {
      if (handleAddExtraDoc) await handleAddExtraDoc(selectedVisa.id, extraDocName.trim(), extraFile);
    } finally {
      setUploadingExtra(false);
      setShowExtraForm(false);
      setExtraDocName("");
      setExtraFile(null);
    }
  };

  const visasFiltres = mesVisas.filter(v => {
    const matchSearch = (v.pays || "").toLowerCase().includes(search.toLowerCase())
      || (v.typeVisa || "").toLowerCase().includes(search.toLowerCase());
    const matchStatut = filtre === "TOUS" || v.statut === filtre;
    return matchSearch && matchStatut;
  });

  const nbApprouves = mesVisas.filter(v => v.statut === "APPROUVE").length;
  const nbEnCours   = mesVisas.filter(v => ["EN_COURS", "SOUMIS", "DOCUMENTS_REQUIS"].includes(v.statut)).length;
  const nbRefuses   = mesVisas.filter(v => v.statut === "REFUSE").length;
  const nbDocsReq   = mesVisas.filter(v => v.statut === "DOCUMENTS_REQUIS").length;

  return (
    <>
      {/* ── Header ── */}
      <div className="dc-header">
        <div>
          <h1 className="dc-title">Mes visas ✈️</h1>
          <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>{mesVisas.length} demande(s) initiée(s) par votre employeur</p>
        </div>
      </div>

      {/* ── Bandeau informatif — processus visa ── */}
      <div style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 18, padding: "20px 24px", marginBottom: 28, boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: "#0f172a", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
          <Info size={16} color="#2563eb" /> Comment fonctionne le processus visa ?
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
          {[
            { step: "1", icon: "🤝", title: "Candidature acceptée", desc: "Votre employeur accepte votre candidature et initie la demande de visa en votre nom.", color: "#2563eb", bg: "rgba(37,99,235,0.06)", border: "rgba(37,99,235,0.18)" },
            { step: "2", icon: "📎", title: "Vous complétez vos docs", desc: "Vous uploadez les pièces requises (passeport, contrat…) directement depuis cette page.", color: "#d97706", bg: "rgba(217,119,6,0.06)", border: "rgba(217,119,6,0.2)", active: true },
            { step: "3", icon: "✅", title: "Décision administrative", desc: "L'administration traite votre dossier et vous notifie de la décision finale.", color: "#059669", bg: "rgba(5,150,105,0.06)", border: "rgba(5,150,105,0.2)" },
          ].map((s) => (
            <div key={s.step} style={{ background: s.bg, border: `1.5px solid ${s.border}`, borderRadius: 14, padding: "14px 16px", position: "relative" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <div style={{ width: 26, height: 26, borderRadius: "50%", background: s.color, color: "#fff", fontSize: 11, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{s.step}</div>
                <span style={{ fontSize: 18 }}>{s.icon}</span>
              </div>
              <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a", marginBottom: 4 }}>{s.title}</div>
              <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.5 }}>{s.desc}</div>
              {s.active && <div style={{ position: "absolute", top: 10, right: 10, background: s.color, color: "#fff", fontSize: 9, fontWeight: 800, padding: "2px 7px", borderRadius: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>Votre rôle</div>}
            </div>
          ))}
        </div>
      </div>

      {/* ── Alerte documents requis ── */}
      {nbDocsReq > 0 && (
        <div style={{ background: "rgba(217,119,6,0.07)", border: "1.5px solid rgba(217,119,6,0.25)", borderRadius: 14, padding: "14px 20px", marginBottom: 24, display: "flex", alignItems: "center", gap: 12 }}>
          <FileText size={18} color="#d97706" style={{ flexShrink: 0 }}/>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: "#b45309" }}>
              {nbDocsReq} demande{nbDocsReq > 1 ? "s" : ""} en attente de vos documents
            </div>
            <div style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>Cliquez sur "Documents" pour uploader les pièces manquantes.</div>
          </div>
          <button className="dc-filter-btn active" style={{ marginLeft: "auto", whiteSpace: "nowrap" }}
            onClick={() => setFiltre("DOCUMENTS_REQUIS")}>
            Voir les concernées
          </button>
        </div>
      )}

      {/* ── Stats ── */}
      <div className="dc-stats">
        <div className="dc-stat">
          <div className="dc-stat-icon"><Plane size={20}/></div>
          <div>
            <h3 style={{ fontSize: 24, fontWeight: 800 }}>{mesVisas.length}</h3>
            <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>Demandes totales</p>
          </div>
        </div>
        <div className="dc-stat">
          <div className="dc-stat-icon" style={{ background: "#f0fdf4", color: "#d97820" }}><CheckCircle size={20}/></div>
          <div>
            <h3 style={{ fontSize: 24, fontWeight: 800, color: "#d97820" }}>{nbApprouves}</h3>
            <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>Approuvés</p>
          </div>
        </div>
        <div className="dc-stat">
          <div className="dc-stat-icon" style={{ background: "#fef3c7", color: "#d97706" }}><Clock size={20}/></div>
          <div>
            <h3 style={{ fontSize: 24, fontWeight: 800, color: "#d97706" }}>{nbEnCours}</h3>
            <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>En cours</p>
          </div>
        </div>
        <div className="dc-stat">
          <div className="dc-stat-icon" style={{ background: nbRefuses > 0 ? "#fee2e2" : "#f1f5f9", color: nbRefuses > 0 ? "#dc2626" : "#94a3b8" }}>
            <XCircle size={20}/>
          </div>
          <div>
            <h3 style={{ fontSize: 24, fontWeight: 800, color: nbRefuses > 0 ? "#dc2626" : "#94a3b8" }}>{nbRefuses}</h3>
            <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>Refusés</p>
          </div>
        </div>
      </div>

      {/* ── Recherche ── */}
      <div className="dc-search-wrap">
        <Search size={18} style={{ position: "absolute", left: 14, top: 13, color: "#94a3b8" }}/>
        <input className="dc-search-input" placeholder="Rechercher par pays ou type de visa..."
          value={search} onChange={e => setSearch(e.target.value)}/>
      </div>

      {/* ── Filtres ── */}
      <div className="dc-filters">
        {FILTRES.map(f => (
          <button key={f.val} className={`dc-filter-btn ${filtre === f.val ? "active" : ""}`}
            onClick={() => setFiltre(f.val)}>{f.label}</button>
        ))}
      </div>

      {/* ── Grille / Empty ── */}
      {mesVisas.length === 0 ? (
        <div style={{ textAlign: "center", padding: 80, color: "var(--muted)" }}>
          <Plane size={48} style={{ opacity: 0.2, marginBottom: 16 }}/>
          <p style={{ fontWeight: 700, fontSize: 16, color: "var(--text-dark)" }}>Aucune demande de visa pour le moment</p>
          <p style={{ fontSize: 13, marginTop: 8, maxWidth: 400, margin: "8px auto 0", lineHeight: 1.6 }}>
            Lorsqu'un employeur accepte votre candidature et initie une demande de visa, elle apparaîtra ici. Vous pourrez ensuite uploader vos documents.
          </p>
        </div>
      ) : visasFiltres.length === 0 ? (
        <div style={{ textAlign: "center", padding: 60, color: "var(--muted)" }}>
          <Plane size={36} style={{ opacity: 0.2, marginBottom: 12 }}/>
          <p style={{ fontWeight: 600 }}>Aucun résultat pour ce filtre</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
          {visasFiltres.map(v => {
            const st = statutStyle(v.statut);
            const docsRequis = v.statut === "DOCUMENTS_REQUIS";
            return (
              <div key={v.id} className="dc-card" style={{ cursor: "default", ...(docsRequis ? { border: "2px solid rgba(217,119,6,0.4)", boxShadow: "0 0 0 3px rgba(217,119,6,0.07)" } : {}) }}>
                <div className="dc-card-header">
                  <div style={{ width: 44, height: 44, background: st.bg, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", color: st.color, flexShrink: 0 }}>
                    {st.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="dc-card-title" style={{ fontSize: 15 }}>{v.typeVisa}</div>
                    <div className="dc-card-company">✈️ {v.pays}</div>
                  </div>
                </div>

                <div className="dc-card-tags">
                  <VisaBadge statut={v.statut}/>
                  {v.dateDebut && (
                    <span style={{ fontSize: 11, background: "#f1f5f9", color: "#64748b", padding: "4px 10px", borderRadius: 7, fontWeight: 600 }}>
                      🗓 {v.dateDebut}
                    </span>
                  )}
                  {docsRequis && (
                    <span style={{ fontSize: 11, background: "rgba(217,119,6,0.1)", color: "#b45309", padding: "4px 10px", borderRadius: 7, fontWeight: 700 }}>
                      ⚠️ Action requise
                    </span>
                  )}
                </div>

                <div className="dc-card-loc">Initiée le {v.dateCreation || "—"}</div>

                <div className="dc-card-footer">
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>#{v.id}</span>
                  <div style={{ display: "flex", gap: 8 }}>
                    {onVoirDetail && (
                      <button onClick={() => onVoirDetail(v)}
                        style={{ border: "none", background: "#f0f9ff", color: "#2563eb", cursor: "pointer", padding: "8px 14px", borderRadius: 10, fontWeight: 700, fontSize: 12, display: "flex", alignItems: "center", gap: 5, fontFamily: "inherit" }}>
                        <Eye size={13}/> Détail
                      </button>
                    )}
                    <button onClick={() => handleVoirDocs(v)}
                      style={{ border: "none", background: docsRequis ? "rgba(217,119,6,0.1)" : "#f0fdf4", color: docsRequis ? "#b45309" : "#d97820", cursor: "pointer", padding: "8px 16px", borderRadius: 10, fontWeight: 700, fontSize: 12, display: "flex", alignItems: "center", gap: 6, fontFamily: "inherit" }}>
                      <FileText size={13}/> {docsRequis ? "Compléter docs" : "Documents"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ══ MODAL Documents ══ */}
      {showDocsModal && selectedVisa && (
        <div className="dc-overlay" onClick={() => { setShowDocsModal(false); setShowExtraForm(false); }}>
          <div className="dc-modal" style={{ maxWidth: 560, maxHeight: "85vh", overflowY: "auto" }}
            onClick={e => e.stopPropagation()}>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h2 className="dc-modal-title">📄 Documents visa</h2>
                <p className="dc-modal-sub">{selectedVisa.typeVisa} — {selectedVisa.pays}</p>
              </div>
              <button onClick={() => { setShowDocsModal(false); setShowExtraForm(false); }}
                style={{ border: "none", background: "#f1f5f9", padding: 8, borderRadius: 8, cursor: "pointer" }}>
                <X size={18}/>
              </button>
            </div>

            {/* Résumé */}
            <div style={{ background: "#f0f9ff", borderRadius: 12, padding: "14px 16px", marginBottom: 20, border: "1px solid #bae6fd", display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 40, height: 40, background: "#dbeafe", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Plane size={18} color="#2563eb"/>
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>{selectedVisa.typeVisa} — {selectedVisa.pays}</div>
                <div style={{ marginTop: 6 }}><VisaBadge statut={selectedVisa.statut}/></div>
              </div>
            </div>

            {/* Progression */}
            {visaDocs.length > 0 && (() => {
              const fournis = visaDocs.filter(d => ["FOURNI", "VALIDE"].includes(d.statut)).length;
              const pct = Math.round((fournis / visaDocs.length) * 100);
              return (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                    <span>Progression</span>
                    <span style={{ color: pct === 100 ? "#d97820" : "#d97706" }}>{fournis}/{visaDocs.length} fournis ({pct}%)</span>
                  </div>
                  <div style={{ height: 8, background: "#f1f5f9", borderRadius: 99, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? "#F28C28" : "var(--cyan)", borderRadius: 99, transition: "width 0.4s" }}/>
                  </div>
                </div>
              );
            })()}

            {/* Documents requis */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>
                Documents requis par l'employeur
              </div>
              {visaDocs.length === 0
                ? <p style={{ color: "var(--muted)", textAlign: "center", padding: 20 }}>Aucun document requis pour l'instant</p>
                : visaDocs.map(doc => (
                  <div key={doc.id} className="dc-doc-upload-item">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{doc.nomDocument}</div>
                      <div style={{ fontSize: 12, marginTop: 3 }}>
                        {["FOURNI", "VALIDE"].includes(doc.statut)
                          ? <span style={{ color: "#d97820", fontWeight: 700 }}>✅ Fourni</span>
                          : <span style={{ color: "#d97706", fontWeight: 700 }}>⏳ Manquant</span>}
                      </div>
                    </div>
                    {!["FOURNI", "VALIDE"].includes(doc.statut) && (
                      <label style={{ background: "var(--bg-dark)", color: "#fff", padding: "7px 14px", borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                        <Upload size={13}/> Uploader
                        <input type="file" style={{ display: "none" }}
                          onChange={e => { if (e.target.files[0]) handleUploadDoc(doc.id, e.target.files[0]); }}/>
                      </label>
                    )}
                  </div>
                ))
              }
            </div>

            {/* Doc supplémentaire */}
            <div style={{ borderTop: "2px dashed #e2e8f0", paddingTop: 16, marginTop: 4 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>
                Document supplémentaire
              </div>
              {!showExtraForm ? (
                <button onClick={() => setShowExtraForm(true)}
                  style={{ width: "100%", padding: "12px 16px", borderRadius: 12, border: "2px dashed #cbd5e1", background: "#fff", color: "#64748b", fontWeight: 700, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: "inherit", transition: "0.2s" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--cyan)"; e.currentTarget.style.color = "var(--cyan)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "#cbd5e1"; e.currentTarget.style.color = "#64748b"; }}>
                  <FilePlus size={16}/> Ajouter un document supplémentaire
                </button>
              ) : (
                <form onSubmit={handleSubmitExtra} style={{ background: "#f8fafc", borderRadius: 12, padding: 16, border: "1px solid #e2e8f0" }}>
                  <div className="dc-field">
                    <label>Nom du document *</label>
                    <input required value={extraDocName} onChange={e => setExtraDocName(e.target.value)}
                      placeholder="ex: Relevé bancaire, Assurance voyage..."/>
                  </div>
                  <div className="dc-field">
                    <label>Fichier *</label>
                    <div onClick={() => extraFileRef.current?.click()}
                      style={{ padding: "12px 16px", borderRadius: 10, border: `2px dashed ${extraFile ? "#F28C28" : "#e2e8f0"}`, background: extraFile ? "#f0fdf4" : "#fff", cursor: "pointer", textAlign: "center", transition: "0.2s" }}>
                      <input ref={extraFileRef} type="file" style={{ display: "none" }} onChange={e => setExtraFile(e.target.files[0] || null)}/>
                      {extraFile
                        ? <span style={{ fontSize: 13, fontWeight: 700, color: "#d97820" }}>✅ {extraFile.name}</span>
                        : <span style={{ fontSize: 13, color: "#94a3b8", fontWeight: 600 }}>📎 Cliquer pour choisir un fichier</span>}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button type="submit" className="dc-btn-submit" style={{ marginTop: 0, flex: 1 }}
                      disabled={uploadingExtra || !extraDocName.trim() || !extraFile}>
                      {uploadingExtra ? "Envoi..." : "✅ Envoyer"}
                    </button>
                    <button type="button"
                      onClick={() => { setShowExtraForm(false); setExtraDocName(""); setExtraFile(null); }}
                      style={{ padding: "10px 16px", borderRadius: 10, background: "#f1f5f9", color: "#64748b", border: "none", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                      Annuler
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}