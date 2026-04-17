// ============================================================
// OffreDetail.jsx — Détail d'une offre + carte + SmartMatch + postuler
// ============================================================
import React, { useState, useEffect } from "react";
import { MapPin, ArrowLeft, Upload, Sparkles, Zap, FileEdit } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../api/axiosConfig";
import EntrepriseAvatar from "./EntrepriseAvatar";
import { resolveOffreId, extractTextFromPDF, loadPDFjs, CAT_COLORS } from "./sharedStyles";

// ── Carte OpenStreetMap ──
function OffreMap({ localisation, nomEntreprise }) {
  const [coords, setCoords] = useState(null);
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    if (!localisation) { setStatus("notfound"); return; }
    setStatus("loading"); setCoords(null);
    fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(localisation)}&format=json&limit=1`, { headers: { "Accept-Language": "fr" } })
      .then(r => r.json()).then(data => {
        if (!data || data.length === 0) { setStatus("notfound"); return; }
        setCoords({ lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) });
        setStatus("found");
      }).catch(() => setStatus("notfound"));
  }, [localisation]);
  if (!localisation) return null;
  const iframeSrc = coords ? `https://www.openstreetmap.org/export/embed.html?bbox=${coords.lon - 0.02},${coords.lat - 0.015},${coords.lon + 0.02},${coords.lat + 0.015}&layer=mapnik&marker=${coords.lat},${coords.lon}` : null;
  return (
    <div className="dc-map-section">
      <h3><MapPin size={16} color="#26c1c9" /> Localisation de l'entreprise</h3>
      {status === "loading" && <div className="dc-map-loading"><span style={{ animation: "dc-spin 1s linear infinite", display: "inline-block" }}>⟳</span>&nbsp;Chargement...</div>}
      {status === "notfound" && <div className="dc-map-notfound"><MapPin size={18} /> Localisation introuvable</div>}
      {status === "found" && iframeSrc && (<>
        <div className="dc-map-company-banner">
          <div style={{ width: 40, height: 40, borderRadius: 10, background: "linear-gradient(135deg,#26c1c9,#0891b2)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: 16, flexShrink: 0 }}>{nomEntreprise ? nomEntreprise[0].toUpperCase() : "🏢"}</div>
          <div><div className="dc-map-company-name">{nomEntreprise || "Entreprise"}</div><div className="dc-map-company-loc"><MapPin size={11} style={{ verticalAlign: "middle" }} /> {localisation}</div></div>
        </div>
        <div className="dc-map-container"><iframe title={`Carte ${localisation}`} src={iframeSrc} width="100%" height="300" style={{ border: "none", display: "block" }} loading="lazy" allowFullScreen /></div>
        <div className="dc-map-address"><MapPin size={14} /><span>{localisation}</span><span>·</span><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(localisation)}`} target="_blank" rel="noopener noreferrer">Ouvrir dans Google Maps →</a></div>
      </>)}
    </div>
  );
}

// ── Score Ring ──
function ScoreRing({ score }) {
  const r = 40, cx = 50, cy = 50, circumference = 2 * Math.PI * r;
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const color = safeScore >= 70 ? "#d97820" : safeScore >= 40 ? "#d97706" : "#dc2626";
  const offset = circumference - (safeScore / 100) * circumference;
  return (
    <div className="sm-score-ring">
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" style={{ transition: "stroke-dashoffset 1.2s ease" }} />
      </svg>
      <div className="sm-score-val">
        <span className="sm-score-num" style={{ color }}>{safeScore}</span>
        <span className="sm-score-pct">/ 100</span>
      </div>
    </div>
  );
}

// ── Smart Match Section ──
function SmartMatchSection({ offre, profilNom, onViewCours }) {
  const [cvFile, setCvFile] = useState(null);
  const [cvText, setCvText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [generatingLettre, setGeneratingLettre] = useState(false);
  const [lettreIA, setLettreIA] = useState("");
  const [lettreVisible, setLettreVisible] = useState(false);

  useEffect(() => { loadPDFjs(); }, []);

  const getOffreId = () => {
    const id = resolveOffreId(offre);
    if (!id) console.error("❌ offreId introuvable:", offre);
    return id;
  };

  const handleCvChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setCvFile(file);
    setResult(null);
    setLettreIA(""); setLettreVisible(false);
    try { const text = await extractTextFromPDF(file); setCvText(text); }
    catch { setCvText(""); }
  };

  const handleAnalyze = async () => {
    if (!cvFile) { toast.error("Uploadez votre CV d'abord !"); return; }
    if (!cvText || cvText.length < 30) { toast.error("Impossible d'extraire le texte du CV."); return; }
    const offreId = getOffreId();
    if (!offreId) { toast.error("ID de l'offre introuvable."); return; }
    setAnalyzing(true); setResult(null);
    try {
      const res = await api.post("/matching/analyze", { cvText, offreId });
      const raw = res.data;
      const rawScore = raw?.score_matching ?? raw?.scoreMatching ?? raw?.score ?? raw?.Score ?? null;
      let scoreVal = 0;
      if (typeof rawScore === "number" && !isNaN(rawScore)) scoreVal = rawScore;
      else if (typeof rawScore === "string") { const p = parseFloat(rawScore.replace(",", ".")); if (!isNaN(p)) scoreVal = p; }
      scoreVal = Math.max(0, Math.min(100, Math.round(scoreVal)));
      setResult({
        ...raw, score_matching: scoreVal,
        points_forts: Array.isArray(raw?.points_forts) ? raw.points_forts : (Array.isArray(raw?.pointsForts) ? raw.pointsForts : []),
        competences_manquantes: Array.isArray(raw?.competences_manquantes) ? raw.competences_manquantes : (Array.isArray(raw?.competencesManquantes) ? raw.competencesManquantes : []),
        conseil: raw?.conseil ?? raw?.recommendation ?? "",
        resume_matching: raw?.resume_matching ?? raw?.resumeMatching ?? "",
        coursSuggeres: Array.isArray(raw?.coursSuggeres) ? raw.coursSuggeres : [],
      });

      // ── Notifier l'admin des compétences manquantes liées à l'offre ──
      const skillsManquants = [
        ...(Array.isArray(raw?.competences_manquantes)  ? raw.competences_manquantes  : []),
        ...(Array.isArray(raw?.competencesManquantes)   ? raw.competencesManquantes   : []),
      ].filter(Boolean);

      if (skillsManquants.length > 0) {
        try {
          const userInfo    = JSON.parse(localStorage.getItem("user") || "{}");
          const candidatNom = profilNom || userInfo.nom || userInfo.prenom || userInfo.email || "Un candidat";
          const posteLabel  = offre?.titre || "un poste";
          const entreprise  = offre?.nomEntreprise ? ` chez ${offre.nomEntreprise}` : "";
          const skillsText  = skillsManquants.slice(0, 6).join(", ");
          const msgText     = `📊 Analyse CV — ${candidatNom} pour le poste : ${posteLabel}${entreprise} — Compétences manquantes : ${skillsText}.`;

          // ── Sauvegarde locale garantie (fonctionne même si le backend échoue) ──
          const demandeLocale = {
            id:            `local_${Date.now()}`,
            type:          "COURS_MANQUANT",
            message:       msgText,
            candidatId:    userInfo.id,
            candidatNom,
            posteVise:     posteLabel,
            offreTitre:    offre?.titre        || null,
            entrepriseNom: offre?.nomEntreprise || null,
            offreId:       resolveOffreId(offre) || null,
            skillsManquants,
            createdAt:     new Date().toISOString(),
            lu:            false,
          };
          try {
            const existing = JSON.parse(localStorage.getItem("cours_manquants_pending") || "[]");
            // Éviter les doublons (même candidat + même offre dans les 10 dernières minutes)
            const recent = existing.filter(d => {
              const age = Date.now() - new Date(d.createdAt).getTime();
              return !(d.candidatId === demandeLocale.candidatId && d.offreId === demandeLocale.offreId && age < 600000);
            });
            localStorage.setItem("cours_manquants_pending", JSON.stringify([demandeLocale, ...recent].slice(0, 50)));
          } catch { /* silencieux */ }

          // ── Essai backend ──
          try {
            await api.post("/notifications/admin", {
              type:          "COURS_MANQUANT",
              message:       msgText,
              candidatId:    userInfo.id,
              candidatNom,
              posteVise:     posteLabel,
              offreTitre:    offre?.titre        || null,
              entrepriseNom: offre?.nomEntreprise || null,
              offreId:       resolveOffreId(offre) || null,
              skillsManquants,
            });
          } catch { /* silencieux */ }
        } catch { /* silencieux — pas critique */ }
      }
    } catch (err) { toast.error(err.response?.data || "Erreur analyse IA"); }
    finally { setAnalyzing(false); }
  };

  const handleGenererLettre = async () => {
    if (!cvText || cvText.length < 30) { toast.error("Uploadez d'abord votre CV !"); return; }
    const offreId = getOffreId();
    if (!offreId) { toast.error("ID de l'offre introuvable."); return; }
    setGeneratingLettre(true); setLettreVisible(true); setLettreIA("");
    try {
      const res = await api.post("/matching/lettre", { cvText, offreId, candidatNom: profilNom || "" });
      setLettreIA(res.data?.lettre || res.data || "");
    } catch { toast.error("Erreur génération lettre IA"); setLettreVisible(false); }
    finally { setGeneratingLettre(false); }
  };

  const scoreInt = result !== null ? (result.score_matching ?? null) : null;
  const missing = result?.competences_manquantes ?? [];
  const strengths = result?.points_forts ?? [];
  const suggestedCours = result?.coursSuggeres ?? [];
  const conseil = result?.conseil || null;
  const resumeMatching = result?.resume_matching || null;

  return (
    <div className="sm-section">
      <div className="sm-banner">
        <div className="sm-banner-left">
          <div className="sm-banner-title"><Zap size={18} color="#26c1c9" /> Analyse IA de compatibilité</div>
          <div className="sm-banner-sub">Uploadez votre CV — l'IA analyse votre compatibilité avec ce poste</div>
          <div className="sm-upload-row">
            <label className={`sm-upload-label ${cvFile ? "has-file" : ""}`}>
              <input type="file" accept=".pdf" style={{ display: "none" }} onChange={handleCvChange} />
              <Upload size={15} />
              {cvFile ? <span>📄 {cvFile.name}</span> : <span>Uploader votre CV (PDF)</span>}
            </label>
            {cvFile && (
              <button className="sm-btn-analyze" onClick={handleAnalyze} disabled={analyzing}>
                {analyzing ? <><span style={{ animation: "dc-spin 1s linear infinite", display: "inline-block" }}>⟳</span> Analyse...</> : <><Sparkles size={15} /> Analyser</>}
              </button>
            )}
          </div>
        </div>
        {scoreInt !== null && !analyzing && <ScoreRing score={scoreInt} />}
        {analyzing && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0 }}>
            <div style={{ width: 90, height: 90, borderRadius: "50%", background: "rgba(255,255,255,0.06)", border: "2px solid rgba(38,193,201,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Sparkles size={28} color="#26c1c9" style={{ animation: "dc-spin 2s linear infinite" }} />
            </div>
            <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>IA analyse...</div>
          </div>
        )}
      </div>

      {result && !analyzing && (
        <>
          {resumeMatching && (
            <div style={{ marginTop: 20, background: "#fff", borderRadius: 16, padding: "18px 20px", border: "1.5px solid #e2e8f0" }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Résumé de l'analyse</div>
              <p style={{ fontSize: 14, color: "#475569", lineHeight: 1.7 }}>{resumeMatching}</p>
            </div>
          )}
          <div className="sm-result-grid">
            <div className="sm-panel">
              <div className="sm-panel-title" style={{ color: "#d97820" }}>✅ Points forts</div>
              <div>{strengths.length > 0 ? strengths.map((s, i) => <span key={i} className="sm-skill-chip sm-skill-strength">{s}</span>) : <span style={{ color: "#94a3b8", fontSize: 13 }}>Aucun identifié</span>}</div>
            </div>
            <div className="sm-panel">
              <div className="sm-panel-title" style={{ color: "#dc2626" }}>⚠️ Compétences manquantes</div>
              <div>{missing.length > 0 ? missing.map((m, i) => <span key={i} className="sm-skill-chip sm-skill-missing">{m}</span>) : <span style={{ color: "#94a3b8", fontSize: 13 }}>Aucune manquante !</span>}</div>
            </div>
            {conseil && (
              <div className="sm-panel" style={{ gridColumn: "span 2" }}>
                <div className="sm-panel-title" style={{ color: "#0f172a" }}>💡 Conseil personnalisé</div>
                <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.7 }}>{conseil}</p>
              </div>
            )}
            {suggestedCours.length > 0 && (
              <div className="sm-panel" style={{ gridColumn: "span 2" }}>
                <div className="sm-panel-title" style={{ color: "#d97820" }}>📚 Cours recommandés</div>
                {suggestedCours.slice(0, 3).map((c, i) => (
                  <div key={i} className="sm-cours-mini" onClick={() => onViewCours(c)}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: "#f0fdf4", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>📖</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{c.titre || c}</div>
                      {c.categorie && <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>{c.categorie}</div>}
                    </div>
                  </div>
                ))}
                <button onClick={() => onViewCours(null)} style={{ marginTop: 8, fontSize: 12, color: "var(--cyan)", fontWeight: 700, background: "none", border: "none", cursor: "pointer", padding: 0 }}>Voir tous les cours →</button>
              </div>
            )}
          </div>
        </>
      )}

      {cvFile && (
        <div className="lm-section">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: lettreVisible ? 12 : 0 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", display: "flex", alignItems: "center", gap: 8 }}><FileEdit size={16} color="#26c1c9" /> Lettre de motivation</div>
            {!lettreVisible && (
              <button className="lm-generate-btn" onClick={handleGenererLettre} disabled={generatingLettre}>
                {generatingLettre ? <><span style={{ animation: "dc-spin 1s linear infinite", display: "inline-block" }}>⟳</span> Génération...</> : <><Sparkles size={14} /> Générer avec l'IA</>}
              </button>
            )}
            {lettreVisible && (
              <div style={{ display: "flex", gap: 8 }}>
                {!generatingLettre && <button className="lm-generate-btn" onClick={handleGenererLettre} style={{ fontSize: 12, padding: "7px 14px" }}><Sparkles size={13} /> Regénérer</button>}
                <button onClick={() => { setLettreVisible(false); setLettreIA(""); }}
                  style={{ padding: "7px 12px", borderRadius: 8, border: "1.5px solid #e2e8f0", background: "#fff", cursor: "pointer", color: "#94a3b8", fontSize: 12, fontWeight: 600, fontFamily: "inherit" }}>Masquer</button>
              </div>
            )}
          </div>
          {lettreVisible && (
            <div className="lm-textarea-wrap">
              {lettreIA && <div className="lm-badge"><Sparkles size={10} /> Généré par IA</div>}
              {generatingLettre
                ? <div style={{ padding: "20px 14px", borderRadius: 12, border: "2px solid #e2e8f0", background: "#f8fafc", display: "flex", flexDirection: "column", gap: 10 }}>
                  {[1, 2, 3, 4, 5].map(i => <div key={i} className="sm-loading-bar" style={{ width: `${[90, 75, 85, 60, 40][i - 1]}%`, height: 12 }} />)}
                </div>
                : <textarea className="lm-textarea" value={lettreIA} onChange={e => setLettreIA(e.target.value)}
                  placeholder="La lettre générée par l'IA apparaîtra ici." />
              }
              {lettreIA && !generatingLettre && (
                <button onClick={() => { navigator.clipboard.writeText(lettreIA); toast.success("✅ Lettre copiée !"); }}
                  style={{ marginTop: 8, padding: "8px 16px", borderRadius: 8, border: "1.5px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 700, fontSize: 12, fontFamily: "inherit", color: "#475569", display: "flex", alignItems: "center", gap: 6 }}>
                  📋 Copier la lettre
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Styles contact ──
const contactCard = {
  background: "#fff",
  border: "1.5px solid #e2e8f0",
  borderRadius: 12,
  padding: "12px 14px",
};
const contactLabel = {
  fontSize: 10,
  fontWeight: 700,
  color: "#94a3b8",
  textTransform: "uppercase",
  letterSpacing: 0.5,
  marginBottom: 4,
};
const contactValue = {
  fontSize: 13,
  fontWeight: 600,
  color: "#0f172a",
  wordBreak: "break-all",
};
export default function OffreDetail({
  offre,
  offres,
  dejaCandidature,
  nomAffiche,
  onBack,
  onOpenModal,
  onViewCours,
}) {
  const [entrepriseInfo, setEntrepriseInfo] = useState(null);

  // Charger les infos entreprise (email, site, téléphone…)
  useEffect(() => {
    if (!offre?.entrepriseUserId && !offre?.entrepriseId) return;
    const userId = offre.entrepriseUserId || offre.entrepriseId;
    api.get(`/entreprises/${userId}`)
      .then(res => setEntrepriseInfo(res.data))
      .catch(() => {});
  }, [offre?.entrepriseUserId, offre?.entrepriseId]);

  const offresSimilaires = offres.filter(o =>
    o.id !== offre.id &&
    (
      (o.categorie && offre.categorie && o.categorie === offre.categorie) ||
      (o.typeContrat && offre.typeContrat && o.typeContrat === offre.typeContrat)
    )
  ).slice(0, 4);

  return (
    <>
      <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer", color: "var(--muted)", fontWeight: 600, marginBottom: 24, fontFamily: "inherit" }}>
        <ArrowLeft size={18} /> Retour
      </button>

      <div className="dc-detail">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, paddingBottom: 24, borderBottom: "2px solid #f1f5f9" }}>
          <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
            <EntrepriseAvatar entrepriseUserId={offre.entrepriseUserId} nomEntreprise={offre.nomEntreprise} size={64} />
            <div>
              <h1 className="dc-detail-title">{offre.titre}</h1>
              <div className="dc-detail-company">🏢 {offre.nomEntreprise || "Entreprise"}</div>
              <div className="dc-detail-tags">
                <span className="dc-tag dc-tag-contrat" style={{ fontSize: 13, padding: "6px 14px" }}>{offre.typeContrat}</span>
                <span className="dc-tag" style={{ background: "#f0fdf4", color: "#d97820", fontSize: 13, padding: "6px 14px" }}><MapPin size={12} style={{ verticalAlign: "middle" }} /> {offre.localisation}</span>
                {offre.nombrePostes && <span className="dc-tag dc-tag-postes" style={{ fontSize: 13, padding: "6px 14px" }}>👥 {offre.nombrePostes} poste(s)</span>}
                {offre.salaireMin && offre.salaireMax && <span className="dc-tag dc-tag-salaire" style={{ fontSize: 13, padding: "6px 14px" }}>💰 {offre.salaireMin} – {offre.salaireMax} {offre.devise||"TND"}</span>}
              </div>
            </div>
          </div>
          <button className="dc-btn-postuler" disabled={dejaCandidature.has(offre.id)} onClick={onOpenModal} style={{ padding: "12px 28px", fontSize: 14 }}>
            {dejaCandidature.has(offre.id) ? "Déjà postulé ✅" : "Postuler →"}
          </button>
        </div>

        <h3 style={{ fontWeight: 800, marginBottom: 12 }}>Description</h3>
        <p className="dc-detail-desc">{offre.description || "Aucune description."}</p>

        {/* ── Infos de contact entreprise ── */}
        {(entrepriseInfo || offre.nomEntreprise) && (
          <div style={{
            margin: "24px 0",
            background: "linear-gradient(135deg, rgba(38,193,201,0.06), rgba(242,140,40,0.04))",
            border: "1.5px solid rgba(38,193,201,0.18)",
            borderRadius: 18,
            padding: "20px 24px",
          }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
              🏢 À propos de l'entreprise
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>

              {/* Nom */}
              {offre.nomEntreprise && (
                <div style={contactCard}>
                  <div style={contactLabel}>Entreprise</div>
                  <div style={contactValue}>{offre.nomEntreprise}</div>
                </div>
              )}

              {/* Email */}
              {entrepriseInfo?.emailEntreprise && (
                <div style={contactCard}>
                  <div style={contactLabel}>✉️ Email</div>
                  <a href={`mailto:${entrepriseInfo.emailEntreprise}`} style={{ ...contactValue, color: "#26c1c9", textDecoration: "none", fontWeight: 700 }}>
                    {entrepriseInfo.emailEntreprise}
                  </a>
                </div>
              )}

              {/* Téléphone */}
              {entrepriseInfo?.telephone && (
                <div style={contactCard}>
                  <div style={contactLabel}>📞 Téléphone</div>
                  <a href={`tel:${entrepriseInfo.telephone}`} style={{ ...contactValue, color: "#26c1c9", textDecoration: "none", fontWeight: 700 }}>
                    {entrepriseInfo.telephone}
                  </a>
                </div>
              )}

              {/* Secteur */}
              {entrepriseInfo?.secteur && (
                <div style={contactCard}>
                  <div style={contactLabel}>🏭 Secteur</div>
                  <div style={contactValue}>{entrepriseInfo.secteur}</div>
                </div>
              )}

              {/* Taille */}
              {entrepriseInfo?.taille && (
                <div style={contactCard}>
                  <div style={contactLabel}>👥 Taille</div>
                  <div style={contactValue}>{entrepriseInfo.taille}</div>
                </div>
              )}

              {/* Ville */}
              {(entrepriseInfo?.ville || offre.localisation) && (
                <div style={contactCard}>
                  <div style={contactLabel}>📍 Ville</div>
                  <div style={contactValue}>{entrepriseInfo?.ville || offre.localisation}</div>
                </div>
              )}

              {/* Site web */}
              {entrepriseInfo?.siteWeb && (
                <div style={contactCard}>
                  <div style={contactLabel}>🌐 Site web</div>
                  <a href={entrepriseInfo.siteWeb.startsWith("http") ? entrepriseInfo.siteWeb : `https://${entrepriseInfo.siteWeb}`}
                    target="_blank" rel="noopener noreferrer"
                    style={{ ...contactValue, color: "#26c1c9", textDecoration: "none", fontWeight: 700 }}>
                    {entrepriseInfo.siteWeb}
                  </a>
                </div>
              )}
            </div>

            {/* Description entreprise */}
            {entrepriseInfo?.description && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid rgba(38,193,201,0.12)", fontSize: 13, color: "#64748b", lineHeight: 1.7 }}>
                {entrepriseInfo.description}
              </div>
            )}
          </div>
        )}

        <SmartMatchSection offre={offre} profilNom={nomAffiche} onViewCours={onViewCours} />
        <OffreMap localisation={offre.localisation} nomEntreprise={offre.nomEntreprise} />

        {offresSimilaires.length > 0 && (
          <div className="dc-similar">
            <h3 className="dc-similar-title">Offres similaires</h3>
            <div className="dc-similar-grid">
              {offresSimilaires.map(o => (
                <div key={o.id} className="dc-card" style={{ padding: 16 }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
                    <EntrepriseAvatar entrepriseUserId={o.entrepriseUserId} nomEntreprise={o.nomEntreprise} size={32} />
                    <div>
                      <div className="dc-card-title" style={{ fontSize: 14 }}>{o.titre}</div>
                      {o.nomEntreprise && <div className="dc-card-company" style={{ fontSize: 12 }}>{o.nomEntreprise}</div>}
                    </div>
                  </div>
                  <div className="dc-card-loc"><MapPin size={11} style={{ verticalAlign: "middle" }} /> {o.localisation}</div>
                  <div className="dc-card-tags" style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span className="dc-tag dc-tag-contrat">{o.typeContrat}</span>
                    {o.categorie && (
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 8px", borderRadius: 6, background: "rgba(38,193,201,0.10)", color: "#0891b2" }}>
                        {o.categorie}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}