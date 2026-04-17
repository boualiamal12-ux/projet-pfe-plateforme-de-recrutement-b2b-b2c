// ============================================================
// AdminVisaEntreprisePage.jsx — Gestion des demandes de Visa Entreprise
// ✅ AMÉLIORÉ : Preview inline PDF + Image dans le modal
// ============================================================
import React, { useState, useEffect } from "react";
import api from "../../api/axiosConfig";
import { toast } from "react-toastify";
import {
  Plane, Search, Eye, CheckCircle, XCircle, Clock,
  FileText, Download, X, User, Building2, Calendar,
  ChevronDown, Filter, RefreshCw, AlertCircle, ZoomIn,
  ChevronLeft, ChevronRight, Image as ImageIcon, Maximize2
} from "lucide-react";
import { PaginationBar } from "./AdminShared";

const ITEMS_PER = 10;

const STATUTS = [
  { val: "TOUS",       label: "Tous",        color: "#64748b",  bg: "#f1f5f9" },
  { val: "EN_ATTENTE", label: "⏳ En attente", color: "#d97706", bg: "rgba(245,158,11,0.1)" },
  { val: "EN_COURS",   label: "⏱ En cours",   color: "#2563eb", bg: "rgba(37,99,235,0.1)"  },
  { val: "APPROUVEE",  label: "✅ Approuvée",  color: "#059669", bg: "rgba(16,185,129,0.1)" },
  { val: "REJETEE",    label: "❌ Rejetée",    color: "#dc2626", bg: "rgba(239,68,68,0.1)"  },
];

const DOCS_LABELS = {
  passeport:        "Passeport (scan)",
  photoIdentite:    "Photo d'identité",
  contratTravail:   "Contrat de travail",
  releveBancaire:   "Relevé bancaire",
  lettreMotivation: "Lettre de motivation",
};

// ── Helper : détecter le type de fichier depuis l'URL ────────
function getFileType(url) {
  if (!url) return null;
  const u = url.toLowerCase().split("?")[0]; // ignorer les query params
  if (u.match(/\.(jpg|jpeg|png|gif|webp|bmp|svg)$/)) return "image";
  if (u.match(/\.pdf$/)) return "pdf";
  // blob URLs créés localement — on essaie de détecter via le nom
  if (url.startsWith("blob:")) return "blob";
  return "other";
}

// ── Composant : Preview inline d'un document ────────────────
function DocPreview({ url, label, onClose }) {
  const type = getFileType(url);

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "rgba(0,0,0,0.85)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        backdropFilter: "blur(6px)",
        animation: "fadeInPreview 0.2s ease",
      }}
      onClick={onClose}
    >
      <style>{`
        @keyframes fadeInPreview { from { opacity: 0; transform: scale(0.97); } to { opacity: 1; transform: scale(1); } }
      `}</style>

      {/* Header */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0,
        padding: "16px 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "rgba(0,0,0,0.5)",
        backdropFilter: "blur(10px)",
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
            {type === "image" ? "Image" : type === "pdf" ? "PDF" : "Document"}
          </span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <a
            href={url} target="_blank" rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "7px 14px", borderRadius: 10,
              background: "rgba(255,255,255,0.12)", color: "#fff",
              textDecoration: "none", fontWeight: 700, fontSize: 12,
              border: "1.5px solid rgba(255,255,255,0.2)",
              transition: "0.2s",
            }}
          >
            <Download size={13} /> Télécharger
          </a>
          <button
            onClick={onClose}
            style={{
              width: 36, height: 36, borderRadius: 10,
              border: "1.5px solid rgba(255,255,255,0.2)",
              background: "rgba(255,255,255,0.12)",
              color: "#fff", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Contenu preview */}
      <div
        style={{ maxWidth: "90vw", maxHeight: "80vh", marginTop: 70 }}
        onClick={e => e.stopPropagation()}
      >
        {type === "image" ? (
          <img
            src={url} alt={label}
            style={{
              maxWidth: "88vw", maxHeight: "78vh",
              borderRadius: 16,
              boxShadow: "0 40px 80px rgba(0,0,0,0.6)",
              objectFit: "contain",
            }}
          />
        ) : type === "pdf" ? (
          <div style={{
            width: "min(860px, 88vw)", height: "78vh",
            borderRadius: 16, overflow: "hidden",
            boxShadow: "0 40px 80px rgba(0,0,0,0.6)",
            background: "#fff",
          }}>
            <iframe
              src={`${url}#toolbar=1&navpanes=0`}
              style={{ width: "100%", height: "100%", border: "none" }}
              title={label}
            />
          </div>
        ) : (
          /* blob ou type inconnu → iframe générique */
          <div style={{
            width: "min(860px, 88vw)", height: "78vh",
            borderRadius: 16, overflow: "hidden",
            boxShadow: "0 40px 80px rgba(0,0,0,0.6)",
            background: "#fff",
          }}>
            <iframe
              src={url}
              style={{ width: "100%", height: "100%", border: "none" }}
              title={label}
            />
          </div>
        )}
      </div>

      {/* Click anywhere to close hint */}
      <div style={{ position: "absolute", bottom: 20, color: "rgba(255,255,255,0.4)", fontSize: 12 }}>
        Cliquez n'importe où pour fermer
      </div>
    </div>
  );
}

function StatutBadge({ statut }) {
  const s = STATUTS.find(x => x.val === statut) || STATUTS[1];
  return (
    <span style={{ background: s.bg, color: s.color, fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 8, whiteSpace: "nowrap" }}>
      {s.label}
    </span>
  );
}

// ── Composant : Slot document avec preview ───────────────────
function DocSlot({ label, url, onPreview, isAutre }) {
  const type = getFileType(url);
  const hasFile = !!url;

  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "10px 14px", borderRadius: 12,
      background: hasFile
        ? (isAutre ? "rgba(37,99,235,0.04)" : "rgba(16,185,129,0.06)")
        : "#fafafa",
      border: `1.5px solid ${hasFile
        ? (isAutre ? "rgba(37,99,235,0.15)" : "rgba(16,185,129,0.2)")
        : "#e2e8f0"}`,
      transition: "0.2s",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {/* Thumbnail miniature pour les images */}
        {hasFile && type === "image" ? (
          <div style={{
            width: 40, height: 40, borderRadius: 8, overflow: "hidden",
            border: "2px solid rgba(16,185,129,0.2)", flexShrink: 0,
            cursor: "pointer",
          }} onClick={() => onPreview(url, label)}>
            <img src={url} alt={label} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        ) : (
          <div style={{
            width: 40, height: 40, borderRadius: 8, flexShrink: 0,
            background: hasFile
              ? (isAutre ? "rgba(37,99,235,0.1)" : "rgba(16,185,129,0.1)")
              : "#f1f5f9",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <FileText size={16} color={hasFile ? (isAutre ? "#2563eb" : "#059669") : "#94a3b8"} />
          </div>
        )}
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: hasFile ? "#0f172a" : "#94a3b8" }}>
            {label}
          </div>
          {hasFile && type && (
            <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 1, textTransform: "uppercase", letterSpacing: 0.5 }}>
              {type === "image" ? "🖼 Image" : type === "pdf" ? "📄 PDF" : "📎 Fichier"}
            </div>
          )}
        </div>
      </div>

      {hasFile ? (
        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          {/* Bouton Preview */}
          <button
            onClick={() => onPreview(url, label)}
            style={{
              display: "flex", alignItems: "center", gap: 5,
              padding: "6px 12px", borderRadius: 8,
              border: "1.5px solid rgba(38,193,201,0.3)",
              background: "rgba(38,193,201,0.08)",
              color: "#0891b2", fontWeight: 700, fontSize: 11,
              cursor: "pointer", fontFamily: "inherit", transition: "0.2s",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(38,193,201,0.16)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(38,193,201,0.08)"; }}
          >
            <ZoomIn size={12} /> Voir
          </button>
          {/* Bouton Télécharger */}
          <a
            href={url} target="_blank" rel="noopener noreferrer"
            style={{
              display: "flex", alignItems: "center", gap: 5,
              padding: "6px 12px", borderRadius: 8,
              background: isAutre ? "rgba(37,99,235,0.1)" : "rgba(16,185,129,0.1)",
              color: isAutre ? "#2563eb" : "#059669",
              fontWeight: 700, fontSize: 11,
              textDecoration: "none",
            }}
          >
            <Download size={12} /> Télécharger
          </a>
        </div>
      ) : (
        <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, background: "#f1f5f9", padding: "4px 10px", borderRadius: 7 }}>
          Non fourni
        </span>
      )}
    </div>
  );
}

// ── Modal détail demande ─────────────────────────────────────
function DemandeModal({ demande, onClose, onStatutChange }) {
  const [statut,   setStatut]   = useState(demande.statut || "EN_ATTENTE");
  const [note,     setNote]     = useState(demande.noteAdmin || "");
  const [saving,   setSaving]   = useState(false);
  const [preview,  setPreview]  = useState(null); // { url, label }

  const docs = demande.documents || {};
  const autresDocs = demande.autresDocuments || [];

  // Toutes les docs disponibles pour navigation
  const allDocs = [
    ...Object.entries(DOCS_LABELS)
      .filter(([key]) => docs[key])
      .map(([key, label]) => ({ url: docs[key], label })),
    ...autresDocs.filter(d => d.url).map(d => ({ url: d.url, label: d.nom || "Autre document" })),
  ];

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/visa-entreprise/${demande.id}/statut`, { statut, noteAdmin: note });
      toast.success("Statut mis à jour ✓");
      onStatutChange(demande.id, statut, note);
      onClose();
    } catch {
      toast.error("Erreur lors de la mise à jour");
    } finally {
      setSaving(false);
    }
  };

  const openPreview = (url, label) => setPreview({ url, label });
  const closePreview = () => setPreview(null);

  // Navigation prev/next dans le preview
  const currentPreviewIdx = preview
    ? allDocs.findIndex(d => d.url === preview.url)
    : -1;
  const goPrev = () => {
    if (currentPreviewIdx > 0) setPreview(allDocs[currentPreviewIdx - 1]);
  };
  const goNext = () => {
    if (currentPreviewIdx < allDocs.length - 1) setPreview(allDocs[currentPreviewIdx + 1]);
  };

  const nbFournis = Object.values(docs).filter(Boolean).length + autresDocs.filter(d => d.url).length;
  const nbTotal   = Object.keys(DOCS_LABELS).length;

  return (
    <>
      {/* Preview fullscreen */}
      {preview && (
        <DocPreview url={preview.url} label={preview.label} onClose={closePreview}>
          {/* Boutons nav */}
          {allDocs.length > 1 && (
            <>
              <button
                onClick={e => { e.stopPropagation(); goPrev(); }}
                disabled={currentPreviewIdx <= 0}
                style={{
                  position: "fixed", left: 20, top: "50%", transform: "translateY(-50%)",
                  width: 44, height: 44, borderRadius: "50%",
                  border: "1.5px solid rgba(255,255,255,0.2)",
                  background: "rgba(255,255,255,0.12)",
                  color: currentPreviewIdx <= 0 ? "rgba(255,255,255,0.2)" : "#fff",
                  cursor: currentPreviewIdx <= 0 ? "not-allowed" : "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  zIndex: 10000,
                }}
              >
                <ChevronLeft size={20} />
              </button>
              <button
                onClick={e => { e.stopPropagation(); goNext(); }}
                disabled={currentPreviewIdx >= allDocs.length - 1}
                style={{
                  position: "fixed", right: 20, top: "50%", transform: "translateY(-50%)",
                  width: 44, height: 44, borderRadius: "50%",
                  border: "1.5px solid rgba(255,255,255,0.2)",
                  background: "rgba(255,255,255,0.12)",
                  color: currentPreviewIdx >= allDocs.length - 1 ? "rgba(255,255,255,0.2)" : "#fff",
                  cursor: currentPreviewIdx >= allDocs.length - 1 ? "not-allowed" : "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  zIndex: 10000,
                }}
              >
                <ChevronRight size={20} />
              </button>
              {/* Indicateur position */}
              <div style={{
                position: "fixed", bottom: 50, left: "50%", transform: "translateX(-50%)",
                display: "flex", gap: 6, zIndex: 10000,
              }}>
                {allDocs.map((_, i) => (
                  <div key={i} onClick={e => { e.stopPropagation(); setPreview(allDocs[i]); }}
                    style={{
                      width: i === currentPreviewIdx ? 20 : 8,
                      height: 8, borderRadius: 99,
                      background: i === currentPreviewIdx ? "#26c1c9" : "rgba(255,255,255,0.3)",
                      cursor: "pointer", transition: "0.3s",
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </DocPreview>
      )}

      <div className="dc-overlay" onClick={onClose}>
        <div onClick={e => e.stopPropagation()}
          style={{ background: "#fff", width: 720, borderRadius: 24, maxHeight: "92vh", overflowY: "auto", boxShadow: "0 30px 80px rgba(0,0,0,0.18)" }}>

          {/* Header */}
          <div style={{ padding: "24px 28px 20px", borderBottom: "2px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: "#fff", zIndex: 2, borderRadius: "24px 24px 0 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: "linear-gradient(135deg,#26c1c9,#0891b2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Plane size={20} color="#fff" />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, color: "#0f172a" }}>Demande Visa Entreprise</div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>Soumise le {demande.dateCreation || "—"}</div>
              </div>
            </div>
            <button onClick={onClose} className="ad-modal-close"><X size={16} /></button>
          </div>

          <div style={{ padding: "24px 28px" }}>

            {/* Infos candidat */}
            <div style={{ background: "#f8fafc", borderRadius: 14, padding: "16px 18px", marginBottom: 20, border: "1.5px solid #e2e8f0" }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>Candidat</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {[
                  { icon: <User size={14} color="#26c1c9" />, label: "Nom complet", val: demande.candidatNom },
                  { icon: <Building2 size={14} color="#26c1c9" />, label: "Entreprise cible", val: demande.entrepriseNom },
                  { icon: <Plane size={14} color="#26c1c9" />, label: "Pays de destination", val: demande.pays },
                  { icon: <Calendar size={14} color="#26c1c9" />, label: "Date de soumission", val: demande.dateCreation },
                ].map(r => (
                  <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {r.icon}
                    <div>
                      <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>{r.label}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{r.val || "—"}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Documents soumis */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1 }}>
                  Documents soumis
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>
                    {nbFournis}/{nbTotal} fournis
                  </div>
                  {/* Barre de complétion mini */}
                  <div style={{ width: 60, height: 5, background: "#f1f5f9", borderRadius: 99, overflow: "hidden" }}>
                    <div style={{
                      height: "100%",
                      width: `${Math.round((nbFournis / nbTotal) * 100)}%`,
                      background: nbFournis === nbTotal ? "#059669" : nbFournis >= 3 ? "#d97706" : "#ef4444",
                      borderRadius: 99, transition: "0.4s",
                    }} />
                  </div>
                </div>
              </div>

              {/* Thumbnail gallery si images disponibles */}
              {(() => {
                const imagesDocs = allDocs.filter(d => getFileType(d.url) === "image");
                if (imagesDocs.length === 0) return null;
                return (
                  <div style={{
                    display: "flex", gap: 8, marginBottom: 12,
                    background: "#f8fafc", borderRadius: 12, padding: 10,
                    border: "1.5px solid #e2e8f0",
                  }}>
                    {imagesDocs.map((d, i) => (
                      <div key={i}
                        onClick={() => openPreview(d.url, d.label)}
                        style={{
                          width: 72, height: 72, borderRadius: 10, overflow: "hidden",
                          border: "2px solid #e2e8f0", cursor: "pointer",
                          position: "relative", flexShrink: 0,
                          transition: "0.2s",
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.borderColor = "#26c1c9";
                          e.currentTarget.style.transform = "scale(1.04)";
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.borderColor = "#e2e8f0";
                          e.currentTarget.style.transform = "scale(1)";
                        }}
                      >
                        <img src={d.url} alt={d.label} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        <div style={{
                          position: "absolute", inset: 0,
                          background: "rgba(0,0,0,0)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          transition: "0.2s",
                        }}
                          onMouseEnter={e => e.currentTarget.style.background = "rgba(0,0,0,0.3)"}
                          onMouseLeave={e => e.currentTarget.style.background = "rgba(0,0,0,0)"}
                        >
                          <Maximize2 size={16} color="#fff" style={{ opacity: 0.9 }} />
                        </div>
                      </div>
                    ))}
                    <div style={{ display: "flex", alignItems: "center", fontSize: 11, color: "#94a3b8", marginLeft: 4 }}>
                      Cliquez pour agrandir
                    </div>
                  </div>
                );
              })()}

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {Object.entries(DOCS_LABELS).map(([key, label]) => (
                  <DocSlot
                    key={key}
                    label={label}
                    url={docs[key]}
                    onPreview={openPreview}
                    isAutre={false}
                  />
                ))}
                {autresDocs.map((doc, idx) => (
                  <DocSlot
                    key={idx}
                    label={doc.nom || `Autre document ${idx + 1}`}
                    url={doc.url}
                    onPreview={openPreview}
                    isAutre={true}
                  />
                ))}
              </div>
            </div>

            {/* Message candidat */}
            {demande.message && (
              <div style={{ background: "rgba(37,99,235,0.04)", border: "1.5px solid rgba(37,99,235,0.12)", borderRadius: 12, padding: "14px 16px", marginBottom: 20 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: "#2563eb", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>📝 Message du candidat</div>
                <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.6 }}>{demande.message}</div>
              </div>
            )}

            {/* Changer statut */}
            <div style={{ background: "rgba(38,193,201,0.04)", border: "1.5px solid rgba(38,193,201,0.15)", borderRadius: 14, padding: "18px 18px", marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#26c1c9", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>
                Décision admin
              </div>
              <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
                {STATUTS.filter(s => s.val !== "TOUS").map(s => (
                  <button key={s.val} onClick={() => setStatut(s.val)}
                    style={{ padding: "8px 16px", borderRadius: 10, border: `2px solid ${statut === s.val ? s.color : "#e2e8f0"}`, background: statut === s.val ? s.bg : "#fff", color: statut === s.val ? s.color : "#64748b", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", transition: "0.2s" }}>
                    {s.label}
                  </button>
                ))}
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 6 }}>
                  Note / commentaire pour le candidat
                  {statut === "REJETEE" && <span style={{ color: "#dc2626", marginLeft: 4 }}>* (obligatoire si rejet)</span>}
                </label>
                <textarea value={note} onChange={e => setNote(e.target.value)}
                  rows={3}
                  placeholder={statut === "REJETEE" ? "Expliquez le motif du rejet au candidat..." : "Ex: Documents incomplets, passeport expiré, dossier complet..."}
                  style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: `2px solid ${statut === "REJETEE" && !note.trim() ? "rgba(220,38,38,0.3)" : "#e2e8f0"}`, fontFamily: "inherit", fontSize: 13, outline: "none", resize: "vertical", boxSizing: "border-box", transition: "0.2s" }}
                  onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
                  onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }}
                />
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={onClose}
                style={{ flex: 1, padding: "13px", borderRadius: 12, border: "2px solid #e2e8f0", background: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", color: "#64748b" }}>
                Annuler
              </button>
              <button
                onClick={() => {
                  if (statut === "REJETEE" && !note.trim()) {
                    toast.warn("⚠️ Veuillez indiquer le motif du rejet pour le candidat");
                    return;
                  }
                  handleSave();
                }}
                disabled={saving}
                style={{ flex: 2, padding: "13px", borderRadius: 12, border: "none", background: saving ? "#94a3b8" : "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", fontWeight: 700, fontSize: 14, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {saving ? "Enregistrement..." : <><CheckCircle size={15} /> Enregistrer la décision</>}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Composant principal ──────────────────────────────────────
export default function AdminVisaEntreprisePage() {
  const [demandes,  setDemandes]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState("");
  const [filtreStatut, setFiltreStatut] = useState("TOUS");
  const [page,      setPage]      = useState(1);
  const [selected,  setSelected]  = useState(null); // demande en modal

  const fetchDemandes = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/visa-entreprise/admin/all");
      setDemandes(Array.isArray(data) ? data : []);
    } catch {
      // Données démo si API indisponible
      setDemandes([
        {
          id: 1, candidatNom: "Amine Chaouachi", entrepriseNom: "TechCorp Paris",
          pays: "France", statut: "EN_ATTENTE", dateCreation: "08/04/2026",
          documents: { passeport: "/demo/passeport.pdf", photoIdentite: "/demo/photo.jpg", contratTravail: null, releveBancaire: null, lettreMotivation: "/demo/lettre.pdf" },
          autresDocuments: [],
        },
        {
          id: 2, candidatNom: "Sarra Maatoug", entrepriseNom: "BioMed Berlin",
          pays: "Allemagne", statut: "EN_COURS", dateCreation: "05/04/2026",
          documents: { passeport: "/demo/p2.pdf", photoIdentite: "/demo/ph2.jpg", contratTravail: "/demo/ct2.pdf", releveBancaire: "/demo/rb2.pdf", lettreMotivation: "/demo/lm2.pdf" },
          autresDocuments: [{ nom: "Diplôme universitaire", url: "/demo/diplome.pdf" }],
        },
        {
          id: 3, candidatNom: "Youssef Dridi", entrepriseNom: "Global Solutions Dubai",
          pays: "Émirats Arabes Unis", statut: "APPROUVEE", dateCreation: "01/04/2026",
          documents: { passeport: "/demo/p3.pdf", photoIdentite: "/demo/ph3.jpg", contratTravail: "/demo/ct3.pdf", releveBancaire: "/demo/rb3.pdf", lettreMotivation: "/demo/lm3.pdf" },
          autresDocuments: [],
          noteAdmin: "Dossier complet, visa approuvé.",
        },
        {
          id: 4, candidatNom: "Nour Ben Amor", entrepriseNom: "Startup London",
          pays: "Royaume-Uni", statut: "REJETEE", dateCreation: "28/03/2026",
          documents: { passeport: "/demo/p4.pdf", photoIdentite: null, contratTravail: null, releveBancaire: null, lettreMotivation: null },
          autresDocuments: [],
          noteAdmin: "Documents incomplets — photo d'identité manquante.",
        },
      ]);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchDemandes(); }, []);
  useEffect(() => { setPage(1); }, [search, filtreStatut]);

  const handleStatutChange = (id, newStatut, note) => {
    setDemandes(prev => prev.map(d => d.id === id ? { ...d, statut: newStatut, noteAdmin: note } : d));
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
    { icon: <Plane size={20} />,       val: nbTotal,     label: "Total demandes",   color: "#26c1c9" },
    { icon: <Clock size={20} />,       val: nbEnAttente, label: "En attente",        color: "#d97706" },
    { icon: <CheckCircle size={20} />, val: nbApprouves, label: "Approuvées",        color: "#059669" },
    { icon: <XCircle size={20} />,     val: nbRejetes,   label: "Rejetées",          color: "#dc2626" },
  ];

  return (
    <div style={{ padding: "28px 32px", minHeight: "100vh", background: "#f8fafc" }}>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 28 }}>
        {stats.map(s => (
          <div key={s.label} style={{ background: "#fff", borderRadius: 16, border: "2px solid #f1f5f9", padding: "20px 22px", display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: `${s.color}18`, display: "flex", alignItems: "center", justifyContent: "center", color: s.color, flexShrink: 0 }}>{s.icon}</div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a", lineHeight: 1 }}>{s.val}</div>
              <div style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600, marginTop: 3 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", margin: 0 }}>Demandes Visa Entreprise</h2>
          <p style={{ fontSize: 13, color: "#94a3b8", margin: "4px 0 0" }}>{filtered.length} demande{filtered.length !== 1 ? "s" : ""} trouvée{filtered.length !== 1 ? "s" : ""}</p>
        </div>
        <button onClick={fetchDemandes}
          style={{ display: "flex", alignItems: "center", gap: 8, background: "#fff", color: "#26c1c9", border: "2px solid #26c1c9", borderRadius: 12, padding: "10px 18px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
          <RefreshCw size={14} /> Actualiser
        </button>
      </div>

      {/* Alerte en attente */}
      {nbEnAttente > 0 && (
        <div style={{ background: "rgba(245,158,11,0.07)", border: "1.5px solid rgba(245,158,11,0.3)", borderRadius: 14, padding: "14px 20px", marginBottom: 20, display: "flex", alignItems: "center", gap: 12 }}>
          <AlertCircle size={18} color="#d97706" style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: "#b45309" }}>
              {nbEnAttente} demande{nbEnAttente > 1 ? "s" : ""} en attente de traitement
            </div>
            <div style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>Cliquez sur une demande pour consulter les documents et changer le statut.</div>
          </div>
          <button onClick={() => setFiltreStatut("EN_ATTENTE")}
            style={{ marginLeft: "auto", padding: "8px 16px", borderRadius: 10, border: "none", background: "rgba(245,158,11,0.15)", color: "#b45309", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
            Voir les urgentes
          </button>
        </div>
      )}

      {/* Filtres + Recherche */}
      <div style={{ background: "#fff", borderRadius: 16, border: "2px solid #f1f5f9", padding: "16px 20px", marginBottom: 20, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 240 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher par candidat, entreprise ou pays..."
            style={{ width: "100%", padding: "10px 12px 10px 36px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", boxSizing: "border-box" }}
            onFocus={e => e.target.style.borderColor = "#26c1c9"}
            onBlur={e => e.target.style.borderColor = "#e2e8f0"}
          />
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {STATUTS.map(s => (
            <button key={s.val} onClick={() => setFiltreStatut(s.val)}
              style={{ padding: "8px 14px", borderRadius: 10, border: `2px solid ${filtreStatut === s.val ? s.color : "#e2e8f0"}`, background: filtreStatut === s.val ? s.bg : "#fff", color: filtreStatut === s.val ? s.color : "#64748b", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", transition: "0.15s" }}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div style={{ background: "#fff", borderRadius: 20, border: "2px solid #f1f5f9", overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "60px 20px", textAlign: "center", color: "#94a3b8" }}>
            <Plane size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
            <p style={{ fontWeight: 700 }}>Chargement des demandes...</p>
          </div>
        ) : paginated.length === 0 ? (
          <div style={{ padding: "60px 20px", textAlign: "center" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✈️</div>
            <p style={{ fontWeight: 800, color: "#0f172a", fontSize: 15 }}>Aucune demande trouvée</p>
            <p style={{ color: "#94a3b8", fontSize: 13 }}>Modifiez les filtres ou attendez les soumissions des candidats</p>
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #f1f5f9" }}>
                {["Candidat", "Entreprise", "Pays", "Documents", "Date", "Statut", "Action"].map(h => (
                  <th key={h} style={{ padding: "14px 18px", textAlign: "left", fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginated.map((d, i) => {
                const docs = d.documents || {};
                const nbFournis = Object.values(docs).filter(Boolean).length + (d.autresDocuments?.length || 0);
                const nbTotal   = Object.keys(DOCS_LABELS).length;
                const pct       = Math.round((nbFournis / nbTotal) * 100);
                return (
                  <tr key={d.id}
                    style={{ borderBottom: i < paginated.length - 1 ? "1px solid #f8fafc" : "none", transition: "0.15s", cursor: "pointer" }}
                    onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                    onClick={() => setSelected(d)}>

                    {/* Candidat */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#26c1c9,#0891b2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <User size={16} color="#fff" />
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>{d.candidatNom || "—"}</div>
                      </div>
                    </td>

                    {/* Entreprise */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Building2 size={13} color="#94a3b8" />
                        <span style={{ fontSize: 13, color: "#475569", fontWeight: 600 }}>{d.entrepriseNom || "—"}</span>
                      </div>
                    </td>

                    {/* Pays */}
                    <td style={{ padding: "14px 18px" }}>
                      <span style={{ fontSize: 13, color: "#475569", fontWeight: 600 }}>✈️ {d.pays || "—"}</span>
                    </td>

                    {/* Documents (barre de progression) */}
                    <td style={{ padding: "14px 18px", minWidth: 130 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 4 }}>
                        {nbFournis}/{nbTotal} fournis
                      </div>
                      <div style={{ height: 6, background: "#f1f5f9", borderRadius: 99, overflow: "hidden", width: 100 }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? "#059669" : pct >= 60 ? "#d97706" : "#ef4444", borderRadius: 99, transition: "width 0.4s" }} />
                      </div>
                    </td>

                    {/* Date */}
                    <td style={{ padding: "14px 18px" }}>
                      <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600 }}>
                        <Calendar size={11} style={{ verticalAlign: "middle", marginRight: 4 }} />
                        {d.dateCreation || "—"}
                      </span>
                    </td>

                    {/* Statut */}
                    <td style={{ padding: "14px 18px" }}><StatutBadge statut={d.statut} /></td>

                    {/* Action */}
                    <td style={{ padding: "14px 18px" }}>
                      <button
                        onClick={e => { e.stopPropagation(); setSelected(d); }}
                        style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#fff", color: "#26c1c9", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", transition: "0.2s" }}
                        onMouseEnter={e => { e.currentTarget.style.background = "rgba(38,193,201,0.08)"; e.currentTarget.style.borderColor = "#26c1c9"; }}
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

      <PaginationBar total={filtered.length} page={page} setPage={setPage} itemsPerPage={ITEMS_PER} />

      {/* Modal */}
      {selected && (
        <DemandeModal
          demande={selected}
          onClose={() => setSelected(null)}
          onStatutChange={handleStatutChange}
        />
      )}
    </div>
  );
}