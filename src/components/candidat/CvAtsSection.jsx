// ============================================================
// CvAtsSection.jsx — Analyse ATS du CV via le backend Spring
// ============================================================
import React, { useState, useRef } from "react";
import { Upload, ScanSearch, CheckCircle, XCircle, ChevronDown, ChevronUp, Loader } from "lucide-react";
import api from "../../api/axiosConfig";

function ScoreCircle({ score }) {
  const color = score >= 75 ? "#F28C28" : score >= 50 ? "#f59e0b" : "#ef4444";
  const bg    = score >= 75 ? "#f0fdf4" : score >= 50 ? "#fffbeb" : "#fef2f2";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <div style={{ width: 110, height: 110, borderRadius: "50%", background: bg, border: `6px solid ${color}`, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        <span style={{ fontSize: 30, fontWeight: 900, color }}>{score}</span>
        <span style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8" }}>/100</span>
      </div>
      <div style={{ fontWeight: 800, fontSize: 13, color }}>
        {score >= 75 ? "✅ Excellent" : score >= 50 ? "⚠️ À améliorer" : "❌ Faible"}
      </div>
    </div>
  );
}

function Chip({ text, type }) {
  const map = {
    good: { bg: "#f0fdf4", color: "#d97820", border: "#bbf7d0", icon: "✓" },
    bad:  { bg: "#fef2f2", color: "#dc2626", border: "#fecaca", icon: "✗" },
  };
  const s = map[type] || map.good;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 8, padding: "4px 10px", fontSize: 12, fontWeight: 700, margin: "3px 4px 3px 0" }}>
      {s.icon} {text}
    </span>
  );
}

function Section({ title, icon, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #e2e8f0", marginBottom: 16, overflow: "hidden" }}>
      <div onClick={() => setOpen(o => !o)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", cursor: "pointer", userSelect: "none" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: 14, color: "#0f172a" }}>
          <span>{icon}</span> {title}
        </div>
        {open ? <ChevronUp size={16} color="#94a3b8" /> : <ChevronDown size={16} color="#94a3b8" />}
      </div>
      {open && <div style={{ padding: "0 20px 20px" }}>{children}</div>}
    </div>
  );
}

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

// ── Match platform cours against missing skills from ATS result ──
function matchCoursWithSkills(platformCours, result) {
  if (!platformCours?.length) return [];

  // Collect all "missing" keywords from ATS result
  const missing = [
    ...(result.mots_cles_manquants     || []),
    ...(result.competences_manquantes  || []),
    ...(result.points_faibles          || []),
  ].map(s => s.toLowerCase());

  if (!missing.length) return platformCours.slice(0, 3);

  // Score each cours by how many missing keywords it matches
  const scored = platformCours.map(cours => {
    const haystack = [
      cours.titre          || "",
      cours.description    || "",
      cours.categorie      || "",
      cours.skillsCibles   || "",   // ✅ champ principal du modèle Course
      cours.instructeurNom || "",   // ✅ champ ajouté au modèle
    ].join(" ").toLowerCase();

    const score = missing.filter(kw => haystack.includes(kw)).length;
    return { ...cours, _matchScore: score };
  });

  // Return matched ones first, then fill up to 4 total
  const matched   = scored.filter(c => c._matchScore > 0).sort((a, b) => b._matchScore - a._matchScore);
  const unmatched = scored.filter(c => c._matchScore === 0);
  return [...matched, ...unmatched].slice(0, 4);
}

export default function CvAtsSection({ userId, onViewCours }) {
  const [cvFile,         setCvFile]         = useState(null);
  const [posteVise,      setPosteVise]      = useState("");
  const [loading,        setLoading]        = useState(false);
  const [result,         setResult]         = useState(null);
  const [error,          setError]          = useState(null);
  const [platformCours,  setPlatformCours]  = useState([]);
  const fileRef = useRef(null);

  // Fetch platform cours once on mount
  React.useEffect(() => {
    api.get("/cours").then(res => {
      setPlatformCours(Array.isArray(res.data) ? res.data.filter(c => c.publie !== false) : []);
    }).catch(() => {});
  }, []);

  const handleFile = e => {
    const f = e.target.files[0];
    if (f && (f.type === "application/pdf" || f.type.includes("word") || f.name.endsWith(".docx"))) {
      setCvFile(f); setResult(null); setError(null);
    } else {
      setError("Veuillez uploader un fichier PDF ou Word (.docx)");
    }
  };

  const handleDrop = e => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) handleFile({ target: { files: [f] } });
  };

  const analyseCV = async () => {
    if (!cvFile) { setError("Veuillez uploader votre CV"); return; }
    setLoading(true); setError(null); setResult(null);
    try {
      const fd = new FormData();
      fd.append("cv", cvFile);
      if (posteVise.trim()) fd.append("posteVise", posteVise.trim());

      // ✅ Appel backend Spring — le token JWT est injecté automatiquement par axiosConfig
      const res = await api.post("/matching/ats", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(res.data);

      // ── Notifier l'admin des compétences manquantes ──
      const missingSkills = [
        ...(res.data.mots_cles_manquants    || []),
        ...(res.data.competences_manquantes || []),
        ...(res.data.points_faibles         || []),
      ].filter(Boolean);

      if (missingSkills.length > 0) {
        try {
          const userInfo    = JSON.parse(localStorage.getItem("user") || "{}");
          const candidatNom = userInfo.nom || userInfo.prenom || userInfo.email || "Un candidat";
          const posteText   = posteVise.trim() ? ` pour le poste : ${posteVise.trim()}` : "";
          const skillsText  = missingSkills.slice(0, 6).join(", ");
          const msgText     = `📊 Analyse CV — ${candidatNom}${posteText} — Compétences manquantes : ${skillsText}.`;

          // ── Sauvegarde locale garantie ──
          const demandeLocale = {
            id:              `local_${Date.now()}`,
            type:            "COURS_MANQUANT",
            message:         msgText,
            candidatId:      userInfo.id,
            candidatNom,
            posteVise:       posteVise.trim() || null,
            skillsManquants: missingSkills,
            createdAt:       new Date().toISOString(),
            lu:              false,
          };
          try {
            const existing = JSON.parse(localStorage.getItem("cours_manquants_pending") || "[]");
            const recent = existing.filter(d => {
              const age = Date.now() - new Date(d.createdAt).getTime();
              return !(d.candidatId === demandeLocale.candidatId && age < 600000);
            });
            localStorage.setItem("cours_manquants_pending", JSON.stringify([demandeLocale, ...recent].slice(0, 50)));
          } catch { /* silencieux */ }

          // ── Essai backend ──
          try {
            await api.post("/notifications/admin", {
              type:            "COURS_MANQUANT",
              message:         msgText,
              candidatId:      userInfo.id,
              candidatNom,
              posteVise:       posteVise.trim() || null,
              skillsManquants: missingSkills,
            });
          } catch { /* silencieux */ }
        } catch { /* silencieux — pas critique */ }
      }
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message;
      setError(msg || "Erreur lors de l'analyse. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <header className="dc-header">
        <div>
          <h1 className="dc-title">Analyse CV ATS 🤖</h1>
          <p className="dc-subtitle">Optimisez votre CV avec l'intelligence artificielle</p>
        </div>
      </header>

      {/* ── Zone upload ── */}
      <div
        style={{ background: "#fff", borderRadius: 20, border: `2px dashed ${cvFile ? "#26c1c9" : "#cbd5e1"}`, padding: 36, marginBottom: 24, textAlign: "center", cursor: "pointer", transition: "0.3s" }}
        onDragOver={e => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}>
        <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" style={{ display: "none" }} onChange={handleFile} />
        {cvFile ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <div style={{ width: 56, height: 56, background: "#f0fdf4", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <CheckCircle size={28} color="#F28C28" />
            </div>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#0f172a" }}>{cvFile.name}</div>
            <div style={{ fontSize: 12, color: "#94a3b8" }}>{(cvFile.size / 1024).toFixed(1)} KB · Cliquer pour changer</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <div style={{ width: 56, height: 56, background: "rgba(38,193,201,0.08)", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Upload size={26} color="#26c1c9" />
            </div>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#0f172a" }}>Déposez votre CV ici</div>
            <div style={{ fontSize: 13, color: "#94a3b8" }}>PDF ou Word (.docx) · Max 10 MB</div>
          </div>
        )}
      </div>

      {/* ── Poste visé ── */}
      <div style={{ marginBottom: 20 }}>
        <label style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", display: "block", marginBottom: 8 }}>
          🎯 Poste visé <span style={{ color: "#94a3b8", fontWeight: 500 }}>(optionnel — pour une analyse ciblée)</span>
        </label>
        <input
          value={posteVise}
          onChange={e => setPosteVise(e.target.value)}
          placeholder="ex: Développeur React, Data Analyst, Chef de projet..."
          style={{ width: "100%", padding: "12px 16px", borderRadius: 12, border: "2px solid #e2e8f0", fontSize: 14, fontFamily: "inherit", outline: "none", transition: "0.3s", boxSizing: "border-box" }}
          onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
          onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }}
        />
      </div>

      {/* ── Erreur ── */}
      {error && (
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12, padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 8, color: "#dc2626", fontWeight: 600, fontSize: 13 }}>
          <XCircle size={16} /> {error}
        </div>
      )}

      {/* ── Bouton analyse ── */}
      <button
        onClick={analyseCV}
        disabled={loading || !cvFile}
        style={{ width: "100%", padding: "15px 24px", borderRadius: 14, background: loading || !cvFile ? "#e2e8f0" : "#060b13", color: loading || !cvFile ? "#94a3b8" : "#fff", border: "none", fontWeight: 800, fontSize: 15, cursor: loading || !cvFile ? "not-allowed" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, transition: "0.3s", marginBottom: 32 }}>
        {loading
          ? <><Loader size={18} style={{ animation: "spin 1s linear infinite" }} /> Analyse en cours...</>
          : <><ScanSearch size={18} /> Analyser mon CV avec l'IA</>}
      </button>

      {/* ── Résultats ── */}
      {result && (
        <div>
          {/* Score + Résumé */}
          <div style={{ background: "#fff", borderRadius: 20, border: "1px solid #e2e8f0", padding: 28, marginBottom: 20, display: "flex", alignItems: "center", gap: 32 }}>
            <ScoreCircle score={result.score ?? result.score_matching ?? 0} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Résumé de l'analyse</div>
              <p style={{ fontSize: 15, color: "#0f172a", fontWeight: 600, lineHeight: 1.6, marginBottom: 14 }}>
                {result.resume || result.resume_matching || result.conseil || "Analyse complète ci-dessous."}
              </p>
              {result.lisibilite_ats && (
                <span style={{ padding: "3px 10px", borderRadius: 8, background: result.lisibilite_ats === "Bonne" ? "#f0fdf4" : result.lisibilite_ats === "Moyenne" ? "#fffbeb" : "#fef2f2", color: result.lisibilite_ats === "Bonne" ? "#d97820" : result.lisibilite_ats === "Moyenne" ? "#b45309" : "#dc2626", fontWeight: 800, fontSize: 12 }}>
                  Lisibilité ATS : {result.lisibilite_ats}
                </span>
              )}
              {result.conseil_format && <div style={{ fontSize: 12, color: "#64748b", fontStyle: "italic", marginTop: 8 }}>💡 {result.conseil_format}</div>}
            </div>
          </div>

          {/* Points forts / faibles */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            {(result.points_forts || []).length > 0 && (
              <div style={{ background: "#f0fdf4", borderRadius: 16, border: "1px solid #bbf7d0", padding: 20 }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: "#d97820", marginBottom: 12 }}>✅ Points forts</div>
                {result.points_forts.map((p, i) => (
                  <div key={i} style={{ fontSize: 13, color: "#d97820", fontWeight: 600, display: "flex", gap: 8, marginBottom: 8 }}>
                    <span>•</span> {p}
                  </div>
                ))}
              </div>
            )}
            {(result.points_faibles || result.competences_manquantes || []).length > 0 && (
              <div style={{ background: "#fef2f2", borderRadius: 16, border: "1px solid #fecaca", padding: 20 }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: "#dc2626", marginBottom: 12 }}>⚠️ Points à améliorer</div>
                {(result.points_faibles || result.competences_manquantes || []).map((p, i) => (
                  <div key={i} style={{ fontSize: 13, color: "#b91c1c", fontWeight: 600, display: "flex", gap: 8, marginBottom: 8 }}>
                    <span>•</span> {p}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sections CV */}
          {result.sections && (
            <Section title="Sections du CV" icon="📑">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {Object.entries(result.sections).map(([key, val]) => (
                  <div key={key} style={{ background: val.present ? "#f0fdf4" : "#fef2f2", borderRadius: 10, border: `1px solid ${val.present ? "#bbf7d0" : "#fecaca"}`, padding: "10px 14px", display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <span style={{ fontSize: 16, marginTop: 1 }}>{val.present ? "✅" : "❌"}</span>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13, color: "#0f172a", textTransform: "capitalize" }}>{key}</div>
                      {val.note && <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{val.note}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Mots-clés */}
          {((result.mots_cles_presents || []).length > 0 || (result.mots_cles_manquants || []).length > 0) && (
            <Section title="Mots-clés ATS" icon="🔑">
              {(result.mots_cles_presents || []).length > 0 && (
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "#d97820", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Présents dans votre CV</div>
                  <div>{result.mots_cles_presents.map((m, i) => <Chip key={i} text={m} type="good" />)}</div>
                </div>
              )}
              {(result.mots_cles_manquants || []).length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "#dc2626", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>À ajouter pour optimiser</div>
                  <div>{result.mots_cles_manquants.map((m, i) => <Chip key={i} text={m} type="bad" />)}</div>
                </div>
              )}
            </Section>
          )}

          {/* Conseils */}
          {(result.conseils_prioritaires || []).length > 0 && (
            <Section title="Conseils prioritaires" icon="🎯">
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {result.conseils_prioritaires.map((c, i) => (
                  <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", background: "#f8fafc", borderRadius: 10, padding: "12px 16px", border: "1px solid #e2e8f0" }}>
                    <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#26c1c9", color: "#060b13", fontWeight: 900, fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</div>
                    <div style={{ fontSize: 13, color: "#0f172a", fontWeight: 600, lineHeight: 1.5 }}>{c}</div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Cours recommandés — depuis la plateforme, matchés aux skills manquants */}
          {(() => {
            const recommended = matchCoursWithSkills(platformCours, result);
            if (!recommended.length) return null;
            return (
              <Section title="Formations recommandées pour vous" icon="🎓">
                <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 16, marginTop: -4 }}>
                  Sélectionnées selon les compétences manquantes détectées dans votre CV
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {recommended.map((cours, i) => {
                    const isMatch = cours._matchScore > 0;
                    const catColors = {
                      "Développement": { bg: "rgba(38,193,201,0.10)", color: "#26c1c9" },
                      "Marketing":     { bg: "rgba(8,145,178,0.10)",  color: "#0891b2" },
                      "Design":        { bg: "rgba(6,140,180,0.10)",  color: "#0684a8" },
                      "Data":          { bg: "rgba(14,165,233,0.10)", color: "#0ea5e9" },
                      "Management":    { bg: "rgba(38,193,201,0.12)", color: "#0c99a0" },
                      "Langues":       { bg: "rgba(38,193,201,0.10)", color: "#26c1c9" },
                    };
                    const cat = catColors[cours.categorie] || { bg: "rgba(38,193,201,0.10)", color: "#26c1c9" };
                    return (
                      <div key={cours.id} style={{ background: "#fff", borderRadius: 14, border: `1.5px solid ${isMatch ? "rgba(38,193,201,0.35)" : "#e2e8f0"}`, padding: "14px 16px", display: "flex", alignItems: "center", gap: 14, transition: "0.2s", cursor: onViewCours ? "pointer" : "default" }}
                        onClick={() => onViewCours && onViewCours(cours)}
                        onMouseEnter={e => e.currentTarget.style.borderColor = "#26c1c9"}
                        onMouseLeave={e => e.currentTarget.style.borderColor = isMatch ? "rgba(38,193,201,0.35)" : "#e2e8f0"}>
                        {/* Icon catégorie */}
                        <div style={{ width: 44, height: 44, borderRadius: 12, background: "linear-gradient(135deg,#060b13,#0c1f3d)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>
                          {{ "Développement": "💻", "Marketing": "📢", "Design": "🎨", "Data": "📊", "Management": "🏆", "Langues": "🌍" }[cours.categorie] || "📚"}
                        </div>
                        {/* Info */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 800, fontSize: 13, color: "#0f172a", marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {cours.titre}
                          </div>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                            <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6, background: cat.bg, color: cat.color }}>{cours.categorie}</span>
                            <span style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8" }}>{cours.niveau}</span>
                            {cours.dureeMinutes && <span style={{ fontSize: 11, color: "#94a3b8" }}>⏱ {cours.dureeMinutes} min</span>}
                          </div>
                        </div>
                        {/* Match badge */}
                        {isMatch
                          ? <span style={{ fontSize: 11, fontWeight: 800, padding: "4px 10px", borderRadius: 8, background: "rgba(38,193,201,0.12)", color: "#26c1c9", flexShrink: 0 }}>✦ Recommandé</span>
                          : <span style={{ fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 8, background: "#f1f5f9", color: "#94a3b8", flexShrink: 0 }}>Voir →</span>
                        }
                      </div>
                    );
                  })}
                </div>
              </Section>
            );
          })()}
        </div>
      )}
    </>
  );
}