// ============================================================
// AdminCoursPage.jsx — Gestion des cours / formations (Admin)
// Contenu réel : YouTube/Vimeo embed + PDF externe
// ============================================================
import React, { useState, useEffect, useRef } from "react";
import api from "../../api/axiosConfig";
import { toast } from "react-toastify";
import {
  BookOpen, Plus, Search, Trash2, Edit, Eye, EyeOff,
  X, Play, Clock, Tag, Video, Link2, Upload, Image,
  FileText, ExternalLink, Youtube, Globe,
  Bell, ChevronDown, ChevronUp, Send, User, Zap, CheckCircle,
} from "lucide-react";
import { PaginationBar } from "./AdminShared";
import { CATEGORIES_COURS } from "../../styles/sharedUtils";

// ── Couleurs catégories ──────────────────────────────────────
const CAT_COLORS = {
  "Développement": { bg: "rgba(38,193,201,0.10)", color: "#26c1c9", icon: "💻" },
  "Marketing":     { bg: "rgba(38,193,201,0.08)", color: "#0891b2", icon: "📢" },
  "Design":        { bg: "rgba(6,140,180,0.10)",  color: "#0684a8", icon: "🎨" },
  "Data":          { bg: "rgba(8,145,178,0.10)",  color: "#0891b2", icon: "📊" },
  "Management":    { bg: "rgba(14,165,233,0.10)", color: "#0ea5e9", icon: "🏆" },
  "Langues":       { bg: "rgba(38,193,201,0.12)", color: "#26c1c9", icon: "🌍" },
};

const NIVEAUX   = ["Débutant", "Intermédiaire", "Avancé"];
const ITEMS_PER = 8;

const EMPTY_FORM = {
  titre: "", categorie: "Développement", niveau: "Débutant",
  description: "", instructeurNom: "", dureeMinutes: "",
  urlVideo: "", imageUrl: "", urlRessource: "", urlPdf: "",
  skillsCibles: "", publie: false,
};

// ── Helpers vidéo ────────────────────────────────────────────
function getYtId(url) {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}
function getVimeoId(url) {
  if (!url) return null;
  const m = url.match(/vimeo\.com\/(\d+)/);
  return m ? m[1] : null;
}
function detectVideoType(url) {
  if (!url) return null;
  if (getYtId(url))    return "youtube";
  if (getVimeoId(url)) return "vimeo";
  if (/\.(mp4|webm|ogg)$/i.test(url)) return "direct";
  return "link";
}
function getEmbedUrl(url) {
  const ytId = getYtId(url);
  if (ytId) return `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1`;
  const vimeoId = getVimeoId(url);
  if (vimeoId) return `https://player.vimeo.com/video/${vimeoId}?autoplay=1`;
  return null;
}
function getThumbnail(url) {
  const ytId = getYtId(url);
  if (ytId) return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  return null;
}

// ── Badge catégorie ──────────────────────────────────────────
function CatBadge({ cat }) {
  const c = CAT_COLORS[cat] || { bg: "#f1f5f9", color: "#64748b", icon: "📖" };
  return (
    <span style={{ background: c.bg, color: c.color, fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 8, display: "inline-flex", alignItems: "center", gap: 4 }}>
      {c.icon} {cat}
    </span>
  );
}

// ── Badge niveau ─────────────────────────────────────────────
function NiveauBadge({ niveau }) {
  const map = {
    "Débutant":      { bg: "rgba(16,185,129,0.1)",  color: "#059669" },
    "Intermédiaire": { bg: "rgba(245,158,11,0.1)",  color: "#d97706" },
    "Avancé":        { bg: "rgba(239,68,68,0.1)",   color: "#dc2626" },
  };
  const s = map[niveau] || map["Débutant"];
  return (
    <span style={{ background: s.bg, color: s.color, fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 8 }}>
      {niveau}
    </span>
  );
}

// ── Prévisualisation vidéo inline ────────────────────────────
function VideoPreview({ url }) {
  const [playing, setPlaying] = useState(false);
  if (!url) return null;
  const type      = detectVideoType(url);
  const thumb     = getThumbnail(url);
  const embedUrl  = getEmbedUrl(url);
  const typeLabel = type === "youtube" ? "YouTube" : type === "vimeo" ? "Vimeo" : type === "direct" ? "Vidéo directe" : "Lien externe";
  const typeColor = type === "youtube" ? "#dc2626" : type === "vimeo" ? "#1ab7ea" : "#26c1c9";

  return (
    <div style={{ marginTop: 10, borderRadius: 12, overflow: "hidden", border: "2px solid #e2e8f0", position: "relative", background: "#000", aspectRatio: "16/9" }}>
      {playing && embedUrl ? (
        <>
          <iframe src={embedUrl} title="Aperçu vidéo" allow="autoplay; fullscreen" allowFullScreen
            style={{ width: "100%", height: "100%", border: "none", display: "block" }} />
          <button onClick={() => setPlaying(false)}
            style={{ position: "absolute", top: 6, right: 6, background: "rgba(0,0,0,0.7)", border: "none", borderRadius: 6, color: "#fff", cursor: "pointer", padding: "4px 10px", fontSize: 12, fontWeight: 700, zIndex: 10 }}>
            ✕ Fermer
          </button>
        </>
      ) : (
        <div onClick={() => embedUrl ? setPlaying(true) : window.open(url, "_blank")}
          style={{ width: "100%", height: "100%", cursor: "pointer", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {thumb
            ? <img src={thumb} alt="thumbnail" style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }} />
            : <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg,#060b13,#0c1f3d)" }} />
          }
          <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{ width: 56, height: 56, borderRadius: "50%", background: typeColor, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 20px rgba(0,0,0,0.5)" }}>
              <Play size={24} color="#fff" fill="#fff" />
            </div>
            <span style={{ fontSize: 12, fontWeight: 800, color: "#fff", background: typeColor, padding: "3px 10px", borderRadius: 6 }}>
              ▶ {typeLabel}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Formulaire ajout / édition ───────────────────────────────
function CoursModal({ cours, onClose, onSaved }) {
  const isEdit = !!cours?.id;
  const [form, setForm]                       = useState(cours ?? EMPTY_FORM);
  const [saving, setSaving]                   = useState(false);
  const [imagePreview, setImagePreview]       = useState(cours?.imageUrl || null);
  const [uploading, setUploading]             = useState(false);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState(cours?.urlVideo || "");
  const imageInputRef = useRef(null);

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    setImagePreview(localUrl);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { data } = await api.post("/upload/image", formData, { headers: { "Content-Type": "multipart/form-data" } });
      const uploadedUrl = data?.url || data?.imageUrl || localUrl;
      set("imageUrl", uploadedUrl);
      setImagePreview(uploadedUrl);
    } catch {
      set("imageUrl", localUrl);
      toast.warn("Aperçu local uniquement — serveur d'upload indisponible");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.titre.trim()) { toast.error("Le titre est obligatoire"); return; }
    setSaving(true);
    // ✅ Strip internal-only keys before sending to backend
    const { _demande, ...payload } = form;
    try {
      if (isEdit) {
        await api.put(`/cours/${cours.id}`, payload);
        toast.success("Cours mis à jour ✓");
      } else {
        const adminId = JSON.parse(localStorage.getItem("user") || "{}").id;
        await api.post("/cours", { ...payload, adminId });
        toast.success("Cours ajouté ✓");
      }
      onSaved(form.titre);
    } catch {
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const field = (label, key, type = "text", placeholder = "") => (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 5 }}>{label}</label>
      <input type={type} value={form[key]} onChange={e => set(key, type === "number" ? Number(e.target.value) : e.target.value)}
        placeholder={placeholder}
        style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", boxSizing: "border-box", transition: "0.2s" }}
        onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
        onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }}
      />
    </div>
  );

  return (
    <div className="dc-overlay" onClick={onClose}>
      <div onClick={e => e.stopPropagation()}
        style={{ background: "#fff", width: 660, borderRadius: 24, maxHeight: "92vh", overflowY: "auto", boxShadow: "0 30px 80px rgba(0,0,0,0.18)" }}>

        {/* Header */}
        <div style={{ padding: "24px 28px 20px", borderBottom: "2px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: "#fff", zIndex: 2, borderRadius: "24px 24px 0 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: "linear-gradient(135deg,#26c1c9,#0891b2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <BookOpen size={20} color="#fff" />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, color: "#0f172a" }}>{isEdit ? "Modifier le cours" : "Ajouter un cours"}</div>
              <div style={{ fontSize: 12, color: "#94a3b8" }}>Remplissez les informations du cours</div>
            </div>
          </div>
          <button onClick={onClose} className="ad-modal-close"><X size={16} /></button>
        </div>

        {/* Body */}
        <div style={{ padding: "24px 28px" }}>

          {/* Titre */}
          {field("Titre *", "titre", "text", "Ex: Introduction à React.js")}

          {/* Catégorie + Niveau */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 5 }}>Catégorie</label>
              <select value={form.categorie} onChange={e => set("categorie", e.target.value)}
                style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", background: "#fff" }}>
                {CATEGORIES_COURS.filter(c => c !== "Tous").map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 5 }}>Niveau</label>
              <select value={form.niveau} onChange={e => set("niveau", e.target.value)}
                style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", background: "#fff" }}>
                {NIVEAUX.map(n => <option key={n}>{n}</option>)}
              </select>
            </div>
          </div>

          {/* Description */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 5 }}>Description</label>
            <textarea value={form.description} onChange={e => set("description", e.target.value)}
              rows={3} placeholder="Décrivez le contenu du cours..."
              style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", resize: "vertical", boxSizing: "border-box", transition: "0.2s" }}
              onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
              onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }}
            />
          </div>

          {/* Compétences ciblées */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 5 }}>
              🎯 Compétences ciblées
              <span style={{ fontWeight: 500, color: "#94a3b8", marginLeft: 6 }}>(utilisées pour matcher ce cours aux CVs analysés)</span>
            </label>
            <input
              type="text"
              value={form.skillsCibles || ""}
              onChange={e => set("skillsCibles", e.target.value)}
              placeholder="Ex: React, TypeScript, Redux, Jest..."
              style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: `2px solid ${form.skillsCibles ? "rgba(38,193,201,0.4)" : "#e2e8f0"}`, fontFamily: "inherit", fontSize: 13, outline: "none", boxSizing: "border-box", transition: "0.2s" }}
              onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
              onBlur={e => { e.target.style.borderColor = form.skillsCibles ? "rgba(38,193,201,0.4)" : "#e2e8f0"; e.target.style.boxShadow = "none"; }}
            />
            {form.skillsCibles && (
              <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                {form.skillsCibles.split(",").map(s => s.trim()).filter(Boolean).map((sk, i) => (
                  <span key={i} style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 20, background: "rgba(38,193,201,0.1)", color: "#26c1c9", border: "1px solid rgba(38,193,201,0.25)" }}>
                    {sk}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Instructeur + Durée */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {field("Instructeur", "instructeurNom", "text", "Nom de l'instructeur")}
            {field("Durée (minutes)", "dureeMinutes", "number", "Ex: 45")}
          </div>

          {/* ── Bloc Vidéo ── */}
          <div style={{ background: "rgba(38,193,201,0.04)", border: "1.5px solid rgba(38,193,201,0.15)", borderRadius: 14, padding: "18px 18px", marginBottom: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 12, color: "#26c1c9", marginBottom: 14, display: "flex", alignItems: "center", gap: 6 }}>
              <Video size={13} /> Vidéo du cours
            </div>

            {/* Tips plateformes */}
            <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
              {[
                { icon: "🎬", label: "YouTube", hint: "youtube.com/watch?v=..." },
                { icon: "🎥", label: "Vimeo",   hint: "vimeo.com/123456..." },
                { icon: "🔗", label: "Direct",  hint: "lien .mp4 / .webm" },
              ].map(p => (
                <div key={p.label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 12px", fontSize: 11, color: "#64748b", fontWeight: 600 }}>
                  {p.icon} <strong>{p.label}</strong> — {p.hint}
                </div>
              ))}
            </div>

            <div style={{ marginBottom: 0 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 5 }}>URL de la vidéo</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  type="url"
                  value={form.urlVideo}
                  onChange={e => { set("urlVideo", e.target.value); }}
                  placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/..."
                  style={{ flex: 1, padding: "10px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", boxSizing: "border-box", transition: "0.2s" }}
                  onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
                  onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }}
                />
                <button type="button"
                  onClick={() => setVideoPreviewUrl(form.urlVideo)}
                  disabled={!form.urlVideo}
                  style={{ padding: "10px 16px", borderRadius: 10, border: "none", background: form.urlVideo ? "#26c1c9" : "#e2e8f0", color: form.urlVideo ? "#fff" : "#94a3b8", fontWeight: 700, fontSize: 12, cursor: form.urlVideo ? "pointer" : "not-allowed", whiteSpace: "nowrap", fontFamily: "inherit", transition: "0.2s" }}>
                  <Play size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  Prévisualiser
                </button>
              </div>
            </div>

            {/* Prévisualisation */}
            {videoPreviewUrl && <VideoPreview url={videoPreviewUrl} />}
          </div>

          {/* ── Bloc PDF ── */}
          <div style={{ background: "rgba(239,68,68,0.04)", border: "1.5px solid rgba(239,68,68,0.12)", borderRadius: 14, padding: "18px 18px", marginBottom: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 12, color: "#dc2626", marginBottom: 14, display: "flex", alignItems: "center", gap: 6 }}>
              <FileText size={13} /> Support PDF du cours
            </div>
            <div style={{ marginBottom: 0 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 5 }}>URL du PDF (Google Drive, Dropbox, lien direct…)</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  type="url"
                  value={form.urlPdf || ""}
                  onChange={e => set("urlPdf", e.target.value)}
                  placeholder="https://drive.google.com/file/d/... ou https://exemple.com/cours.pdf"
                  style={{ flex: 1, padding: "10px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", boxSizing: "border-box", transition: "0.2s" }}
                  onFocus={e => { e.target.style.borderColor = "#dc2626"; e.target.style.boxShadow = "0 0 0 3px rgba(239,68,68,0.1)"; }}
                  onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }}
                />
                {form.urlPdf && (
                  <button type="button" onClick={() => window.open(form.urlPdf, "_blank")}
                    style={{ padding: "10px 14px", borderRadius: 10, border: "1.5px solid #fca5a5", background: "#fff", color: "#dc2626", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6 }}>
                    <ExternalLink size={13} /> Tester
                  </button>
                )}
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 6 }}>
                💡 Conseil : Pour Google Drive, cliquez "Partager" → "Tout le monde avec le lien" puis copiez le lien.
              </div>
            </div>
          </div>

          {/* ── Bloc Image de couverture ── */}
          <div style={{ background: "rgba(38,193,201,0.04)", border: "1.5px solid rgba(38,193,201,0.15)", borderRadius: 14, padding: "18px 18px", marginBottom: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 12, color: "#26c1c9", marginBottom: 14, display: "flex", alignItems: "center", gap: 6 }}>
              <Image size={13} /> Image de couverture
            </div>

            <input ref={imageInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleImageUpload} />

            {imagePreview ? (
              <div style={{ position: "relative", marginBottom: 10 }}>
                <img src={imagePreview} alt="Aperçu"
                  style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 10, border: "2px solid #e2e8f0", display: "block" }} />
                <button type="button"
                  onClick={() => { setImagePreview(null); set("imageUrl", ""); }}
                  style={{ position: "absolute", top: 6, right: 6, background: "rgba(0,0,0,0.6)", border: "none", borderRadius: 6, color: "#fff", cursor: "pointer", padding: "3px 8px", fontSize: 11, fontWeight: 700 }}>
                  ✕ Supprimer
                </button>
                {uploading && (
                  <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span style={{ color: "#fff", fontWeight: 700, fontSize: 13 }}>Envoi...</span>
                  </div>
                )}
              </div>
            ) : (
              <div onClick={() => imageInputRef.current?.click()}
                style={{ border: "2px dashed #e2e8f0", borderRadius: 10, padding: "20px", textAlign: "center", cursor: "pointer", transition: "0.2s" }}
                onMouseEnter={e => e.currentTarget.style.borderColor = "#26c1c9"}
                onMouseLeave={e => e.currentTarget.style.borderColor = "#e2e8f0"}>
                <Image size={24} color="#94a3b8" style={{ marginBottom: 6 }} />
                <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>Cliquez pour choisir une image</div>
                <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 3 }}>JPG, PNG, WebP — max 5 Mo</div>
              </div>
            )}

            {!imagePreview && (
              <div style={{ marginTop: 8 }}>
                <input type="url" value={form.imageUrl || ""}
                  onChange={e => { set("imageUrl", e.target.value); if (e.target.value) setImagePreview(e.target.value); }}
                  placeholder="Ou collez une URL d'image..."
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1.5px solid #e2e8f0", fontFamily: "inherit", fontSize: 12, outline: "none", boxSizing: "border-box", color: "#64748b" }}
                />
              </div>
            )}
          </div>

          {/* ── URL Ressource ── */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 5 }}>
              <Link2 size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
              URL Ressource / téléchargement complémentaire
            </label>
            <input type="url" value={form.urlRessource || ""}
              onChange={e => set("urlRessource", e.target.value)}
              placeholder="https://..."
              style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", boxSizing: "border-box", transition: "0.2s" }}
              onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
              onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }}
            />
          </div>

          {/* Publié */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", background: "#f8fafc", borderRadius: 12, border: "1px solid #e2e8f0", marginBottom: 24 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>Publier le cours</div>
              <div style={{ fontSize: 12, color: "#94a3b8" }}>Rendre visible aux candidats</div>
            </div>
            <div onClick={() => set("publie", !form.publie)}
              style={{ width: 46, height: 26, borderRadius: 13, background: form.publie ? "#26c1c9" : "#e2e8f0", cursor: "pointer", position: "relative", transition: "0.3s", flexShrink: 0 }}>
              <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#fff", position: "absolute", top: 3, left: form.publie ? 23 : 3, transition: "0.3s", boxShadow: "0 1px 4px rgba(0,0,0,0.2)" }} />
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={onClose} style={{ flex: 1, padding: "13px", borderRadius: 12, border: "2px solid #e2e8f0", background: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", color: "#64748b" }}>
              Annuler
            </button>
            <button onClick={handleSubmit} disabled={saving}
              style={{ flex: 2, padding: "13px", borderRadius: 12, border: "none", background: saving ? "#94a3b8" : "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", fontWeight: 700, fontSize: 14, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              {saving ? "Enregistrement..." : isEdit ? <><Edit size={15} /> Mettre à jour</> : <><Plus size={15} /> Ajouter le cours</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Panel : Demandes de cours depuis analyses ATS ────────────
function DemandesCoursPanel({ onOpenModal }) {
  const [demandes,  setDemandes]  = React.useState([]);
  const [loading,   setLoading]   = React.useState(true);
  const [open,      setOpen]      = React.useState(true);
  const [notifSent, setNotifSent] = React.useState({});

  const normalise = (n) => {
    let candidatNom   = n.candidatNom   || "";
    let posteVise     = n.posteVise     || "";
    let offreTitre    = n.offreTitre    || "";
    let entrepriseNom = n.entrepriseNom || "";
    let skills        = n.skillsManquants || [];
    if (n.message) {
      if (!candidatNom) {
        const m = n.message.match(/Analyse CV\s*[^\w]*\s*(.+?)\s*(?:pour|—)/i);
        if (m) candidatNom = m[1].trim();
      }
      if (!offreTitre && !posteVise) {
        const p = n.message.match(/poste\s*:\s*([^—]+)/i);
        if (p) posteVise = p[1].trim();
      }
      if (!skills.length) {
        const s = n.message.match(/Comp[^:]+:\s*(.+)\.?$/i);
        if (s) skills = s[1].split(",").map(x => x.trim()).filter(Boolean);
      }
    }
    return { ...n, candidatNom, posteVise, offreTitre, entrepriseNom, skills };
  };

  const fetchDemandes = async () => {
    setLoading(true);
    try {
      let arr = [];
      // Essai 1 : endpoint dédié admin
      try {
        const { data } = await api.get("/notifications/admin?type=COURS_MANQUANT");
        const isCM = (n) => n.type === "COURS_MANQUANT" || n.type === "cours_manquant" ||
          (n.message && (n.message.includes("Compétences manquantes") || n.message.includes("Analyse CV")));
        arr = Array.isArray(data) ? data.filter(isCM) : [];
      } catch { /* endpoint absent */ }

      // Fallback : notifs générales de l'admin — filtre large (type OU contenu message)
      if (arr.length === 0) {
        const adminId = JSON.parse(localStorage.getItem("user") || "{}").id;
        if (adminId) {
          try {
            const { data: all } = await api.get(`/notifications/${adminId}`);
            const isCoursMissing = (n) =>
              n.type === "COURS_MANQUANT" ||
              n.type === "cours_manquant" ||
              (n.message && (
                n.message.includes("Compétences manquantes") ||
                n.message.includes("Analyse CV") ||
                n.message.includes("COURS_MANQUANT") ||
                n.message.includes("compétences manquantes")
              ));
            arr = (Array.isArray(all) ? all : []).filter(isCoursMissing);
          } catch { /* silencieux */ }
        }
      }
      // ── Fallback localStorage (sauvegarde côté candidat) ──
      if (arr.length === 0) {
        try {
          const local = JSON.parse(localStorage.getItem("cours_manquants_pending") || "[]");
          arr = Array.isArray(local) ? local : [];
        } catch { /* silencieux */ }
      } else {
        // Fusionner backend + localStorage (dédoublonner par candidatId+offreId)
        try {
          const local = JSON.parse(localStorage.getItem("cours_manquants_pending") || "[]");
          const backendKeys = new Set(arr.map(d => `${d.candidatId}_${d.offreId}`));
          const extras = local.filter(d => !backendKeys.has(`${d.candidatId}_${d.offreId}`));
          arr = [...arr, ...extras];
        } catch { /* silencieux */ }
      }

      setDemandes(arr.map(normalise));
    } catch {
      // Dernier recours : localStorage
      try {
        const local = JSON.parse(localStorage.getItem("cours_manquants_pending") || "[]");
        setDemandes((Array.isArray(local) ? local : []).map(normalise));
      } catch { setDemandes([]); }
    } finally { setLoading(false); }
  };

  React.useEffect(() => { fetchDemandes(); }, []);
  DemandesCoursPanel._refresh      = fetchDemandes;
  DemandesCoursPanel._setNotifSent = setNotifSent;

  const nonLues = demandes.filter(d => !d.lu).length;

  return (
    <div style={{ background: "#fff", borderRadius: 20, border: `2px solid ${nonLues > 0 ? "rgba(245,158,11,0.35)" : "#f1f5f9"}`, marginBottom: 28, overflow: "hidden" }}>
      <div onClick={() => setOpen(o => !o)}
        style={{ padding: "18px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", background: nonLues > 0 ? "rgba(245,158,11,0.04)" : "#fff" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: nonLues > 0 ? "rgba(245,158,11,0.15)" : "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Bell size={18} color={nonLues > 0 ? "#d97706" : "#94a3b8"} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#0f172a", display: "flex", alignItems: "center", gap: 8 }}>
              Demandes de cours — Analyses CV
              {nonLues > 0 && <span style={{ background: "#ef4444", color: "#fff", fontSize: 11, fontWeight: 800, padding: "2px 8px", borderRadius: 99 }}>{nonLues} nouvelle{nonLues > 1 ? "s" : ""}</span>}
            </div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
              {demandes.length} candidat{demandes.length > 1 ? "s" : ""} avec des compétences manquantes détectées
            </div>
          </div>
        </div>
        {open ? <ChevronUp size={18} color="#94a3b8" /> : <ChevronDown size={18} color="#94a3b8" />}
      </div>

      {open && (
        <div style={{ padding: "0 24px 20px", borderTop: "1.5px solid #f1f5f9" }}>
          {loading ? (
            <div style={{ padding: "24px 0", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, color: "#94a3b8" }}>
              <Zap size={16} style={{ animation: "dc-spin 1s linear infinite" }} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>Chargement des demandes...</span>
            </div>
          ) : demandes.length === 0 ? (
            <div style={{ padding: "24px 0", textAlign: "center", color: "#94a3b8" }}>
              <CheckCircle size={28} style={{ opacity: 0.3, marginBottom: 8 }} />
              <div style={{ fontSize: 13, fontWeight: 600 }}>Aucune demande de cours pour l'instant</div>
              <div style={{ fontSize: 11, marginTop: 4 }}>Les demandes apparaîtront ici quand un candidat analysera son CV</div>
            </div>
          ) : (
          <div style={{ paddingTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
            {demandes.map(dem => {
              const wasSent = notifSent[dem.id];
              const timeAgo = (() => {
                if (!dem.createdAt) return "";
                const diff = Date.now() - new Date(dem.createdAt).getTime();
                const mn = Math.floor(diff / 60000);
                if (mn < 1)  return "À l'instant";
                if (mn < 60) return `Il y a ${mn} min`;
                const h = Math.floor(mn / 60);
                if (h < 24) return `Il y a ${h}h`;
                return `Il y a ${Math.floor(h / 24)}j`;
              })();
              return (
                <div key={dem.id} style={{ borderRadius: 14, border: `1.5px solid ${dem.lu ? "#f1f5f9" : "rgba(245,158,11,0.25)"}`, background: dem.lu ? "#fafafa" : "rgba(245,158,11,0.03)", padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <div style={{ width: 38, height: 38, borderRadius: "50%", background: "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 15, flexShrink: 0 }}>
                    {(dem.candidatNom || "?")[0].toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      {dem.candidatNom || "Candidat"}
                      {!dem.lu  && <span style={{ fontSize: 9, background: "#d97706", color: "#fff", padding: "2px 6px", borderRadius: 99, fontWeight: 800 }}>NOUVEAU</span>}
                      {wasSent  && <span style={{ fontSize: 9, background: "rgba(16,185,129,0.15)", color: "#059669", padding: "2px 6px", borderRadius: 99, fontWeight: 800 }}>NOTIFIÉ</span>}
                    </div>
                    <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                      {dem.offreTitre
                        ? <>📋 <strong style={{ color: "#475569" }}>{dem.offreTitre}</strong>{dem.entrepriseNom ? ` · ${dem.entrepriseNom}` : ""}</>
                        : dem.posteVise ? `Poste : ${dem.posteVise}` : "Poste non précisé"
                      }
                      {" · "}{timeAgo}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap", maxWidth: 280, justifyContent: "flex-end" }}>
                    {(dem.skills || []).slice(0, 4).map((sk, i) => (
                      <span key={i} style={{ fontSize: 11, fontWeight: 700, padding: "3px 8px", borderRadius: 7, background: "rgba(239,68,68,0.08)", color: "#dc2626", border: "1px solid rgba(239,68,68,0.15)" }}>X {sk}</span>
                    ))}
                    {(dem.skills || []).length > 4 && (
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 8px", borderRadius: 7, background: "#f1f5f9", color: "#64748b" }}>+{dem.skills.length - 4}</span>
                    )}
                  </div>
                  <button
                    onClick={() => onOpenModal({
                      titre:       dem.skills?.[0] ? `Formation ${dem.skills[0]}` : "",
                      categorie:   "Développement",
                      niveau:      "Débutant",
                      description: dem.skills?.length ? `Cours ciblé pour les compétences manquantes : ${dem.skills.slice(0, 5).join(", ")}.` : "",
                      skillsCibles: (dem.skills || []).join(", "),
                      publie:      false,
                      _demande:    dem,
                    })}
                    style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 10, border: "none", background: "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", flexShrink: 0, whiteSpace: "nowrap" }}>
                    <Plus size={13} /> Ajouter cours
                  </button>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminCoursPage() {
  const [cours,    setCours]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState("");
  const [filtreCat,setFiltreCat]= useState("Tous");
  const [filtreNiv,setFiltreNiv]= useState("Tous");
  const [page,     setPage]     = useState(1);
  const [modal,    setModal]    = useState(null);
  const [deleting, setDeleting] = useState(null);

  const fetchCours = async () => {
    setLoading(true);
    try {
      const adminId = JSON.parse(localStorage.getItem("user") || "{}").id;
      const { data } = await api.get(`/cours/admin/${adminId}`);
      setCours(Array.isArray(data) ? data : []);
    } catch {
      setCours([
        { id: 1, titre: "Introduction à React.js", categorie: "Développement", niveau: "Débutant", instructeurNom: "Ahmed Ben Ali", dureeMinutes: 90, publie: true, urlVideo: "https://www.youtube.com/watch?v=dGcsHMXbSOA", urlPdf: "", description: "Apprenez les bases de React.js." },
        { id: 2, titre: "Marketing Digital 2024",  categorie: "Marketing",     niveau: "Intermédiaire", instructeurNom: "Sara Mansouri",  dureeMinutes: 120, publie: true,  urlVideo: "https://www.youtube.com/watch?v=nU-IIXBWlS4", urlPdf: "https://drive.google.com/file/d/exemple", description: "Stratégies marketing." },
        { id: 3, titre: "Analyse de données Python",categorie: "Data",         niveau: "Avancé",        instructeurNom: "Karim Tounsi",   dureeMinutes: 180, publie: false, urlVideo: "", urlPdf: "", description: "Pandas, NumPy." },
      ]);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchCours(); }, []);
  useEffect(() => { setPage(1); }, [search, filtreCat, filtreNiv]);

  const togglePublie = async (c) => {
    try {
      await api.put(`/cours/${c.id}`, { ...c, publie: !c.publie });
      setCours(prev => prev.map(x => x.id === c.id ? { ...x, publie: !x.publie } : x));
      toast.success(!c.publie ? "Cours publié ✓" : "Cours masqué");
    } catch { toast.error("Erreur"); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer ce cours ?")) return;
    setDeleting(id);
    try {
      await api.delete(`/cours/${id}`);
      setCours(prev => prev.filter(c => c.id !== id));
      toast.success("Cours supprimé");
    } catch { toast.error("Erreur lors de la suppression"); }
    finally { setDeleting(null); }
  };

  const filtered = cours.filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.titre?.toLowerCase().includes(q) || c.instructeurNom?.toLowerCase().includes(q);
    const matchCat = filtreCat === "Tous" || c.categorie === filtreCat;
    const matchNiv = filtreNiv === "Tous" || c.niveau === filtreNiv;
    return matchSearch && matchCat && matchNiv;
  });

  const paginated = filtered.slice((page - 1) * ITEMS_PER, page * ITEMS_PER);

  const stats = [
    { icon: <BookOpen size={20} />, val: cours.length,                             label: "Total cours",  color: "#26c1c9" },
    { icon: <Eye size={20} />,      val: cours.filter(c => c.publie).length,        label: "Publiés",      color: "#10b981" },
    { icon: <EyeOff size={20} />,   val: cours.filter(c => !c.publie).length,       label: "Brouillons",   color: "#f59e0b" },
    { icon: <Tag size={20} />,      val: new Set(cours.map(c => c.categorie)).size, label: "Catégories",   color: "#0891b2" },
  ];

  return (
    <div style={{ padding: "28px 32px", minHeight: "100vh", background: "#f8fafc" }}>

      {/* ── Demandes cours depuis analyses ATS ── */}
      <DemandesCoursPanel onOpenModal={(prefill) => setModal(prefill)} />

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

      {/* Header + bouton */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", margin: 0 }}>Gestion des formations</h2>
          <p style={{ fontSize: 13, color: "#94a3b8", margin: "4px 0 0" }}>{filtered.length} cours trouvé{filtered.length !== 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setModal("add")}
          style={{ display: "flex", alignItems: "center", gap: 8, background: "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", border: "none", borderRadius: 12, padding: "12px 22px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", boxShadow: "0 4px 14px rgba(38,193,201,0.3)" }}>
          <Plus size={16} /> Ajouter un cours
        </button>
      </div>

      {/* Filtres */}
      <div style={{ background: "#fff", borderRadius: 16, border: "2px solid #f1f5f9", padding: "16px 20px", marginBottom: 20, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un cours ou un instructeur..."
            style={{ width: "100%", padding: "10px 12px 10px 36px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", boxSizing: "border-box" }}
            onFocus={e => e.target.style.borderColor = "#26c1c9"}
            onBlur={e => e.target.style.borderColor = "#e2e8f0"}
          />
        </div>
        <select value={filtreCat} onChange={e => setFiltreCat(e.target.value)}
          style={{ padding: "10px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", background: "#fff", color: "#334155", fontWeight: 600 }}>
          {CATEGORIES_COURS.map(c => <option key={c}>{c}</option>)}
        </select>
        <select value={filtreNiv} onChange={e => setFiltreNiv(e.target.value)}
          style={{ padding: "10px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", background: "#fff", color: "#334155", fontWeight: 600 }}>
          {["Tous", ...NIVEAUX].map(n => <option key={n}>{n}</option>)}
        </select>
      </div>

      {/* Table */}
      <div style={{ background: "#fff", borderRadius: 20, border: "2px solid #f1f5f9", overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "60px 20px", textAlign: "center", color: "#94a3b8" }}>
            <BookOpen size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
            <p style={{ fontWeight: 700 }}>Chargement des cours...</p>
          </div>
        ) : paginated.length === 0 ? (
          <div style={{ padding: "60px 20px", textAlign: "center" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
            <p style={{ fontWeight: 800, color: "#0f172a", fontSize: 15 }}>Aucun cours trouvé</p>
            <p style={{ color: "#94a3b8", fontSize: 13 }}>Ajoutez votre premier cours ou modifiez les filtres</p>
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #f1f5f9" }}>
                {["Cours", "Catégorie", "Niveau", "Durée", "Contenu", "Statut", "Actions"].map(h => (
                  <th key={h} style={{ padding: "14px 18px", textAlign: "left", fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginated.map((c, i) => {
                const vtType = detectVideoType(c.urlVideo);
                const thumb  = getThumbnail(c.urlVideo);
                return (
                  <tr key={c.id} style={{ borderBottom: i < paginated.length - 1 ? "1px solid #f8fafc" : "none", transition: "0.15s" }}
                    onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}>

                    {/* Cours */}
                    <td style={{ padding: "14px 18px", maxWidth: 260 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 44, height: 44, borderRadius: 10, overflow: "hidden", flexShrink: 0, background: "linear-gradient(135deg,#060b13,#0c1f3d)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          {thumb
                            ? <img src={thumb} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            : c.imageUrl
                              ? <img src={c.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                              : <span style={{ fontSize: 20 }}>{(CAT_COLORS[c.categorie] || {}).icon || "📖"}</span>
                          }
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a", lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 190 }}>{c.titre}</div>
                          <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>{c.instructeurNom || "—"}</div>
                        </div>
                      </div>
                    </td>

                    {/* Catégorie */}
                    <td style={{ padding: "14px 18px" }}><CatBadge cat={c.categorie} /></td>

                    {/* Niveau */}
                    <td style={{ padding: "14px 18px" }}><NiveauBadge niveau={c.niveau} /></td>

                    {/* Durée */}
                    <td style={{ padding: "14px 18px" }}>
                      {c.dureeMinutes
                        ? <span style={{ fontSize: 12, color: "#475569", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}><Clock size={12} color="#94a3b8" /> {c.dureeMinutes} min</span>
                        : <span style={{ color: "#cbd5e1", fontSize: 12 }}>—</span>}
                    </td>

                    {/* Contenu (vidéo + PDF) */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {c.urlVideo ? (
                          <a href={c.urlVideo} target="_blank" rel="noopener noreferrer"
                            style={{ fontSize: 11, color: vtType === "youtube" ? "#dc2626" : vtType === "vimeo" ? "#1ab7ea" : "#26c1c9", fontWeight: 700, display: "flex", alignItems: "center", gap: 4, textDecoration: "none" }}>
                            <Play size={11} fill="currentColor" />
                            {vtType === "youtube" ? "YouTube" : vtType === "vimeo" ? "Vimeo" : "Vidéo"}
                          </a>
                        ) : (
                          <span style={{ fontSize: 11, color: "#cbd5e1" }}>Pas de vidéo</span>
                        )}
                        {c.urlPdf ? (
                          <a href={c.urlPdf} target="_blank" rel="noopener noreferrer"
                            style={{ fontSize: 11, color: "#dc2626", fontWeight: 700, display: "flex", alignItems: "center", gap: 4, textDecoration: "none" }}>
                            <FileText size={11} /> PDF
                          </a>
                        ) : (
                          <span style={{ fontSize: 11, color: "#cbd5e1" }}>Pas de PDF</span>
                        )}
                      </div>
                    </td>

                    {/* Statut */}
                    <td style={{ padding: "14px 18px" }}>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 8, background: c.publie ? "rgba(16,185,129,0.1)" : "rgba(148,163,184,0.12)", color: c.publie ? "#059669" : "#94a3b8" }}>
                        {c.publie ? "● Publié" : "○ Brouillon"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => togglePublie(c)} title={c.publie ? "Masquer" : "Publier"}
                          style={{ width: 32, height: 32, borderRadius: 8, border: "1.5px solid #e2e8f0", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: c.publie ? "#f59e0b" : "#10b981", transition: "0.2s" }}>
                          {c.publie ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button onClick={() => setModal(c)} title="Modifier"
                          style={{ width: 32, height: 32, borderRadius: 8, border: "1.5px solid #e2e8f0", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#26c1c9", transition: "0.2s" }}>
                          <Edit size={14} />
                        </button>
                        <button onClick={() => handleDelete(c.id)} disabled={deleting === c.id} title="Supprimer"
                          style={{ width: 32, height: 32, borderRadius: 8, border: "1.5px solid #fee2e2", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#ef4444", transition: "0.2s" }}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <PaginationBar total={filtered.length} page={page} setPage={setPage} itemsPerPage={ITEMS_PER} />

      {modal && (
        <CoursModal
          cours={modal === "add" ? null : modal}
          onClose={() => setModal(null)}
          onSaved={async (savedTitre) => {
            const dem = modal?._demande ?? null;
            setModal(null);
            fetchCours();
            if (dem) {
              try {
                await api.post("/notifications", {
                  userId:  dem.candidatId,
                  type:    "COURS_MANQUANT",
                  message: `Nouveau cours disponible pour vous : "${savedTitre}" - Ajouté suite à l'analyse de votre CV${dem.posteVise ? ` (${dem.posteVise})` : ""}. Découvrez-le dès maintenant !`,
                });
                if (DemandesCoursPanel._setNotifSent) DemandesCoursPanel._setNotifSent(prev => ({ ...prev, [dem.id]: true }));
                if (DemandesCoursPanel._refresh) DemandesCoursPanel._refresh();
                toast.info("Candidat notifié !");
              } catch { /* silencieux */ }
            }
          }}
        />
      )}
    </div>
  );
}