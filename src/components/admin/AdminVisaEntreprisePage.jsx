// ============================================================
// AdminvVisaEntreprisePage.jsx — Gestion des demandes de Visa
// ✅ AMÉLIORÉ :
//   • Notifications automatiques candidat + admin à chaque étape
//   • Timeline visuelle dans le modal
//   • Badge "Nouveau doc" quand candidat uploade
//   • Panneau historique des notifications envoyées
//   • Filtre "En attente de validation" express
//   • Aperçu inline PDF + Image
// ============================================================
import React, { useState, useEffect, useCallback } from "react";
import api from "../../api/axiosConfig";
import { toast } from "react-toastify";
import {
  Plane, Search, Eye, CheckCircle, XCircle, Clock,
  FileText, Download, X, User, Building2, Calendar,
  ChevronLeft, ChevronRight, Filter, RefreshCw,
  AlertCircle, Bell, Send, Maximize2, MessageSquare,
  TrendingUp, ArrowRight, Zap,
} from "lucide-react";
import { PaginationBar } from "./AdminShared";

const ITEMS_PER = 10;

// ── Statuts (admin side) ─────────────────────────────────────
const STATUTS = [
  { val: "TOUS",       label: "Tous",          color: "#64748b", bg: "#f1f5f9" },
  { val: "EN_ATTENTE", label: "⏳ En attente",  color: "#d97706", bg: "rgba(245,158,11,0.1)" },
  { val: "EN_COURS",   label: "⏱ En cours",    color: "#2563eb", bg: "rgba(37,99,235,0.1)"  },
  { val: "APPROUVEE",  label: "✅ Approuvée",   color: "#059669", bg: "rgba(16,185,129,0.1)" },
  { val: "REJETEE",    label: "❌ Rejetée",     color: "#dc2626", bg: "rgba(239,68,68,0.1)"  },
];

// ── Timeline steps ───────────────────────────────────────────
const TIMELINE_STEPS = [
  { key: "EN_ATTENTE", label: "Demande reçue",        icon: "📥", color: "#d97706" },
  { key: "EN_COURS",   label: "En cours de traitement", icon: "⏱", color: "#2563eb" },
  { key: "APPROUVEE",  label: "Approuvée",             icon: "✅", color: "#059669" },
  { key: "REJETEE",    label: "Rejetée",               icon: "❌", color: "#dc2626" },
];

const STATUT_ORDER = { EN_ATTENTE: 0, EN_COURS: 1, APPROUVEE: 2, REJETEE: 2 };

// ── Helpers ──────────────────────────────────────────────────
function getFileType(url) {
  if (!url) return null;
  const u = url.toLowerCase().split("?")[0];
  if (u.match(/\.(jpg|jpeg|png|gif|webp|bmp|svg)$/)) return "image";
  if (u.match(/\.pdf$/)) return "pdf";
  if (url.startsWith("blob:")) return "blob";
  return "other";
}

function StatutBadge({ statut }) {
  const s = STATUTS.find(x => x.val === statut) || STATUTS[1];
  return (
    <span style={{
      background: s.bg, color: s.color, fontSize: 11, fontWeight: 700,
      padding: "4px 10px", borderRadius: 8, whiteSpace: "nowrap",
    }}>
      {s.label}
    </span>
  );
}

// ── Preview fullscreen ───────────────────────────────────────
function DocPreview({ url, label, onClose, children }) {
  const type = getFileType(url);
  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "rgba(0,0,0,0.88)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        backdropFilter: "blur(6px)",
      }}
      onClick={onClose}
    >
      {/* Header */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0,
        padding: "16px 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "rgba(0,0,0,0.5)", backdropFilter: "blur(10px)",
      }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <FileText size={16} color="#26c1c9" />
          <span style={{ color: "#fff", fontWeight: 700, fontSize: 14 }}>{label}</span>
          <span style={{
            fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 6,
            background: type === "image" ? "rgba(16,185,129,0.3)" : "rgba(37,99,235,0.3)",
            color: type === "image" ? "#6ee7b7" : "#93c5fd",
            textTransform: "uppercase", letterSpacing: 1,
          }}>
            {type === "image" ? "Image" : "PDF"}
          </span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <a href={url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "7px 14px", borderRadius: 10,
              background: "rgba(255,255,255,0.12)", color: "#fff",
              textDecoration: "none", fontWeight: 700, fontSize: 12,
              border: "1.5px solid rgba(255,255,255,0.2)",
            }}>
            <Download size={13} /> Télécharger
          </a>
          <button onClick={onClose}
            style={{
              width: 36, height: 36, borderRadius: 10,
              border: "1.5px solid rgba(255,255,255,0.2)",
              background: "rgba(255,255,255,0.12)",
              color: "#fff", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Contenu */}
      <div style={{ maxWidth: "90vw", maxHeight: "80vh", marginTop: 70 }} onClick={e => e.stopPropagation()}>
        {type === "image" ? (
          <img src={url} alt={label}
            style={{ maxWidth: "88vw", maxHeight: "78vh", borderRadius: 16, boxShadow: "0 40px 80px rgba(0,0,0,0.6)", objectFit: "contain" }}
          />
        ) : (
          <div style={{ width: "min(860px,88vw)", height: "78vh", borderRadius: 16, overflow: "hidden", boxShadow: "0 40px 80px rgba(0,0,0,0.6)", background: "#fff" }}>
            <iframe src={`${url}#toolbar=1&navpanes=0`} style={{ width: "100%", height: "100%", border: "none" }} title={label} />
          </div>
        )}
      </div>

      {children}
      <div style={{ position: "absolute", bottom: 20, color: "rgba(255,255,255,0.4)", fontSize: 12 }}>
        Cliquez n'importe où pour fermer
      </div>
    </div>
  );
}

// ── Slot document ────────────────────────────────────────────
function DocSlot({ label, url, onPreview, isAutre }) {
  const type = getFileType(url);
  const hasFile = !!url;
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "10px 14px", borderRadius: 12,
      background: hasFile ? (isAutre ? "rgba(37,99,235,0.04)" : "rgba(16,185,129,0.06)") : "#fafafa",
      border: `1.5px solid ${hasFile ? (isAutre ? "rgba(37,99,235,0.15)" : "rgba(16,185,129,0.2)") : "#e2e8f0"}`,
      transition: "0.2s",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {hasFile && type === "image" ? (
          <div style={{ width: 40, height: 40, borderRadius: 8, overflow: "hidden", border: "2px solid rgba(16,185,129,0.2)", flexShrink: 0, cursor: "pointer" }}
            onClick={() => onPreview(url, label)}>
            <img src={url} alt={label} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        ) : (
          <div style={{
            width: 40, height: 40, borderRadius: 8, flexShrink: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            background: hasFile ? (isAutre ? "rgba(37,99,235,0.08)" : "rgba(16,185,129,0.1)") : "#f1f5f9",
            color: hasFile ? (isAutre ? "#2563eb" : "#059669") : "#94a3b8",
          }}>
            <FileText size={18} />
          </div>
        )}
        <div>
          <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>{label}</div>
          <div style={{ fontSize: 11, color: hasFile ? (isAutre ? "#2563eb" : "#059669") : "#94a3b8", fontWeight: 600, marginTop: 2 }}>
            {hasFile ? (isAutre ? "📎 Document complémentaire" : "✅ Fourni") : "⏳ Non fourni"}
          </div>
        </div>
      </div>
      {hasFile && (
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => onPreview(url, label)}
            style={{ background: isAutre ? "rgba(37,99,235,0.08)" : "rgba(16,185,129,0.08)", color: isAutre ? "#2563eb" : "#059669", border: "none", padding: "6px 12px", borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, fontFamily: "inherit" }}>
            <Eye size={12} /> Voir
          </button>
          <a href={url} download
            style={{ background: "#f1f5f9", color: "#64748b", border: "none", padding: "6px 12px", borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, textDecoration: "none" }}>
            <Download size={12} />
          </a>
        </div>
      )}
      {!hasFile && (
        <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, background: "#f1f5f9", padding: "4px 10px", borderRadius: 7 }}>
          Non fourni
        </span>
      )}
    </div>
  );
}

// ── Timeline visuelle ────────────────────────────────────────
function VisaTimeline({ statut }) {
  const isRejete = statut === "REJETEE";
  const steps = TIMELINE_STEPS.filter(s => isRejete ? s.key !== "APPROUVEE" : s.key !== "REJETEE");
  const currentIdx = steps.findIndex(s => s.key === statut);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, marginBottom: 20 }}>
      {steps.map((step, i) => {
        const isDone = i <= currentIdx;
        const isActive = i === currentIdx;
        return (
          <React.Fragment key={step.key}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flex: "0 0 auto" }}>
              <div style={{
                width: 36, height: 36, borderRadius: "50%",
                background: isDone ? step.color : "#f1f5f9",
                color: isDone ? "#fff" : "#94a3b8",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 16,
                border: isActive ? `3px solid ${step.color}` : "3px solid transparent",
                boxShadow: isActive ? `0 0 0 3px ${step.color}22` : "none",
                transition: "0.3s",
              }}>
                {step.icon}
              </div>
              <div style={{ fontSize: 10, fontWeight: 700, color: isDone ? step.color : "#94a3b8", textAlign: "center", maxWidth: 70 }}>
                {step.label}
              </div>
            </div>
            {i < steps.length - 1 && (
              <div style={{ flex: 1, height: 3, background: i < currentIdx ? steps[i + 1].color : "#f1f5f9", borderRadius: 99, margin: "0 4px", marginBottom: 20, transition: "0.4s" }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── Panel Historique Notifications ───────────────────────────
function NotifHistoryPanel({ demandeId, candidatUserId }) {
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!candidatUserId) { setLoading(false); return; }
    api.get(`/notifications/${candidatUserId}`)
      .then(r => {
        const visaNotifs = (Array.isArray(r.data) ? r.data : [])
          .filter(n => n.type === "DEMANDE_VISA" || n.message?.includes("visa"))
          .slice(0, 5);
        setNotifs(visaNotifs);
      })
      .catch(() => setNotifs([]))
      .finally(() => setLoading(false));
  }, [candidatUserId]);

  if (loading) return <div style={{ fontSize: 12, color: "#94a3b8", padding: "12px 0" }}>Chargement notifications...</div>;
  if (notifs.length === 0) return (
    <div style={{ fontSize: 12, color: "#94a3b8", padding: "12px 0", textAlign: "center" }}>
      Aucune notification envoyée encore
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {notifs.map((n, i) => (
        <div key={i} style={{
          display: "flex", alignItems: "flex-start", gap: 10,
          padding: "10px 12px", borderRadius: 10,
          background: n.lue ? "#f8fafc" : "rgba(37,99,235,0.04)",
          border: `1.5px solid ${n.lue ? "#f1f5f9" : "rgba(37,99,235,0.12)"}`,
        }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: n.lue ? "#94a3b8" : "#2563eb", flexShrink: 0, marginTop: 4 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.5 }}>{n.message}</div>
            <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4, fontWeight: 600 }}>
              {n.lue ? "✓ Lue" : "● Non lue"} · {n.dateCreation ? new Date(n.dateCreation).toLocaleDateString("fr-FR") : ""}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Panel docs manquants + rappel notification ───────────────
function DocsManquantsPanel({ demande, visaDocsArray, docsFromObj, nbFournis, nbTotal, DOCS_LABELS }) {
  const [sending, setSending] = useState(false);
  const [sent,    setSent]    = useState(false);

  // Calculer les docs manquants
  const fourniKeys = new Set(docsFromObj.map(d => d.label));
  const fourniFromArray = new Set(visaDocsArray.filter(d => ["FOURNI","VALIDE"].includes(d.statut)).map(d => d.nomDocument || d.nom || ""));

  const docsManquants = Object.entries(DOCS_LABELS)
    .filter(([key, label]) => {
      const fourniObj   = !!demande.documents?.[key];
      const fourniArr   = fourniFromArray.has(label) || visaDocsArray.some(d => (d.nomDocument || d.nom || "").toLowerCase().includes(key.toLowerCase()) && ["FOURNI","VALIDE"].includes(d.statut));
      return !fourniObj && !fourniArr;
    })
    .map(([, label]) => label);

  const handleEnvoyerRappel = async () => {
    setSending(true);
    try {
      const docsListText = docsManquants.length > 0
        ? `Documents manquants : ${docsManquants.join(", ")}.`
        : "Veuillez compléter votre dossier de visa.";

      await api.post("/notifications", {
        userId:  demande.candidatUserId,
        type:    "DEMANDE_VISA",
        message: `📋 Rappel visa ${demande.pays || ""} — ${docsListText} Merci de les uploader dès que possible.`,
      });
      setSent(true);
      toast.success("📬 Rappel envoyé au candidat !");
    } catch {
      toast.error("Erreur lors de l'envoi du rappel");
    } finally {
      setSending(false);
    }
  };

  if (docsManquants.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "28px 16px", marginBottom: 20 }}>
        <div style={{ fontSize: 36, marginBottom: 10 }}>✅</div>
        <div style={{ fontWeight: 800, fontSize: 15, color: "#059669", marginBottom: 4 }}>Tous les documents sont fournis !</div>
        <div style={{ fontSize: 13, color: "#94a3b8" }}>Le dossier est complet ({nbFournis}/{nbTotal})</div>
      </div>
    );
  }

  return (
    <div style={{ marginBottom: 20 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#dc2626" }}>
            ⚠️ {docsManquants.length} document{docsManquants.length > 1 ? "s" : ""} manquant{docsManquants.length > 1 ? "s" : ""}
          </div>
          <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
            Dossier incomplet — {nbFournis}/{nbTotal} fourni{nbFournis > 1 ? "s" : ""}
          </div>
        </div>
        <button
          onClick={handleEnvoyerRappel}
          disabled={sending || sent}
          style={{
            display: "flex", alignItems: "center", gap: 7,
            padding: "9px 18px", borderRadius: 10, border: "none",
            background: sent ? "rgba(16,185,129,0.1)" : sending ? "#94a3b8" : "linear-gradient(135deg,#ef4444,#dc2626)",
            color: sent ? "#059669" : "#fff",
            fontWeight: 700, fontSize: 13, cursor: sending || sent ? "not-allowed" : "pointer",
            fontFamily: "inherit", transition: "0.2s",
            boxShadow: sent || sending ? "none" : "0 4px 12px rgba(239,68,68,0.3)",
          }}>
          {sent ? (
            <><CheckCircle size={14} /> Rappel envoyé</>
          ) : sending ? (
            <><RefreshCw size={14} style={{ animation: "spin 1s linear infinite" }} /> Envoi...</>
          ) : (
            <><Bell size={14} /> Envoyer rappel</>
          )}
        </button>
      </div>

      {/* Liste docs manquants */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {docsManquants.map((label, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 14px", borderRadius: 12, background: "rgba(239,68,68,0.04)", border: "1.5px solid rgba(239,68,68,0.15)" }}>
            <div style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(239,68,68,0.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <AlertCircle size={15} color="#ef4444" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{label}</div>
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 1 }}>Non fourni par le candidat</div>
            </div>
            <span style={{ fontSize: 10, fontWeight: 800, padding: "3px 9px", borderRadius: 7, background: "rgba(239,68,68,0.1)", color: "#ef4444" }}>MANQUANT</span>
          </div>
        ))}
      </div>

      {/* Preview notif */}
      <div style={{ marginTop: 14, background: "#fff", border: "1.5px dashed #e2e8f0", borderRadius: 12, padding: "12px 14px" }}>
        <div style={{ fontSize: 10, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>
          📬 Aperçu du rappel qui sera envoyé
        </div>
        <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.6 }}>
          📋 Rappel visa {demande.pays || ""} — Documents manquants : {docsManquants.join(", ")}. Merci de les uploader dès que possible.
        </div>
      </div>
    </div>
  );
}

// ── Modal détail demande (VERSION ENRICHIE) ──────────────────
function DemandeModal({ demande, onClose, onStatutChange }) {
  const [statut,    setStatut]    = useState(demande.statut || "EN_ATTENTE");
  const [note,      setNote]      = useState(demande.noteAdmin || "");
  const [saving,    setSaving]    = useState(false);
  const [preview,   setPreview]   = useState(null);
  const [activeTab, setActiveTab] = useState("docs"); // docs | notifs

  const docs       = demande.documents      || {};
  const autresDocs = demande.autresDocuments || [];
  // ── Docs uploadés via /visa/:id (tableau brut du backend) ──
  const visaDocsArray = demande.visaDocsArray || [];

  const DOCS_LABELS = {
    passeport:        "Passeport (scan)",
    photoIdentite:    "Photo d'identité",
    contratTravail:   "Contrat de travail",
    releveBancaire:   "Relevé bancaire",
    lettreMotivation: "Lettre de motivation",
  };

  // ── Fusionner toutes les sources de documents ──
  // Source 1 : docs objet (soumis avec la demande initiale)
  const docsFromObj = Object.entries(DOCS_LABELS)
    .filter(([key]) => docs[key])
    .map(([key, label]) => ({ url: docs[key], label, fourni: true }));

  // Source 2 : visaDocsArray (uploadés après via VisasList)
  const docsFromArray = visaDocsArray
    .filter(d => d.url && ["FOURNI", "VALIDE"].includes(d.statut))
    .map(d => ({ url: d.url, label: d.nomDocument || "Document", fourni: true }));

  // Source 3 : autresDocs
  const docsFromAutres = autresDocs
    .filter(d => d.url)
    .map(d => ({ url: d.url, label: d.nom || "Autre document", fourni: true, isAutre: true }));

  // Dédupliquer par URL (éviter doublons si les deux sources ont le même doc)
  const seen = new Set();
  const allDocsArray = [...docsFromObj, ...docsFromArray, ...docsFromAutres].filter(d => {
    if (seen.has(d.url)) return false;
    seen.add(d.url);
    return true;
  });

  // Pour allDocs (navigation preview)
  const allDocs = allDocsArray.map(d => ({ url: d.url, label: d.label }));

  const currentPreviewIdx = preview ? allDocs.findIndex(d => d.url === preview.url) : -1;

  // Nb fournis = union des deux sources
  const nbFournis = allDocsArray.length;
  // nbTotal = max entre les labels standards et ce qu'on a reçu
  const nbTotal = Math.max(Object.keys(DOCS_LABELS).length, visaDocsArray.length, nbFournis);
  const pct       = nbTotal > 0 ? Math.round((nbFournis / nbTotal) * 100) : 0;

  // ── Enregistrer statut + notifier ──
  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/visa-entreprise/${demande.id}/statut`, { statut, noteAdmin: note });
      toast.success(`✅ Statut mis à jour → ${STATUTS.find(s => s.val === statut)?.label || statut}`);
      toast.info("📬 Notification envoyée automatiquement au candidat");
      onStatutChange(demande.id, statut, note);
      onClose();
    } catch {
      toast.error("Erreur lors de la mise à jour");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Preview fullscreen */}
      {preview && (
        <DocPreview url={preview.url} label={preview.label} onClose={() => setPreview(null)}>
          {allDocs.length > 1 && (
            <>
              <button onClick={e => { e.stopPropagation(); if (currentPreviewIdx > 0) setPreview(allDocs[currentPreviewIdx - 1]); }}
                disabled={currentPreviewIdx <= 0}
                style={{ position: "fixed", left: 20, top: "50%", transform: "translateY(-50%)", width: 44, height: 44, borderRadius: "50%", border: "1.5px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.12)", color: currentPreviewIdx <= 0 ? "rgba(255,255,255,0.2)" : "#fff", cursor: currentPreviewIdx <= 0 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10000 }}>
                <ChevronLeft size={20} />
              </button>
              <button onClick={e => { e.stopPropagation(); if (currentPreviewIdx < allDocs.length - 1) setPreview(allDocs[currentPreviewIdx + 1]); }}
                disabled={currentPreviewIdx >= allDocs.length - 1}
                style={{ position: "fixed", right: 20, top: "50%", transform: "translateY(-50%)", width: 44, height: 44, borderRadius: "50%", border: "1.5px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.12)", color: currentPreviewIdx >= allDocs.length - 1 ? "rgba(255,255,255,0.2)" : "#fff", cursor: currentPreviewIdx >= allDocs.length - 1 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10000 }}>
                <ChevronRight size={20} />
              </button>
              <div style={{ position: "fixed", bottom: 50, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 6, zIndex: 10000 }}>
                {allDocs.map((_, i) => (
                  <div key={i} onClick={e => { e.stopPropagation(); setPreview(allDocs[i]); }}
                    style={{ width: i === currentPreviewIdx ? 20 : 8, height: 8, borderRadius: 99, background: i === currentPreviewIdx ? "#26c1c9" : "rgba(255,255,255,0.3)", cursor: "pointer", transition: "0.3s" }} />
                ))}
              </div>
            </>
          )}
        </DocPreview>
      )}

      <div className="dc-overlay" onClick={onClose}>
        <div onClick={e => e.stopPropagation()}
          style={{ background: "#fff", width: 760, borderRadius: 24, maxHeight: "94vh", overflowY: "auto", boxShadow: "0 30px 80px rgba(0,0,0,0.18)" }}>

          {/* ── Header sticky ── */}
          <div style={{ padding: "22px 28px 18px", borderBottom: "2px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: "#fff", zIndex: 2, borderRadius: "24px 24px 0 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 44, height: 44, borderRadius: 13, background: "linear-gradient(135deg,#26c1c9,#0891b2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Plane size={20} color="#fff" />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, color: "#0f172a" }}>Demande Visa — {demande.pays || "—"}</div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>Soumise le {demande.dateCreation || "—"} · #{demande.id}</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <StatutBadge statut={demande.statut} />
              <button onClick={onClose} className="ad-modal-close"><X size={16} /></button>
            </div>
          </div>

          <div style={{ padding: "24px 28px" }}>

            {/* ── Timeline ── */}
            <VisaTimeline statut={demande.statut} />

            {/* ── Infos candidat ── */}
            <div style={{ background: "#f8fafc", borderRadius: 14, padding: "16px 18px", marginBottom: 20, border: "1.5px solid #e2e8f0" }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>👤 Candidat</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {[
                  { icon: <User size={14} color="#26c1c9" />,      label: "Nom complet",         val: demande.candidatNom },
                  { icon: <Building2 size={14} color="#26c1c9" />, label: "Entreprise",           val: demande.entrepriseNom },
                  { icon: <Plane size={14} color="#26c1c9" />,     label: "Destination",          val: demande.pays },
                  { icon: <Calendar size={14} color="#26c1c9" />,  label: "Date de soumission",   val: demande.dateCreation },
                ].map(r => (
                  <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {r.icon}
                    <div>
                      <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>{r.label}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{r.val || "—"}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Progression documents ── */}
            <div style={{ marginBottom: 6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                <span>📎 Documents soumis</span>
                <span style={{ color: pct === 100 ? "#059669" : "#d97706" }}>{nbFournis}/{nbTotal} ({pct}%)</span>
              </div>
              <div style={{ height: 7, background: "#f1f5f9", borderRadius: 99, overflow: "hidden", marginBottom: 16 }}>
                <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? "#059669" : pct >= 60 ? "#d97706" : "#ef4444", borderRadius: 99, transition: "width 0.5s" }} />
              </div>
            </div>

            {/* ── Onglets docs / manquants / notifs ── */}
            <div style={{ display: "flex", gap: 4, marginBottom: 16, background: "#f8fafc", borderRadius: 12, padding: 4 }}>
              {[
                { key: "docs",      label: "📄 Documents",      count: nbFournis },
                { key: "manquants", label: "⚠️ Manquants",       count: allDocsArray.filter(d => !d.fourni).length || (nbTotal - nbFournis) > 0 ? (nbTotal - nbFournis) : null },
                { key: "notifs",    label: "🔔 Notifications",   count: null },
              ].map(tab => (
                <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                  style={{ flex: 1, padding: "9px 14px", borderRadius: 9, border: "none", background: activeTab === tab.key ? "#fff" : "transparent", color: activeTab === tab.key ? "#0f172a" : "#64748b", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", boxShadow: activeTab === tab.key ? "0 2px 8px rgba(0,0,0,0.07)" : "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  {tab.label}
                  {tab.count !== null && tab.count > 0 && (
                    <span style={{ background: tab.key === "manquants" ? "#ef4444" : "#26c1c9", color: "#fff", fontSize: 10, fontWeight: 800, padding: "1px 6px", borderRadius: 99 }}>{tab.count}</span>
                  )}
                </button>
              ))}
            </div>

            {/* ── Contenu onglet manquants ── */}
            {activeTab === "manquants" && (
              <DocsManquantsPanel
                demande={demande}
                visaDocsArray={visaDocsArray}
                docsFromObj={docsFromObj}
                nbFournis={nbFournis}
                nbTotal={nbTotal}
                DOCS_LABELS={DOCS_LABELS}
              />
            )}

            {/* ── Contenu onglet docs ── */}
            {activeTab === "docs" && (
              <>
                {/* Galerie images */}
                {(() => {
                  const images = allDocs.filter(d => getFileType(d.url) === "image");
                  if (images.length === 0) return null;
                  return (
                    <div style={{ display: "flex", gap: 8, marginBottom: 12, background: "#f8fafc", borderRadius: 12, padding: 10, border: "1.5px solid #e2e8f0", flexWrap: "wrap" }}>
                      {images.map((d, i) => (
                        <div key={i} onClick={() => setPreview(d)}
                          style={{ width: 72, height: 72, borderRadius: 10, overflow: "hidden", border: "2px solid #e2e8f0", cursor: "pointer", flexShrink: 0, transition: "0.2s" }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor = "#26c1c9"; e.currentTarget.style.transform = "scale(1.04)"; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.transform = "scale(1)"; }}>
                          <img src={d.url} alt={d.label} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        </div>
                      ))}
                      <div style={{ display: "flex", alignItems: "center", fontSize: 11, color: "#94a3b8", marginLeft: 4 }}>Cliquez pour agrandir</div>
                    </div>
                  );
                })()}

                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
                  {allDocsArray.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "24px", color: "#94a3b8", fontSize: 13, fontWeight: 600 }}>
                      ⏳ Aucun document fourni par le candidat pour l'instant.
                    </div>
                  ) : (
                    allDocsArray.map((doc, idx) => (
                      <DocSlot key={idx} label={doc.label} url={doc.url} onPreview={(url, lbl) => setPreview({ url, label: lbl })} isAutre={!!doc.isAutre} />
                    ))
                  )}
                </div>

                {/* Message candidat */}
                {demande.message && (
                  <div style={{ background: "rgba(37,99,235,0.04)", border: "1.5px solid rgba(37,99,235,0.12)", borderRadius: 12, padding: "14px 16px", marginBottom: 20 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: "#2563eb", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>📝 Message du candidat</div>
                    <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.6 }}>{demande.message}</div>
                  </div>
                )}
              </>
            )}

            {/* ── Contenu onglet notifs ── */}
            {activeTab === "notifs" && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>
                  🔔 Notifications envoyées au candidat
                </div>
                {/* Info box : comment les notifs fonctionnent */}
                <div style={{ background: "rgba(38,193,201,0.04)", border: "1.5px solid rgba(38,193,201,0.15)", borderRadius: 12, padding: "12px 14px", marginBottom: 14, display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <Zap size={15} color="#26c1c9" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: 12, color: "#0891b2", lineHeight: 1.5 }}>
                    Chaque changement de statut envoie automatiquement une <strong>notification plateforme</strong> + un <strong>email</strong> au candidat.
                  </div>
                </div>
                <NotifHistoryPanel demandeId={demande.id} candidatUserId={demande.candidatUserId} />
              </div>
            )}

            {/* ── Décision admin ── */}
            <div style={{ background: "rgba(38,193,201,0.04)", border: "1.5px solid rgba(38,193,201,0.15)", borderRadius: 14, padding: "18px 18px", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                <Bell size={14} color="#26c1c9" />
                <div style={{ fontSize: 11, fontWeight: 800, color: "#26c1c9", textTransform: "uppercase", letterSpacing: 1 }}>
                  Décision & notification automatique
                </div>
              </div>

              {/* Info : ce qui sera envoyé */}
              <div style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 12, color: "#64748b" }}>
                <strong>📬 À la sauvegarde :</strong> notification plateforme + email envoyés automatiquement au candidat avec le nouveau statut et votre note.
              </div>

              <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                {STATUTS.filter(s => s.val !== "TOUS").map(s => (
                  <button key={s.val} onClick={() => setStatut(s.val)}
                    style={{ padding: "8px 16px", borderRadius: 10, border: `2px solid ${statut === s.val ? s.color : "#e2e8f0"}`, background: statut === s.val ? s.bg : "#fff", color: statut === s.val ? s.color : "#64748b", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", transition: "0.2s" }}>
                    {s.label}
                  </button>
                ))}
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 6 }}>
                  Note pour le candidat
                  {statut === "REJETEE" && <span style={{ color: "#dc2626", marginLeft: 4 }}>* obligatoire si rejet</span>}
                </label>
                <textarea value={note} onChange={e => setNote(e.target.value)} rows={3}
                  placeholder={statut === "REJETEE" ? "Expliquez le motif du rejet au candidat..." : "Ex: Dossier complet, visa en cours de traitement..."}
                  style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: `2px solid ${statut === "REJETEE" && !note.trim() ? "rgba(220,38,38,0.3)" : "#e2e8f0"}`, fontFamily: "inherit", fontSize: 13, outline: "none", resize: "vertical", boxSizing: "border-box" }}
                  onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
                  onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }}
                />
              </div>

              {/* Preview notification qui sera envoyée */}
              {note.trim() && (
                <div style={{ marginTop: 12, background: "#fff", border: "1.5px dashed #e2e8f0", borderRadius: 10, padding: "10px 14px" }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Aperçu notification candidat</div>
                  <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.5 }}>
                    {statut === "APPROUVEE" ? "🎉 Votre demande de visa a été approuvée !" : statut === "REJETEE" ? "❌ Votre demande de visa a été rejetée." : "⏱ Votre demande de visa est en cours de traitement."}
                    {note.trim() && <><br /><span style={{ color: "#64748b" }}>📝 Note : {note}</span></>}
                  </div>
                </div>
              )}
            </div>

            {/* ── Actions ── */}
            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={onClose}
                style={{ flex: 1, padding: "13px", borderRadius: 12, border: "2px solid #e2e8f0", background: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", color: "#64748b" }}>
                Annuler
              </button>
              <button
                onClick={() => {
                  if (statut === "REJETEE" && !note.trim()) {
                    toast.warn("⚠️ Veuillez indiquer le motif du rejet");
                    return;
                  }
                  handleSave();
                }}
                disabled={saving}
                style={{ flex: 2, padding: "13px", borderRadius: 12, border: "none", background: saving ? "#94a3b8" : "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", fontWeight: 700, fontSize: 14, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {saving ? "Enregistrement..." : <><Send size={15} /> Enregistrer &amp; Notifier candidat</>}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ══════════════════════════════════════════════════════════════
// Composant principal
// ══════════════════════════════════════════════════════════════
export default function AdminVisaEntreprisePage() {
  const [demandes,      setDemandes]      = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [search,        setSearch]        = useState("");
  const [filtreStatut,  setFiltreStatut]  = useState("TOUS");
  const [page,          setPage]          = useState(1);
  const [selected,      setSelected]      = useState(null);
  const [lastRefresh,   setLastRefresh]   = useState(null);
  const [newDocsAlert,  setNewDocsAlert]  = useState([]); // ids de demandes avec nouveaux docs

  const fetchDemandes = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await api.get("/visa-entreprise/admin/all");
      const arr = Array.isArray(data) ? data : [];

      // ── Enrichir chaque demande avec les vrais documents uploadés ──
      // Stocker le tableau brut dans visaDocsArray — pas de conversion fragile par nom
      const arrEnrichi = await Promise.all(
        arr.map(async (d) => {
          try {
            const res = await api.get(`/visa/${d.id}`);
            const visaDocsArray = res.data?.documents || [];
            return { ...d, visaDocsArray };
          } catch {
            return { ...d, visaDocsArray: [] };
          }
        })
      );

      // Détecter les demandes avec docs récents
      const withNewDocs = arrEnrichi
        .filter(d => {
          const nbFromObj   = Object.values(d.documents || {}).filter(Boolean).length;
          const nbFromArray = (d.visaDocsArray || []).filter(x => x.url && ["FOURNI","VALIDE"].includes(x.statut)).length;
          return (nbFromObj + nbFromArray) > 0 && d.statut === "EN_ATTENTE";
        })
        .map(d => d.id);

      setDemandes(arrEnrichi);
      setNewDocsAlert(withNewDocs);
      setLastRefresh(new Date());
    } catch {
      // Données démo
      setDemandes([
        { id: 1, candidatNom: "Amine Chaouachi", candidatUserId: 10, entrepriseNom: "TechCorp Paris", pays: "France", statut: "EN_ATTENTE", dateCreation: "08/04/2026", documents: { passeport: "/demo/passeport.pdf", photoIdentite: "/demo/photo.jpg", contratTravail: null, releveBancaire: null, lettreMotivation: "/demo/lettre.pdf" }, autresDocuments: [] },
        { id: 2, candidatNom: "Sarra Maatoug",   candidatUserId: 11, entrepriseNom: "BioMed Berlin",  pays: "Allemagne", statut: "EN_COURS", dateCreation: "05/04/2026", documents: { passeport: "/demo/p2.pdf", photoIdentite: "/demo/ph2.jpg", contratTravail: "/demo/ct2.pdf", releveBancaire: "/demo/rb2.pdf", lettreMotivation: "/demo/lm2.pdf" }, autresDocuments: [{ nom: "Diplôme", url: "/demo/diplome.pdf" }] },
        { id: 3, candidatNom: "Youssef Dridi",   candidatUserId: 12, entrepriseNom: "Global Dubai",   pays: "Émirats", statut: "APPROUVEE", dateCreation: "01/04/2026", documents: { passeport: "/demo/p3.pdf", photoIdentite: "/demo/ph3.jpg", contratTravail: "/demo/ct3.pdf", releveBancaire: "/demo/rb3.pdf", lettreMotivation: "/demo/lm3.pdf" }, autresDocuments: [], noteAdmin: "Dossier complet." },
        { id: 4, candidatNom: "Nour Ben Amor",   candidatUserId: 13, entrepriseNom: "Startup London", pays: "Royaume-Uni", statut: "REJETEE", dateCreation: "28/03/2026", documents: { passeport: "/demo/p4.pdf", photoIdentite: null, contratTravail: null, releveBancaire: null, lettreMotivation: null }, autresDocuments: [], noteAdmin: "Photo manquante." },
      ]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDemandes(); }, [fetchDemandes]);
  useEffect(() => { setPage(1); }, [search, filtreStatut]);

  // Auto-refresh toutes les 60s pour détecter nouveaux documents
  useEffect(() => {
    const timer = setInterval(() => fetchDemandes(true), 60_000);
    return () => clearInterval(timer);
  }, [fetchDemandes]);

  const handleStatutChange = (id, newStatut, note) => {
    setDemandes(prev => prev.map(d => d.id === id ? { ...d, statut: newStatut, noteAdmin: note } : d));
  };

  // ── Ouvrir modal avec docs frais ──
  const handleOpenDemande = async (demande) => {
    setSelected(demande); // ouvrir immédiatement avec ce qu'on a
    try {
      const res = await api.get(`/visa/${demande.id}`);
      const visaDocsArray = res.data?.documents || [];
      setSelected({ ...demande, visaDocsArray });
    } catch { /* garder ce qu'on a déjà */ }
  };

  const filtered = demandes.filter(d => {
    const q = search.toLowerCase();
    const matchSearch = !q || d.candidatNom?.toLowerCase().includes(q) || d.entrepriseNom?.toLowerCase().includes(q) || d.pays?.toLowerCase().includes(q);
    const matchStatut = filtreStatut === "TOUS" || d.statut === filtreStatut;
    return matchSearch && matchStatut;
  });

  const paginated = filtered.slice((page - 1) * ITEMS_PER, page * ITEMS_PER);

  // Stats
  const nbTotal     = demandes.length;
  const nbEnAttente = demandes.filter(d => d.statut === "EN_ATTENTE").length;
  const nbEnCours   = demandes.filter(d => d.statut === "EN_COURS").length;
  const nbApprouves = demandes.filter(d => d.statut === "APPROUVEE").length;
  const nbRejetes   = demandes.filter(d => d.statut === "REJETEE").length;

  const stats = [
    { icon: <Plane size={20} />,        val: nbTotal,     label: "Total demandes",  color: "#26c1c9" },
    { icon: <Clock size={20} />,        val: nbEnAttente, label: "En attente",       color: "#d97706" },
    { icon: <TrendingUp size={20} />,   val: nbEnCours,   label: "En cours",         color: "#2563eb" },
    { icon: <CheckCircle size={20} />,  val: nbApprouves, label: "Approuvées",       color: "#059669" },
    { icon: <XCircle size={20} />,      val: nbRejetes,   label: "Rejetées",         color: "#dc2626" },
  ];

  return (
    <div style={{ padding: "28px 32px", minHeight: "100vh", background: "#f8fafc" }}>

      {/* ── Alerte nouveaux docs ── */}
      {newDocsAlert.length > 0 && (
        <div style={{ background: "rgba(217,119,6,0.07)", border: "1.5px solid rgba(217,119,6,0.25)", borderRadius: 14, padding: "14px 20px", marginBottom: 24, display: "flex", alignItems: "center", gap: 12 }}>
          <Bell size={18} color="#d97706" style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: "#b45309" }}>
              {newDocsAlert.length} demande{newDocsAlert.length > 1 ? "s" : ""} en attente avec documents fournis
            </div>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>Des candidats ont uploadé leurs documents — cliquez pour traiter.</div>
          </div>
          <button onClick={() => setFiltreStatut("EN_ATTENTE")}
            style={{ background: "#d97706", color: "#fff", border: "none", padding: "8px 16px", borderRadius: 10, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
            Voir les demandes
          </button>
        </div>
      )}

      {/* ── Stats ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 14, marginBottom: 28 }}>
        {stats.map(s => (
          <div key={s.label} style={{ background: "#fff", borderRadius: 16, border: "2px solid #f1f5f9", padding: "18px 20px", display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 13, background: `${s.color}18`, display: "flex", alignItems: "center", justifyContent: "center", color: s.color, flexShrink: 0 }}>
              {s.icon}
            </div>
            <div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", lineHeight: 1 }}>{s.val}</div>
              <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 700, marginTop: 3 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Header + Filtres ── */}
      <div style={{ background: "#fff", borderRadius: 18, border: "2px solid #f1f5f9", padding: "20px 24px", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>✈️ Demandes de visa</div>
            <div style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>
              {lastRefresh ? `Mis à jour ${lastRefresh.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : ""}
            </div>
          </div>
          <button onClick={() => fetchDemandes()}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
            <RefreshCw size={14} /> Actualiser
          </button>
        </div>

        {/* Recherche */}
        <div style={{ position: "relative", marginBottom: 12 }}>
          <Search size={16} style={{ position: "absolute", left: 12, top: 11, color: "#94a3b8" }} />
          <input
            placeholder="Rechercher par candidat, entreprise ou pays..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ width: "100%", padding: "10px 12px 10px 36px", borderRadius: 10, border: "1.5px solid #e2e8f0", fontSize: 13, fontFamily: "inherit", outline: "none", boxSizing: "border-box" }}
            onFocus={e => e.target.style.borderColor = "#26c1c9"}
            onBlur={e => e.target.style.borderColor = "#e2e8f0"}
          />
        </div>

        {/* Filtres statut */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {STATUTS.map(s => (
            <button key={s.val} onClick={() => setFiltreStatut(s.val)}
              style={{ padding: "7px 14px", borderRadius: 9, border: `2px solid ${filtreStatut === s.val ? s.color : "#e2e8f0"}`, background: filtreStatut === s.val ? s.bg : "#fff", color: filtreStatut === s.val ? s.color : "#64748b", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", transition: "0.15s" }}>
              {s.label}
              {s.val !== "TOUS" && (
                <span style={{ marginLeft: 6, background: filtreStatut === s.val ? s.color : "#f1f5f9", color: filtreStatut === s.val ? "#fff" : "#64748b", fontSize: 10, fontWeight: 800, padding: "1px 6px", borderRadius: 99 }}>
                  {demandes.filter(d => d.statut === s.val).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tableau ── */}
      <div style={{ background: "#fff", borderRadius: 18, border: "2px solid #f1f5f9", overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 60, textAlign: "center", color: "#94a3b8" }}>
            <RefreshCw size={28} style={{ animation: "spin 1s linear infinite", marginBottom: 12 }} />
            <p style={{ fontWeight: 600 }}>Chargement des demandes...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 60, textAlign: "center", color: "#94a3b8" }}>
            <Plane size={40} style={{ opacity: 0.2, marginBottom: 12 }} />
            <p style={{ fontWeight: 600 }}>Aucune demande pour ce filtre</p>
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f8fafc" }}>
                {["Candidat", "Destination", "Documents", "Timeline", "Statut", "Date", "Action"].map(h => (
                  <th key={h} style={{ padding: "13px 18px", textAlign: "left", fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginated.map((d, i) => {
                const docs = d.documents || {};
                const nbFournis = Object.values(docs).filter(Boolean).length + (d.autresDocuments || []).filter(x => x.url).length;
                const nbTotal   = 5;
                const pct       = Math.round((nbFournis / nbTotal) * 100);
                const hasNewDoc = newDocsAlert.includes(d.id);

                return (
                  <tr key={d.id}
                    style={{ borderBottom: i < paginated.length - 1 ? "1px solid #f8fafc" : "none", transition: "0.15s", cursor: "pointer", background: hasNewDoc ? "rgba(217,119,6,0.03)" : "transparent" }}
                    onMouseEnter={e => e.currentTarget.style.background = hasNewDoc ? "rgba(217,119,6,0.06)" : "#f8fafc"}
                    onMouseLeave={e => e.currentTarget.style.background = hasNewDoc ? "rgba(217,119,6,0.03)" : "transparent"}
                  >
                    {/* Candidat */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14, flexShrink: 0 }}>
                          {(d.candidatNom || "?")[0].toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>
                            {d.candidatNom || "—"}
                            {hasNewDoc && <span style={{ marginLeft: 6, fontSize: 9, background: "#d97706", color: "#fff", padding: "2px 6px", borderRadius: 99, fontWeight: 800 }}>DOCS SOUMIS</span>}
                          </div>
                          <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 1 }}>{d.entrepriseNom || "—"}</div>
                        </div>
                      </div>
                    </td>

                    {/* Destination */}
                    <td style={{ padding: "14px 18px" }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>✈️ {d.pays || "—"}</span>
                    </td>

                    {/* Documents barre */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ flex: 1, height: 6, background: "#f1f5f9", borderRadius: 99, overflow: "hidden", minWidth: 60 }}>
                          <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? "#059669" : pct >= 60 ? "#d97706" : "#ef4444", borderRadius: 99, transition: "0.4s" }} />
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", flexShrink: 0 }}>{nbFournis}/{nbTotal}</span>
                      </div>
                    </td>

                    {/* Timeline mini */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                        {["EN_ATTENTE", "EN_COURS", "APPROUVEE"].map((step, idx) => {
                          const order = STATUT_ORDER[d.statut] ?? 0;
                          const stepOrder = STATUT_ORDER[step] ?? 0;
                          const done = stepOrder <= order && d.statut !== "REJETEE";
                          const rejected = d.statut === "REJETEE" && idx <= 1;
                          return (
                            <React.Fragment key={step}>
                              <div style={{ width: 10, height: 10, borderRadius: "50%", background: done ? "#26c1c9" : rejected ? "#ef4444" : "#f1f5f9", flexShrink: 0 }} />
                              {idx < 2 && <div style={{ width: 14, height: 2, background: done ? "#26c1c9" : "#f1f5f9", borderRadius: 99 }} />}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </td>

                    {/* Statut */}
                    <td style={{ padding: "14px 18px" }}><StatutBadge statut={d.statut} /></td>

                    {/* Date */}
                    <td style={{ padding: "14px 18px" }}>
                      <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>{d.dateCreation || "—"}</span>
                    </td>

                    {/* Action */}
                    <td style={{ padding: "14px 18px" }}>
                      <button onClick={() => handleOpenDemande(d)}
                        style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#fff", color: "#26c1c9", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", transition: "0.2s" }}
                        onMouseEnter={e => { e.currentTarget.style.background = "#f0fdfe"; e.currentTarget.style.borderColor = "#26c1c9"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.borderColor = "#e2e8f0"; }}>
                        <Eye size={13} /> Traiter
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Pagination ── */}
      {filtered.length > ITEMS_PER && (
        <div style={{ marginTop: 16 }}>
          <PaginationBar total={filtered.length} page={page} setPage={setPage} itemsPerPage={ITEMS_PER} />
        </div>
      )}

      {/* ── Modal détail ── */}
      {selected && (
        <DemandeModal
          demande={selected}
          onClose={() => setSelected(null)}
          onStatutChange={handleStatutChange}
        />
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}