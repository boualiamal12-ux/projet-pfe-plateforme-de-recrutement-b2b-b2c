// ============================================================
// VisaEntrepriseDemandeForm.jsx — Candidat : Soumettre une
// demande de Visa Entreprise avec upload des documents requis
// ============================================================
import React, { useState, useRef } from "react";
import api from "../../api/axiosConfig";
import { toast } from "react-toastify";
import {
  Plane, Upload, FileText, CheckCircle, X,
  Building2, Globe, User, AlertCircle, Send, Loader
} from "lucide-react";

// ── Documents obligatoires ───────────────────────────────────
const DOCS_REQUIS = [
  { key: "passeport",        label: "Passeport (scan)",       emoji: "🛂", accept: "application/pdf,image/*",  required: true  },
  { key: "photoIdentite",    label: "Photo d'identité",       emoji: "🪪", accept: "image/*",                   required: true  },
  { key: "contratTravail",   label: "Contrat de travail",     emoji: "📋", accept: "application/pdf",           required: true  },
  { key: "releveBancaire",   label: "Relevé bancaire",        emoji: "🏦", accept: "application/pdf",           required: false },
  { key: "lettreMotivation", label: "Lettre de motivation",   emoji: "✉️", accept: "application/pdf",           required: false },
];

const PAYS_LISTE = [
  "France", "Allemagne", "Belgique", "Suisse", "Canada", "Québec",
  "États-Unis", "Royaume-Uni", "Espagne", "Italie", "Pays-Bas",
  "Émirats Arabes Unis", "Qatar", "Arabie Saoudite", "Australie", "Autre",
];

// ── ✅ FIX : Vérifier si le token custom est encore valide ─────
// Format backend : base64(email||role||expiry_ms).hmac  (PAS un JWT standard)
const checkToken = () => {
  const token = localStorage.getItem("token");
  if (!token) return false;
  try {
    const raw = token.startsWith("Bearer ") ? token.slice(7) : token;
    const parts = raw.split(".");
    if (parts.length !== 2) return true; // format inconnu → laisser le backend décider
    const decoded = atob(parts[0]);          // "email||role||expiry_ms"
    const segments = decoded.split("||");
    if (segments.length < 3) return true;
    const expiry = parseInt(segments[2], 10); // timestamp en millisecondes
    if (isNaN(expiry)) return true;
    // Marge de 60 secondes seulement (cohérent avec backend +30s)
    return Date.now() + 60000 < expiry;
  } catch (err) { return true; }
};

// ── ✅ FIX : Pas de refresh endpoint côté backend → on ne tente plus de refresh ──
// Si le token expire, on redirige proprement vers login.
const refreshToken = async () => false;

// ── Upload helper avec vérification token avant chaque upload ─
async function uploadFile(file, retryCount = 0) {
  // Vérifier token avant chaque upload
  if (!checkToken()) {
    const refreshed = await refreshToken();
    if (!refreshed && retryCount < 2) {
      // Attendre 1 seconde et réessayer
      await new Promise(r => setTimeout(r, 1000));
      return uploadFile(file, retryCount + 1);
    }
    if (!refreshed) {
      throw new Error("Session expirée. Veuillez vous reconnecter.");
    }
  }

  const formData = new FormData();
  formData.append("file", file);
  try {
    const { data } = await api.post("/upload/document", formData, {
      // ✅ FIX UPLOAD: Ne pas forcer Content-Type manuellement.
      // Axios génère automatiquement le bon boundary pour multipart/form-data.
      timeout: 60000,
    });
    return data?.url || data?.fileUrl || URL.createObjectURL(file);
  } catch (err) {
    if (err?.response?.status === 401 || err?.response?.status === 403) {
      // Token expiré, réessayer une fois après refresh
      if (retryCount === 0) {
        await refreshToken();
        return uploadFile(file, retryCount + 1);
      }
    }
    // ✅ FIX: Relancer l'erreur pour afficher le vrai message à l'utilisateur
    throw err;
  }
}

// ── Composant d'upload d'un document ────────────────────────
function DocUploadSlot({ docDef, file, onFile }) {
  const inputRef = useRef(null);
  const hasFile  = !!file;

  return (
    <div style={{
      border: `2px solid ${hasFile ? "rgba(5,150,105,0.4)" : docDef.required ? "#e2e8f0" : "#e2e8f0"}`,
      borderRadius: 14,
      padding: "14px 16px",
      background: hasFile ? "rgba(5,150,105,0.04)" : "#fafafa",
      transition: "0.2s",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: hasFile ? "rgba(5,150,105,0.1)" : "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 18 }}>
          {hasFile ? <CheckCircle size={20} color="#059669" /> : <span>{docDef.emoji}</span>}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a", display: "flex", alignItems: "center", gap: 6 }}>
            {docDef.label}
            {docDef.required && <span style={{ fontSize: 10, color: "#dc2626", fontWeight: 800 }}>*</span>}
          </div>
          <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 200 }}>
            {hasFile ? `✅ ${file.name}` : "Aucun fichier sélectionné"}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
        {hasFile && (
          <button type="button" onClick={() => onFile(null)}
            style={{ width: 32, height: 32, borderRadius: 8, border: "1.5px solid #fee2e2", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#ef4444" }}>
            <X size={14} />
          </button>
        )}
        <input ref={inputRef} type="file" accept={docDef.accept} style={{ display: "none" }}
          onChange={e => onFile(e.target.files?.[0] || null)} />
        <button type="button" onClick={() => inputRef.current?.click()}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 10, border: "none", background: hasFile ? "rgba(5,150,105,0.1)" : "linear-gradient(135deg,#26c1c9,#0891b2)", color: hasFile ? "#059669" : "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", transition: "0.2s" }}>
          <Upload size={12} />
          {hasFile ? "Changer" : "Choisir"}
        </button>
      </div>
    </div>
  );
}

// ── Composant principal ──────────────────────────────────────
export default function VisaEntrepriseDemandeForm({ candidatId, onDemandeSubmitted }) {
  const [step, setStep] = useState(1); // 1 = infos, 2 = docs, 3 = confirmation

  // Step 1 : infos générales
  const [pays,          setPays]          = useState("");
  const [paysCustom,    setPaysCustom]    = useState("");
  const [entreprise,    setEntreprise]    = useState("");
  const [poste,         setPoste]         = useState("");
  const [message,       setMessage]       = useState("");

  // Step 2 : fichiers
  const [files, setFiles] = useState({
    passeport: null, photoIdentite: null, contratTravail: null,
    releveBancaire: null, lettreMotivation: null,
  });
  const [autresFiles, setAutresFiles] = useState([]); // [{nom, file}]
  const [autreNom,    setAutreNom]    = useState("");
  const autreRef = useRef(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // ── Validation step 1 ────────────────────────────────────
  const paysFinal = pays === "Autre" ? paysCustom : pays;
  const step1Valid = paysFinal.trim() && entreprise.trim() && poste.trim();

  // ── Validation step 2 ────────────────────────────────────
  const requiredDocs = DOCS_REQUIS.filter(d => d.required);
  const step2Valid   = requiredDocs.every(d => !!files[d.key]);

  const nbDocsTotal   = DOCS_REQUIS.length + autresFiles.length;
  const nbDocsFournis = Object.values(files).filter(Boolean).length + autresFiles.filter(a => !!a.file).length;

  // ── Ajouter autre document ────────────────────────────────
  const handleAddAutre = (file) => {
    if (!file) return;
    const nom = autreNom.trim() || `Document ${autresFiles.length + 1}`;
    setAutresFiles(prev => [...prev, { nom, file }]);
    setAutreNom("");
  };
  const handleRemoveAutre = (idx) => {
    setAutresFiles(prev => prev.filter((_, i) => i !== idx));
  };

  // ── Vérifier token avant soumission (avec refresh automatique) ──
  const ensureValidToken = async () => {
    if (checkToken()) return true;
    const refreshed = await refreshToken();
    if (refreshed) return true;
    toast.error("⚠️ Votre session a expiré. Veuillez vous reconnecter.", { autoClose: 5000 });
    setTimeout(() => {
      localStorage.clear();
      window.location.href = "/login";
    }, 2000);
    return false;
  };

  // ── Soumission finale ─────────────────────────────────────
  const handleSubmit = async () => {
    // 1. Vérifier token avant tout
    const hasValidToken = await ensureValidToken();
    if (!hasValidToken) return;
    
    if (!step1Valid || !step2Valid) { 
      toast.error("Veuillez remplir tous les champs obligatoires"); 
      return; 
    }
    
    setSubmitting(true);
    setUploadProgress(0);
    
    try {
      // 2. Upload tous les fichiers avec progression
      const uploadedDocs = {};
      const docKeys = Object.keys(files);
      let completed = 0;
      
      for (const docKey of docKeys) {
        if (files[docKey]) {
          // Vérifier token avant chaque upload
          await ensureValidToken();
          const url = await uploadFile(files[docKey]);
          uploadedDocs[docKey] = url;
          completed++;
          setUploadProgress(Math.round((completed / (docKeys.length + autresFiles.length)) * 50));
        }
      }
      
      // 3. Upload autres documents
      const uploadedAutres = [];
      for (let i = 0; i < autresFiles.length; i++) {
        await ensureValidToken();
        const url = await uploadFile(autresFiles[i].file);
        uploadedAutres.push({ nom: autresFiles[i].nom, url });
        completed++;
        setUploadProgress(Math.round((completed / (docKeys.length + autresFiles.length)) * 50));
      }
      
      setUploadProgress(80);
      
      // 4. Vérifier token une dernière fois avant l'envoi final
      await ensureValidToken();
      
      // 5. Construire payload
      const payload = {
        candidatId,
        pays: paysFinal,
        entrepriseNom: entreprise,
        poste,
        message,
        documents: uploadedDocs,
        autresDocuments: uploadedAutres,
        statut: "EN_ATTENTE",
        documentsRequis: JSON.stringify(Object.keys(uploadedDocs)),
      };
      
      setUploadProgress(90);
      
      // 6. Envoi final
      await api.post("/visa-entreprise/demande", payload);
      
      setUploadProgress(100);
      setSubmitted(true);
      toast.success("Demande soumise avec succès ✓");
      if (onDemandeSubmitted) onDemandeSubmitted();
      
    } catch (err) {
      if (err?.message?.includes("expiré") || err?.response?.status === 401 || err?.response?.status === 403) {
        toast.error("⚠️ Session expirée pendant l'envoi. Veuillez vous reconnecter.", { autoClose: 5000 });
        setTimeout(() => { localStorage.clear(); window.location.href = "/login"; }, 2500);
      } else {
        const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message || "Erreur lors de la soumission";
        toast.error(typeof msg === "string" ? msg : "Erreur lors de la soumission. Vérifiez votre connexion.");
      }
      console.error("Submit error:", err);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Écran succès ─────────────────────────────────────────
  if (submitted) {
    return (
      <div style={{ padding: "60px 40px", textAlign: "center", maxWidth: 500, margin: "0 auto" }}>
        <div style={{ width: 80, height: 80, borderRadius: "50%", background: "rgba(5,150,105,0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
          <CheckCircle size={40} color="#059669" />
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginBottom: 12 }}>Demande envoyée ! ✈️</h2>
        <p style={{ fontSize: 14, color: "#64748b", lineHeight: 1.7, marginBottom: 28 }}>
          Votre dossier a été soumis à l'administration. Vous serez notifié dès qu'une décision sera prise.
          Vous pouvez suivre l'avancement dans la section <strong>Mes Visas</strong>.
        </p>
        <div style={{ background: "#f8fafc", borderRadius: 14, padding: "16px 20px", border: "1.5px solid #e2e8f0", textAlign: "left", marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>Récapitulatif</div>
          <div style={{ fontSize: 13, color: "#475569", lineHeight: 2 }}>
            <div>✈️ <strong>Pays :</strong> {paysFinal}</div>
            <div>🏢 <strong>Entreprise :</strong> {entreprise}</div>
            <div>💼 <strong>Poste :</strong> {poste}</div>
            <div>📎 <strong>Documents fournis :</strong> {nbDocsFournis}</div>
          </div>
        </div>
        <button onClick={() => { setSubmitted(false); setStep(1); setPays(""); setEntreprise(""); setPoste(""); setMessage(""); setFiles({ passeport: null, photoIdentite: null, contratTravail: null, releveBancaire: null, lettreMotivation: null }); setAutresFiles([]); }}
          style={{ padding: "12px 28px", borderRadius: 12, border: "none", background: "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Nouvelle demande
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "0 0 40px" }}>

      {/* Header */}
      <div className="dc-header">
        <div>
          <h1 className="dc-title">Demande Visa Entreprise ✈️</h1>
          <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>
            Remplissez ce formulaire pour initier votre dossier visa entreprise
          </p>
        </div>
      </div>

      {/* Stepper */}
      <div style={{ display: "flex", alignItems: "center", gap: 0, marginBottom: 32, background: "#fff", borderRadius: 16, border: "2px solid #f1f5f9", padding: "16px 24px" }}>
        {[
          { n: 1, label: "Informations" },
          { n: 2, label: "Documents" },
          { n: 3, label: "Confirmation" },
        ].map((s, idx, arr) => (
          <React.Fragment key={s.n}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: step >= s.n ? "linear-gradient(135deg,#26c1c9,#0891b2)" : "#f1f5f9", color: step >= s.n ? "#fff" : "#94a3b8", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14, flexShrink: 0, transition: "0.3s" }}>
                {step > s.n ? <CheckCircle size={18} /> : s.n}
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: step >= s.n ? "#0f172a" : "#94a3b8", transition: "0.3s" }}>{s.label}</div>
              </div>
            </div>
            {idx < arr.length - 1 && (
              <div style={{ flex: 1, height: 2, background: step > s.n ? "#26c1c9" : "#e2e8f0", borderRadius: 2, transition: "background 0.3s", maxWidth: 60 }} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* ── STEP 1 : Informations générales ─────────────────── */}
      {step === 1 && (
        <div style={{ background: "#fff", borderRadius: 20, border: "2px solid #f1f5f9", padding: "28px" }}>
          <div style={{ fontWeight: 800, fontSize: 16, color: "#0f172a", marginBottom: 20, display: "flex", alignItems: "center", gap: 10 }}>
            <Building2 size={18} color="#26c1c9" /> Informations sur le poste
          </div>

          {/* Pays */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 6 }}>
              <Globe size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
              Pays de destination *
            </label>
            <select value={pays} onChange={e => setPays(e.target.value)}
              style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", background: "#fff", color: pays ? "#0f172a" : "#94a3b8" }}
              onFocus={e => e.target.style.borderColor = "#26c1c9"}
              onBlur={e => e.target.style.borderColor = "#e2e8f0"}>
              <option value="">Sélectionner un pays...</option>
              {PAYS_LISTE.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            {pays === "Autre" && (
              <input value={paysCustom} onChange={e => setPaysCustom(e.target.value)}
                placeholder="Précisez le pays..."
                style={{ marginTop: 8, width: "100%", padding: "11px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", boxSizing: "border-box" }}
                onFocus={e => e.target.style.borderColor = "#26c1c9"}
                onBlur={e => e.target.style.borderColor = "#e2e8f0"}
              />
            )}
          </div>

          {/* Nom entreprise */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 6 }}>
              <Building2 size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
              Nom de l'entreprise *
            </label>
            <input value={entreprise} onChange={e => setEntreprise(e.target.value)}
              placeholder="Ex: TechCorp Paris, BioMed Berlin..."
              style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", boxSizing: "border-box", transition: "0.2s" }}
              onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
              onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }}
            />
          </div>

          {/* Poste */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 6 }}>
              <User size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
              Poste / titre du contrat *
            </label>
            <input value={poste} onChange={e => setPoste(e.target.value)}
              placeholder="Ex: Développeur Full-Stack, Ingénieur DevOps..."
              style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", boxSizing: "border-box", transition: "0.2s" }}
              onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
              onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }}
            />
          </div>

          {/* Message optionnel */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 6 }}>
              Message / contexte supplémentaire <span style={{ fontWeight: 500 }}>(optionnel)</span>
            </label>
            <textarea value={message} onChange={e => setMessage(e.target.value)}
              rows={3} placeholder="Informations supplémentaires pour l'administration..."
              style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", resize: "vertical", boxSizing: "border-box", transition: "0.2s" }}
              onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.boxShadow = "0 0 0 3px rgba(38,193,201,0.1)"; }}
              onBlur={e => { e.target.style.borderColor = "#e2e8f0"; e.target.style.boxShadow = "none"; }}
            />
          </div>

          <button onClick={() => { if (step1Valid) setStep(2); else toast.warn("Remplissez tous les champs obligatoires *"); }}
            style={{ width: "100%", padding: "14px", borderRadius: 12, border: "none", background: step1Valid ? "linear-gradient(135deg,#26c1c9,#0891b2)" : "#e2e8f0", color: step1Valid ? "#fff" : "#94a3b8", fontWeight: 700, fontSize: 14, cursor: step1Valid ? "pointer" : "not-allowed", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "0.2s" }}>
            Continuer → Documents <Plane size={16} />
          </button>
        </div>
      )}

      {/* ── STEP 2 : Documents ──────────────────────────────── */}
      {step === 2 && (
        <div style={{ background: "#fff", borderRadius: 20, border: "2px solid #f1f5f9", padding: "28px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div style={{ fontWeight: 800, fontSize: 16, color: "#0f172a", display: "flex", alignItems: "center", gap: 10 }}>
              <FileText size={18} color="#26c1c9" /> Documents requis
            </div>
            <div style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600 }}>{nbDocsFournis}/{DOCS_REQUIS.length} fournis</div>
          </div>

          {/* Barre de progression */}
          <div style={{ height: 6, background: "#f1f5f9", borderRadius: 99, overflow: "hidden", marginBottom: 20 }}>
            <div style={{ height: "100%", width: `${Math.round((nbDocsFournis / DOCS_REQUIS.length) * 100)}%`, background: "linear-gradient(90deg,#26c1c9,#0891b2)", borderRadius: 99, transition: "width 0.4s" }} />
          </div>

          {/* Info */}
          <div style={{ background: "rgba(37,99,235,0.05)", border: "1.5px solid rgba(37,99,235,0.15)", borderRadius: 12, padding: "12px 16px", marginBottom: 20, display: "flex", gap: 10, alignItems: "flex-start" }}>
            <AlertCircle size={16} color="#2563eb" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 12, color: "#1d4ed8", lineHeight: 1.6 }}>
              Les documents marqués <strong>*</strong> sont <strong>obligatoires</strong>. Les autres sont recommandés mais optionnels.
              Formats acceptés : PDF, JPG, PNG.
            </div>
          </div>

          {/* Documents obligatoires */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
            {DOCS_REQUIS.map(doc => (
              <DocUploadSlot key={doc.key} docDef={doc}
                file={files[doc.key]}
                onFile={f => setFiles(prev => ({ ...prev, [doc.key]: f }))}
              />
            ))}
          </div>

          {/* Autres documents */}
          <div style={{ borderTop: "2px dashed #e2e8f0", paddingTop: 18, marginBottom: 24 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>
              Autres documents (optionnel)
            </div>

            {autresFiles.map((a, idx) => (
              <div key={idx} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", borderRadius: 10, background: "rgba(37,99,235,0.04)", border: "1.5px solid rgba(37,99,235,0.12)", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <FileText size={15} color="#2563eb" />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{a.nom}</div>
                    <div style={{ fontSize: 11, color: "#94a3b8" }}>{a.file.name}</div>
                  </div>
                </div>
                <button type="button" onClick={() => handleRemoveAutre(idx)}
                  style={{ width: 30, height: 30, borderRadius: 8, border: "1.5px solid #fee2e2", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#ef4444" }}>
                  <X size={13} />
                </button>
              </div>
            ))}

            <div style={{ display: "flex", gap: 8 }}>
              <input value={autreNom} onChange={e => setAutreNom(e.target.value)}
                placeholder="Nom du document (ex: Diplôme, Assurance...)"
                style={{ flex: 1, padding: "10px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", boxSizing: "border-box" }}
                onFocus={e => e.target.style.borderColor = "#26c1c9"}
                onBlur={e => e.target.style.borderColor = "#e2e8f0"}
              />
              <input ref={autreRef} type="file" accept="application/pdf,image/*" style={{ display: "none" }}
                onChange={e => { if (e.target.files?.[0]) handleAddAutre(e.target.files[0]); e.target.value = ""; }}
              />
              <button type="button" onClick={() => autreRef.current?.click()}
                style={{ padding: "10px 16px", borderRadius: 10, border: "2px dashed #cbd5e1", background: "#fff", color: "#64748b", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", transition: "0.2s" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "#26c1c9"; e.currentTarget.style.color = "#26c1c9"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#cbd5e1"; e.currentTarget.style.color = "#64748b"; }}>
                <Upload size={13} /> Ajouter
              </button>
            </div>
          </div>

          {/* Boutons */}
          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => setStep(1)}
              style={{ flex: 1, padding: "13px", borderRadius: 12, border: "2px solid #e2e8f0", background: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", color: "#64748b" }}>
              ← Retour
            </button>
            <button onClick={() => { if (step2Valid) setStep(3); else toast.warn("Veuillez uploader les documents obligatoires (*)"); }}
              style={{ flex: 2, padding: "13px", borderRadius: 12, border: "none", background: step2Valid ? "linear-gradient(135deg,#26c1c9,#0891b2)" : "#e2e8f0", color: step2Valid ? "#fff" : "#94a3b8", fontWeight: 700, fontSize: 14, cursor: step2Valid ? "pointer" : "not-allowed", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "0.2s" }}>
              Continuer → Confirmation
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 3 : Confirmation ────────────────────────────── */}
      {step === 3 && (
        <div style={{ background: "#fff", borderRadius: 20, border: "2px solid #f1f5f9", padding: "28px" }}>
          <div style={{ fontWeight: 800, fontSize: 16, color: "#0f172a", marginBottom: 20, display: "flex", alignItems: "center", gap: 10 }}>
            <Send size={18} color="#26c1c9" /> Récapitulatif de votre demande
          </div>

          {/* Récap infos */}
          <div style={{ background: "#f8fafc", borderRadius: 14, padding: "16px 18px", marginBottom: 16, border: "1.5px solid #e2e8f0" }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>Informations</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {[
                { icon: "✈️", label: "Pays", val: paysFinal },
                { icon: "🏢", label: "Entreprise", val: entreprise },
                { icon: "💼", label: "Poste", val: poste },
              ].map(r => (
                <div key={r.label}>
                  <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>{r.icon} {r.label}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", marginTop: 2 }}>{r.val}</div>
                </div>
              ))}
            </div>
            {message && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>📝 Message</div>
                <div style={{ fontSize: 13, color: "#475569", marginTop: 2 }}>{message}</div>
              </div>
            )}
          </div>

          {/* Récap documents */}
          <div style={{ background: "#f8fafc", borderRadius: 14, padding: "16px 18px", marginBottom: 24, border: "1.5px solid #e2e8f0" }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>Documents</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {DOCS_REQUIS.map(doc => (
                <div key={doc.key} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                  {files[doc.key]
                    ? <><CheckCircle size={14} color="#059669" /><span style={{ color: "#0f172a", fontWeight: 600 }}>{doc.label}</span><span style={{ color: "#94a3b8", fontSize: 11 }}>— {files[doc.key].name}</span></>
                    : <><span style={{ color: "#94a3b8", fontSize: 14 }}>○</span><span style={{ color: "#94a3b8" }}>{doc.label} — Non fourni</span></>
                  }
                </div>
              ))}
              {autresFiles.map((a, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                  <CheckCircle size={14} color="#2563eb" />
                  <span style={{ color: "#0f172a", fontWeight: 600 }}>{a.nom}</span>
                  <span style={{ color: "#94a3b8", fontSize: 11 }}>— {a.file.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Barre de progression upload */}
          {submitting && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, color: "#64748b", marginBottom: 6 }}>
                <span>Upload des documents...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div style={{ height: 6, background: "#f1f5f9", borderRadius: 99, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${uploadProgress}%`, background: "linear-gradient(90deg,#26c1c9,#0891b2)", borderRadius: 99, transition: "width 0.3s" }} />
              </div>
            </div>
          )}

          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => setStep(2)}
              style={{ flex: 1, padding: "13px", borderRadius: 12, border: "2px solid #e2e8f0", background: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", color: "#64748b" }}>
              ← Retour
            </button>
            <button onClick={handleSubmit} disabled={submitting}
              style={{ flex: 2, padding: "13px", borderRadius: 12, border: "none", background: submitting ? "#94a3b8" : "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", fontWeight: 700, fontSize: 14, cursor: submitting ? "not-allowed" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "0.2s" }}>
              {submitting
                ? <><Loader size={16} className="spin" /> Envoi en cours... {uploadProgress}%</>
                : <><Send size={15} /> Soumettre ma demande</>
              }
            </button>
          </div>
        </div>
      )}
      
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}