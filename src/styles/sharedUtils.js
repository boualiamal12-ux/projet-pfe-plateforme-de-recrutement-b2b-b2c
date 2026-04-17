// ============================================================
// sharedUtils.js — Shared utilities for the entire app
// Consolidates: sharedStyles.js, sharedGestion.js, adminStyles.js
// ============================================================
import React from 'react';

export const API = "http://localhost:8081/api";

// ── Offres ──────────────────────────────────────────────────
export const CONTRATS = ["Tous", "CDI", "CDD", "STAGE", "FREELANCE"];

// ── Cours ───────────────────────────────────────────────────
export const CATEGORIES_COURS = ["Tous", "Développement", "Marketing", "Design", "Data", "Management", "Langues"];

export const CAT_COLORS = {
  "Développement": { bg: "rgba(38,193,201,0.10)", color: "#26c1c9",  icon: "💻" },
  "Marketing":     { bg: "rgba(8,145,178,0.10)",  color: "#0891b2",  icon: "📢" },
  "Design":        { bg: "rgba(6,140,180,0.10)",  color: "#0684a8",  icon: "🎨" },
  "Data":          { bg: "rgba(14,165,233,0.10)", color: "#0ea5e9",  icon: "📊" },
  "Management":    { bg: "rgba(38,193,201,0.12)", color: "#0c99a0",  icon: "🏆" },
  "Langues":       { bg: "rgba(38,193,201,0.10)", color: "#26c1c9",  icon: "🌍" },
};

// ── Logo cache ───────────────────────────────────────────────
export const logoCache = {};

// ── ID resolution ────────────────────────────────────────────
export function resolveOffreId(offre) {
  if (!offre) return null;
  const id = offre.id ?? offre.offreId ?? offre.ID ?? null;
  return id !== null && id !== undefined ? Number(id) : null;
}

// ── PDF utilities ────────────────────────────────────────────
export async function extractTextFromPDF(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const typedArray = new Uint8Array(e.target.result);
        if (window.pdfjsLib) {
          const pdf = await window.pdfjsLib.getDocument({ data: typedArray }).promise;
          let fullText = "";
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            fullText += content.items.map(item => item.str).join(" ") + "\n";
          }
          resolve(fullText.trim());
        } else {
          const text = new TextDecoder("utf-8", { fatal: false }).decode(typedArray);
          resolve(text.replace(/[^\x20-\x7E\n]/g, " ").replace(/\s+/g, " ").trim());
        }
      } catch (err) { reject(err); }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

export function loadPDFjs() {
  if (window.pdfjsLib) return;
  const script = document.createElement("script");
  script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  script.onload = () => {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  };
  document.head.appendChild(script);
}

// ── Score colors (gestion) ──────────────────────────────────
export const getScoreColor = s => s >= 70 ? "#d97820" : s >= 40 ? "#d97706" : "#dc2626";
export const getScoreBg    = s => s >= 70 ? "#f0fdf4" : s >= 40 ? "#fffbeb" : "#f0fdf4";

// ── Expiry badge (gestion) ──────────────────────────────────
export function getExpiryBadge(d) {
  if (!d) return null;
  const diff = Math.ceil((new Date(d) - new Date()) / 86400000);
  if (diff < 0)   return <span className="go-expiry-warning go-expiry-expired">Expirée</span>;
  if (diff <= 7)  return <span className="go-expiry-warning">⚠️ {diff}j restants</span>;
  return <span style={{ fontSize: "12px", color: "#64748b" }}>{new Date(d).toLocaleDateString("fr-FR")}</span>;
}

// ── Status badge (gestion) ──────────────────────────────────
export function getStatutBadge(statut) {
  const map = {
    EN_ATTENTE: { label: "En attente ⏳", cls: "go-status-attente" },
    ACCEPTEE:   { label: "Acceptée ✅",   cls: "go-status-acceptee" },
    REFUSEE:    { label: "Refusée ❌",    cls: "go-status-refusee" },
  };
  const s = map[statut] || map.EN_ATTENTE;
  return <span className={`go-status-badge ${s.cls}`}>{s.label}</span>;
}