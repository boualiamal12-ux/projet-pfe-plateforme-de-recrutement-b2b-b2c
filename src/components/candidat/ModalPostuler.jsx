// ============================================================
// ModalPostuler.jsx — Modal candidature avec lettre IA
// ============================================================
import React, { useState, useEffect } from "react";
import { Upload, Sparkles, X, CheckCircle } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../api/axiosConfig";
import { resolveOffreId, extractTextFromPDF, loadPDFjs } from "./sharedStyles";

export default function ModalPostuler({ offre, profilNom, onClose, onSubmit, submitting }) {
  const [cvFile, setCvFile] = useState(null);
  const [cvText, setCvText] = useState("");
  const [lettre, setLettre] = useState("");
  const [generatingLettre, setGeneratingLettre] = useState(false);

  useEffect(() => { loadPDFjs(); }, []);

  const handleCvChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setCvFile(file);
    try { const text = await extractTextFromPDF(file); setCvText(text); }
    catch { setCvText(""); }
  };

  const handleGenererLettre = async () => {
    if (!cvText || cvText.length < 30) { toast.error("Uploadez d'abord votre CV !"); return; }
    const offreId = resolveOffreId(offre);
    if (!offreId) { toast.error("ID de l'offre introuvable !"); return; }
    setGeneratingLettre(true);
    try {
      const res = await api.post("/matching/lettre", { cvText, offreId, candidatNom: profilNom || "" });
      setLettre(res.data?.lettre || res.data || "");
    } catch { toast.error("Erreur génération lettre IA"); }
    finally { setGeneratingLettre(false); }
  };

  return (
    <div className="dc-overlay" onClick={onClose}>
      <div className="dc-modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <h2 className="dc-modal-title">Postuler</h2>
            <p className="dc-modal-sub" style={{ marginBottom: 0 }}>
              {offre.titre}{offre.nomEntreprise ? ` · ${offre.nomEntreprise}` : ""}
            </p>
          </div>
          <button onClick={onClose} style={{ border: "none", background: "#f1f5f9", padding: 8, borderRadius: 8, cursor: "pointer", marginTop: 4 }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={e => onSubmit(e, cvFile, lettre)}>
          {/* CV Upload */}
          <div className="dc-field">
            <label>CV (PDF) *</label>
            <div className={`dc-upload-zone ${cvFile ? "has-file" : ""}`} onClick={() => document.getElementById("cv-modal-input").click()}>
              <input id="cv-modal-input" type="file" accept=".pdf" style={{ display: "none" }} onChange={handleCvChange} />
              {cvFile
                ? <div style={{ color: "var(--cyan)", fontWeight: 700 }}><CheckCircle size={24} style={{ marginBottom: 8 }} /><div>{cvFile.name}</div></div>
                : <div style={{ color: "var(--muted)" }}><Upload size={24} style={{ marginBottom: 8 }} /><div style={{ fontWeight: 600 }}>Uploader votre CV</div><div style={{ fontSize: 12, marginTop: 4 }}>PDF · Max 5MB</div></div>
              }
            </div>
          </div>

          {/* Lettre de motivation */}
          <div className="dc-field">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <label style={{ marginBottom: 0 }}>Lettre de motivation</label>
              {cvFile && (
                <button type="button" onClick={handleGenererLettre} disabled={generatingLettre}
                  style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 10, border: "1.5px solid rgba(38,193,201,0.3)", background: "rgba(38,193,201,0.08)", color: "var(--cyan)", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  {generatingLettre
                    ? <><span style={{ animation: "dc-spin 1s linear infinite", display: "inline-block" }}>⟳</span> Génération...</>
                    : <><Sparkles size={12} /> Générer avec IA</>
                  }
                </button>
              )}
            </div>
            <div style={{ position: "relative" }}>
              {lettre && (
                <div style={{ position: "absolute", top: -10, right: 14, background: "linear-gradient(135deg,#26c1c9,#0891b2)", color: "#fff", fontSize: 10, fontWeight: 800, padding: "3px 10px", borderRadius: 20, display: "flex", alignItems: "center", gap: 4 }}>
                  <Sparkles size={10} /> IA
                </div>
              )}
              {generatingLettre
                ? <div style={{ padding: "16px 14px", borderRadius: 10, border: "2px solid #e2e8f0", background: "#f8fafc", display: "flex", flexDirection: "column", gap: 8 }}>
                  {[1, 2, 3].map(i => (
                    <div key={i} style={{ background: "linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%)", backgroundSize: "400% 100%", animation: "shimmer 1.5s infinite", borderRadius: 6, height: 10, width: `${[90, 75, 55][i - 1]}%` }} />
                  ))}
                </div>
                : <textarea rows="5" placeholder="Présentez-vous ou générez avec l'IA ci-dessus..." value={lettre} onChange={e => setLettre(e.target.value)}
                  style={{ width: "100%", padding: 12, borderRadius: 10, border: "2px solid #f1f5f9", background: "#f8fafc", fontFamily: "inherit", fontSize: 14, outline: "none", transition: "0.3s", resize: "vertical" }}
                  onFocus={e => { e.target.style.borderColor = "#26c1c9"; e.target.style.background = "#fff"; }}
                  onBlur={e => { e.target.style.borderColor = "#f1f5f9"; e.target.style.background = "#f8fafc"; }}
                />
              }
            </div>
          </div>

          <button type="submit" className="dc-btn-submit" disabled={submitting || !cvFile}>
            {submitting ? "Envoi en cours... 🤖" : "Envoyer ma candidature →"}
          </button>
        </form>
      </div>
    </div>
  );
}
