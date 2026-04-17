// ============================================================
// TopCandidatsPanel.jsx — Meilleurs candidats par offre + recommandations IA
// AMÉLIORATIONS :
//   ✅ Bouton "Analyser avec IA" (POST /matching-ia/offre/{id}/analyser)
//   ✅ Indicateur de progression pendant l'analyse
//   ✅ Relance automatique après analyse réussie
//   ✅ Score ring animé amélioré (lg + md)
//   ✅ Gestion erreurs claire (toast)
//   ✅ Badge "Déjà postulé" sur les cards IA matching
// ============================================================
import React, { useState, useEffect, useCallback } from "react";
import { Trophy, Zap, ChevronDown, ChevronUp, Eye, Star, TrendingUp, Users, RefreshCw, Loader } from "lucide-react";
import api from "../../api/axiosConfig";
import { getScoreColor, getScoreBg, getStatutBadge } from "./sharedGestion";

// ── Jauge de score animée ──────────────────────────────────
function ScoreGauge({ score, size = "md" }) {
  const color = getScoreColor(score);
  const radius = size === "lg" ? 32 : 22;
  const stroke = size === "lg" ? 5 : 4;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const svgSize = (radius + stroke + 4) * 2;

  return (
    <div style={{ position: "relative", width: svgSize, height: svgSize, flexShrink: 0 }}>
      <svg width={svgSize} height={svgSize} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={svgSize / 2} cy={svgSize / 2} r={radius}
          fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        <circle cx={svgSize / 2} cy={svgSize / 2} r={radius}
          fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${progress} ${circumference}`}
          strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.8s ease" }} />
      </svg>
      <div style={{
        position: "absolute", inset: 0, display: "flex",
        alignItems: "center", justifyContent: "center",
        flexDirection: "column"
      }}>
        <span style={{
          fontSize: size === "lg" ? 15 : 11,
          fontWeight: 900, color,
          lineHeight: 1
        }}>{Math.round(score)}%</span>
      </div>
    </div>
  );
}

// ── Badge de compétence ────────────────────────────────────
function SkillTag({ skill, matched }) {
  return (
    <span style={{
      padding: "3px 8px", borderRadius: 6, fontSize: 11, fontWeight: 700,
      background: matched ? "#f0fdf4" : "#fef2f2",
      color: matched ? "#16a34a" : "#dc2626",
      border: `1px solid ${matched ? "#bbf7d0" : "#fecaca"}`,
    }}>
      {matched ? "✓" : "✗"} {skill}
    </span>
  );
}

// ── Carte d'un candidat recommandé ────────────────────────
function CandidatMatchCard({ match, rank, onVoir, getCandName }) {
  const [expanded, setExpanded] = useState(false);
  const color = getScoreColor(match.scoreMatching ?? match.score ?? 0);
  const score = match.scoreMatching ?? match.score ?? 0;

  const parseSkills = (json) => {
    if (!json) return [];
    try { return JSON.parse(json); } catch { return json.split(",").map(s => s.trim()).filter(Boolean); }
  };

  const matchees   = parseSkills(match.competencesMatchees);
  const manquantes = parseSkills(match.competencesManquantes);

  const medals = ["🥇", "🥈", "🥉"];
  const medal = rank <= 3 ? medals[rank - 1] : null;

  return (
    <div style={{
      background: "#fff",
      border: rank === 1 ? "2px solid #fbbf24" : "1px solid #e2e8f0",
      borderRadius: 14, padding: "16px 20px",
      transition: "box-shadow 0.2s",
      boxShadow: rank === 1 ? "0 4px 20px rgba(251,191,36,0.15)" : "0 2px 8px rgba(0,0,0,0.04)",
    }}>
      {/* Header de la carte */}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {/* Rang + médaille */}
        <div style={{
          width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
          background: rank <= 3 ? "#fef3c7" : "#f8fafc",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: rank <= 3 ? 16 : 13, fontWeight: 800,
          color: rank <= 3 ? "#d97706" : "#94a3b8",
        }}>
          {medal ?? rank}
        </div>

        {/* Avatar initiales */}
        <div style={{
          width: 40, height: 40, borderRadius: 12, flexShrink: 0,
          background: `${color}18`, border: `2px solid ${color}33`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 16, fontWeight: 800, color,
        }}>
          {(match.candidatPrenom?.[0] || match.prenom?.[0] ||
            (match.candidat?.prenom)?.[0] || "?").toUpperCase()}
        </div>

        {/* Nom + email + badge postulé */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, color: "#0f172a", fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: 8 }}>
            {getCandName(match)}
            {match.dejaPostule && (
              <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 6px", borderRadius: 5, background: "#f0fdf4", color: "#16a34a", border: "1px solid #bbf7d0", flexShrink: 0 }}>
                A postulé
              </span>
            )}
          </div>
          {(match.candidatEmail || match.candidat?.user?.email) && (
            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
              {match.candidatEmail || match.candidat?.user?.email}
            </div>
          )}
        </div>

        {/* Score gauge */}
        <ScoreGauge score={score} size="md" />

        {/* Boutons */}
        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          <button
            onClick={() => setExpanded(e => !e)}
            style={{
              border: "none", background: "#f8fafc", color: "#64748b",
              cursor: "pointer", padding: "6px 10px", borderRadius: 8,
              display: "flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 600
            }}
          >
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            Détails
          </button>
          {onVoir && (
            <button
              onClick={() => onVoir(match)}
              style={{
                border: "none", background: "#f0fdf4", color: "#15803d",
                cursor: "pointer", padding: "6px 12px", borderRadius: 8,
                display: "flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700
              }}
            >
              <Eye size={13} /> Voir
            </button>
          )}
        </div>
      </div>

      {/* Section expandable */}
      {expanded && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid #f1f5f9" }}>
          {/* Explication IA */}
          {(match.explication || match.aiFeedback || match.resumeMatching) && (
            <div style={{
              background: "#f0f9ff", borderRadius: 10, padding: "12px 14px",
              fontSize: 13, lineHeight: 1.7, color: "#0c4a6e",
              border: "1px solid #bae6fd", marginBottom: 12
            }}>
              <div style={{ fontWeight: 700, marginBottom: 4, fontSize: 12, color: "#0891b2" }}>
                🤖 Analyse IA
              </div>
              {match.explication || match.resumeMatching || match.aiFeedback}
            </div>
          )}

          {/* Points forts */}
          {match.pointsForts && (
            <div style={{
              background: "#f0fdf4", borderRadius: 10, padding: "10px 14px",
              fontSize: 13, lineHeight: 1.6, color: "#14532d",
              border: "1px solid #bbf7d0", marginBottom: 12
            }}>
              <div style={{ fontWeight: 700, marginBottom: 4, fontSize: 12, color: "#16a34a" }}>
                ⭐ Points forts
              </div>
              {match.pointsForts}
            </div>
          )}

          {/* Conseil IA */}
          {match.conseilIa && (
            <div style={{
              background: "#fefce8", borderRadius: 10, padding: "10px 14px",
              fontSize: 13, lineHeight: 1.6, color: "#713f12",
              border: "1px solid #fde68a", marginBottom: 12
            }}>
              <div style={{ fontWeight: 700, marginBottom: 4, fontSize: 12, color: "#d97706" }}>
                💡 Conseil IA
              </div>
              {match.conseilIa}
            </div>
          )}

          {/* Compétences */}
          {(matchees.length > 0 || manquantes.length > 0) && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 8 }}>
                Compétences
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {matchees.map((s, i) => <SkillTag key={`m${i}`} skill={s} matched />)}
                {manquantes.map((s, i) => <SkillTag key={`x${i}`} skill={s} matched={false} />)}
              </div>
            </div>
          )}

          {/* Statut candidature si elle existe */}
          {match.statut && (
            <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12, color: "#64748b" }}>Statut candidature :</span>
              {getStatutBadge(match.statut)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  COMPOSANT PRINCIPAL
// ══════════════════════════════════════════════════════════
export default function TopCandidatsPanel({
  offres,
  allCandidatures,
  onOpenDetail,
  candNames,
}) {
  const [selectedOffreId, setSelectedOffreId] = useState("tous");
  const [mode, setMode]   = useState("score");     // "score" | "matching"
  const [seuil, setSeuil] = useState(0);            // filtre score minimum
  const [matchings, setMatchings] = useState([]);
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [analyzing, setAnalyzing]   = useState(false); // POST /analyser en cours
  const [analyzeMsg, setAnalyzeMsg] = useState("");     // résultat du POST
  const [topN, setTopN] = useState(5);

  // ── Charger les recommandations IA existantes ──────────
  const loadMatchings = useCallback(async (offreId) => {
    if (!offreId || offreId === "tous") { setMatchings([]); return; }
    setLoadingMatch(true);
    try {
      const res = await api.get(`/matching-ia/offre/${offreId}`);
      setMatchings(Array.isArray(res.data) ? res.data : []);
    } catch {
      setMatchings([]);
    } finally {
      setLoadingMatch(false);
    }
  }, []);

  // ── Lancer l'analyse IA (POST) puis recharger ─────────
  const lancerAnalyse = useCallback(async () => {
    if (!selectedOffreId || selectedOffreId === "tous") return;
    setAnalyzing(true);
    setAnalyzeMsg("");
    try {
      const res = await api.post(`/matching-ia/offre/${selectedOffreId}/analyser`);
      const nb = res.data?.nbMatchings ?? res.data?.matchings?.length ?? "?";
      setAnalyzeMsg(`✅ ${nb} candidat(s) analysé(s)`);
      // Recharger la liste après l'analyse
      await loadMatchings(selectedOffreId);
    } catch (err) {
      setAnalyzeMsg(`❌ Erreur : ${err?.response?.data?.error || err.message}`);
    } finally {
      setAnalyzing(false);
    }
  }, [selectedOffreId, loadMatchings]);

  useEffect(() => {
    if (mode === "matching") loadMatchings(selectedOffreId);
    else setAnalyzeMsg("");
  }, [selectedOffreId, mode, loadMatchings]);

  // ── Données calculées ──────────────────────────────────
  const getCandName = (c) => {
    // Chercher dans les champs plats (mode score)
    const fromFlat = [c.candidatPrenom || c.prenom, c.candidatNom || c.nom]
      .filter(Boolean).join(" ");
    if (fromFlat.trim()) return fromFlat.trim();

    // Chercher dans la relation imbriquée (mode matching IA)
    const cand = c.candidat;
    if (cand) {
      const fromCand = [cand.prenom, cand.nom].filter(Boolean).join(" ");
      if (fromCand.trim()) return fromCand.trim();
      if (cand.user?.email) return cand.user.email;
    }

    // Fallback : candNames passé en props
    const d = candNames?.[c.candidatId || cand?.id];
    if (d) return [d.prenom, d.nom].filter(Boolean).join(" ") || d.email || `#${c.candidatId}`;
    return `Candidat #${c.candidatId || cand?.id || "?"}`;
  };

  // Candidatures filtrées par offre + seuil score
  const candsFiltrees = allCandidatures
    .filter(c => selectedOffreId === "tous" || String(c.offreId) === String(selectedOffreId))
    .filter(c => c.score != null && c.score >= seuil)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, topN);

  // Stats rapides
  const candsAvecScore = allCandidatures.filter(c => c.score != null);
  const scoreMoyen = candsAvecScore.length > 0
    ? Math.round(candsAvecScore.reduce((s, c) => s + c.score, 0) / candsAvecScore.length)
    : null;
  const topScore = candsAvecScore.length > 0
    ? Math.round(Math.max(...candsAvecScore.map(c => c.score)))
    : null;
  const nbExcellents = candsAvecScore.filter(c => c.score >= 70).length;

  return (
    <div>
      {/* ── En-tête ── */}
      <header style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: "linear-gradient(135deg, #fbbf24, #f59e0b)",
            display: "flex", alignItems: "center", justifyContent: "center"
          }}>
            <Trophy size={20} color="#fff" />
          </div>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.5px", margin: 0 }}>
              Meilleurs candidats 🏆
            </h1>
            <p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>
              Classement par score IA · {candsAvecScore.length} analysé(s)
            </p>
          </div>
        </div>
      </header>

      {/* ── Stats rapides ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 24 }}>
        {[
          { icon: <Star size={16} color="#f59e0b" />, label: "Meilleur score", value: topScore != null ? `${topScore}%` : "—", color: "#fef3c7", border: "#fde68a" },
          { icon: <TrendingUp size={16} color="#14b8a6" />, label: "Score moyen", value: scoreMoyen != null ? `${scoreMoyen}%` : "—", color: "#f0fdfa", border: "#99f6e4" },
          { icon: <Users size={16} color="#7c3aed" />, label: "Profils excellents", value: `${nbExcellents}`, color: "#faf5ff", border: "#ddd6fe" },
        ].map((s, i) => (
          <div key={i} style={{
            background: s.color, border: `1px solid ${s.border}`,
            borderRadius: 12, padding: "14px 16px",
            display: "flex", alignItems: "center", gap: 12
          }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              {s.icon}
            </div>
            <div>
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{s.label}</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#0f172a", lineHeight: 1.2 }}>{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filtres + Onglets ── */}
      <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #e2e8f0", padding: "18px 20px", marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          {/* Onglets mode */}
          <div style={{ display: "flex", background: "#f8fafc", borderRadius: 10, padding: 4, gap: 2 }}>
            {[
              { key: "score", icon: <Trophy size={13} />, label: "Par score" },
              { key: "matching", icon: <Zap size={13} />, label: "IA Matching" },
            ].map(tab => (
              <button key={tab.key} onClick={() => setMode(tab.key)} style={{
                border: "none", cursor: "pointer", padding: "7px 14px", borderRadius: 8,
                fontWeight: 700, fontSize: 12, display: "flex", alignItems: "center", gap: 5,
                background: mode === tab.key ? "#0f172a" : "transparent",
                color: mode === tab.key ? "#fff" : "#64748b",
                transition: "all 0.15s"
              }}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* Filtre offre */}
          <select
            value={selectedOffreId}
            onChange={e => { setSelectedOffreId(e.target.value); setAnalyzeMsg(""); }}
            style={{
              border: "1px solid #e2e8f0", borderRadius: 10, padding: "8px 14px",
              fontSize: 13, fontWeight: 600, color: "#334155", background: "#fff",
              cursor: "pointer", outline: "none"
            }}
          >
            <option value="tous">Toutes les offres</option>
            {offres.map(o => <option key={o.id} value={String(o.id)}>{o.titre}</option>)}
          </select>

          {/* ✅ NOUVEAU : bouton Analyser avec IA (mode matching uniquement) */}
          {mode === "matching" && selectedOffreId !== "tous" && (
            <button
              onClick={lancerAnalyse}
              disabled={analyzing}
              style={{
                border: "none",
                background: analyzing ? "#f1f5f9" : "linear-gradient(135deg, #7c3aed, #6d28d9)",
                color: analyzing ? "#94a3b8" : "#fff",
                cursor: analyzing ? "not-allowed" : "pointer",
                padding: "8px 16px", borderRadius: 10,
                display: "flex", alignItems: "center", gap: 6,
                fontSize: 13, fontWeight: 700,
                transition: "all 0.15s"
              }}
            >
              {analyzing
                ? <><Loader size={13} style={{ animation: "spin 0.8s linear infinite" }} /> Analyse en cours...</>
                : <><RefreshCw size={13} /> Analyser avec IA</>
              }
            </button>
          )}

          {/* Seuil score (mode score uniquement) */}
          {mode === "score" && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Score min :</span>
              <input
                type="range" min={0} max={90} step={10} value={seuil}
                onChange={e => setSeuil(Number(e.target.value))}
                style={{ width: 100, accentColor: "#0f172a" }}
              />
              <span style={{
                background: getScoreBg(seuil || 1), color: getScoreColor(seuil || 1),
                padding: "2px 8px", borderRadius: 6, fontSize: 12, fontWeight: 800,
                border: `1px solid ${getScoreColor(seuil || 1)}33`
              }}>
                {seuil}%+
              </span>
            </div>
          )}

          {/* Nombre à afficher */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: mode !== "score" ? "auto" : 0 }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Top</span>
            {[5, 10, 20].map(n => (
              <button key={n} onClick={() => setTopN(n)} style={{
                border: "none", cursor: "pointer", width: 30, height: 30, borderRadius: 8,
                fontWeight: 800, fontSize: 12,
                background: topN === n ? "#0f172a" : "#f8fafc",
                color: topN === n ? "#fff" : "#64748b",
              }}>{n}</button>
            ))}
          </div>
        </div>

        {/* Message résultat analyse */}
        {analyzeMsg && (
          <div style={{
            marginTop: 12, padding: "8px 14px", borderRadius: 8, fontSize: 13, fontWeight: 600,
            background: analyzeMsg.startsWith("✅") ? "#f0fdf4" : "#fef2f2",
            color: analyzeMsg.startsWith("✅") ? "#15803d" : "#dc2626",
            border: `1px solid ${analyzeMsg.startsWith("✅") ? "#bbf7d0" : "#fecaca"}`,
          }}>
            {analyzeMsg}
          </div>
        )}
      </div>

      {/* ── CSS keyframe pour le spinner ── */}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* ── Liste candidats (mode score) ── */}
      {mode === "score" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {candsFiltrees.length === 0 ? (
            <div style={{
              background: "#fff", borderRadius: 16, border: "1px solid #e2e8f0",
              padding: "60px 40px", textAlign: "center"
            }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📊</div>
              <div style={{ color: "#64748b", fontSize: 15, fontWeight: 600 }}>
                Aucun candidat avec un score IA disponible
              </div>
              <div style={{ color: "#94a3b8", fontSize: 13, marginTop: 6 }}>
                Les scores sont calculés automatiquement lors de chaque candidature
              </div>
            </div>
          ) : candsFiltrees.map((c, i) => (
            <CandidatMatchCard
              key={c.id}
              match={c}
              rank={i + 1}
              getCandName={getCandName}
              onVoir={onOpenDetail ? () => onOpenDetail(c) : null}
            />
          ))}
        </div>
      )}

      {/* ── Mode Matching IA ── */}
      {mode === "matching" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {selectedOffreId === "tous" ? (
            <div style={{
              background: "#fff", borderRadius: 16, border: "2px dashed #e2e8f0",
              padding: "60px 40px", textAlign: "center"
            }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🎯</div>
              <div style={{ color: "#64748b", fontSize: 15, fontWeight: 600 }}>
                Sélectionne une offre pour voir les candidats recommandés par l'IA
              </div>
            </div>
          ) : analyzing ? (
            <div style={{ padding: 60, textAlign: "center", color: "#64748b" }}>
              <div style={{ fontSize: 30, marginBottom: 12 }}>⚡</div>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Analyse IA en cours...</div>
              <div style={{ fontSize: 13 }}>L'IA analyse les profils candidats vs les compétences de l'offre.</div>
              <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 4 }}>Cela peut prendre quelques secondes.</div>
            </div>
          ) : loadingMatch ? (
            <div style={{ padding: 60, textAlign: "center", color: "#64748b" }}>
              <div style={{ fontSize: 30, marginBottom: 12 }}>⚡</div>
              Chargement des recommandations IA...
            </div>
          ) : matchings.length === 0 ? (
            <div style={{
              background: "#fff", borderRadius: 16, border: "2px dashed #e2e8f0",
              padding: "60px 40px", textAlign: "center"
            }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🤖</div>
              <div style={{ color: "#64748b", fontSize: 15, fontWeight: 600 }}>
                Aucune recommandation IA disponible pour cette offre
              </div>
              <div style={{ color: "#94a3b8", fontSize: 13, marginTop: 6 }}>
                Cliquez sur <strong>Analyser avec IA</strong> pour lancer l'analyse des candidats.
              </div>
            </div>
          ) : matchings.slice(0, topN).map((m, i) => (
            <CandidatMatchCard
              key={m.id}
              match={m}
              rank={i + 1}
              getCandName={getCandName}
              onVoir={null}
            />
          ))}
        </div>
      )}
    </div>
  );
}