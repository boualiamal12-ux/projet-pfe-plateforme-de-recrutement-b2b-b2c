// ============================================================
// PaymentModal.jsx — Simulation de paiement (PFE)
// ============================================================
import React, { useState } from "react";
import { X, CreditCard, Lock, CheckCircle, AlertCircle, Zap, Building2, ArrowRight } from "lucide-react";
import api from "../../api/axiosConfig";

const PLANS = [
  {
    id: "starter",
    name: "Starter",
    prix: 29,
    offres: 10,
    couleur: "#F28C28",
    bg: "rgba(242,140,40,0.08)",
    border: "rgba(242,140,40,0.25)",
    badge: null,
  },
  {
    id: "pro",
    name: "Pro",
    prix: 59,
    offres: 30,
    couleur: "#3b82f6",
    bg: "rgba(59,130,246,0.08)",
    border: "rgba(59,130,246,0.3)",
    badge: "⭐ Populaire",
  },
  {
    id: "enterprise",
    name: "Illimité",
    prix: 99,
    offres: 999,
    couleur: "#8b5cf6",
    bg: "rgba(139,92,246,0.08)",
    border: "rgba(139,92,246,0.3)",
    badge: "🚀 Meilleur rapport",
  },
];

function formatCard(v) {
  return v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
}
function formatExp(v) {
  return v.replace(/\D/g, "").slice(0, 4).replace(/^(.{2})(.+)/, "$1/$2");
}

export default function PaymentModal({ onClose, onSuccess, offresCount }) {
  const [step, setStep] = useState("plans");
  const [selectedPlan, setSelectedPlan] = useState(PLANS[1]);
  const [card, setCard] = useState({ numero: "", nom: "", exp: "", cvc: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

  const validate = () => {
    const e = {};
    const digits = card.numero.replace(/\s/g, "");
    if (digits.length !== 16) e.numero = "16 chiffres requis";
    if (!card.nom.trim()) e.nom = "Nom requis";
    if (card.exp.length < 5) e.exp = "Format MM/AA";
    if (card.cvc.length < 3) e.cvc = "3 chiffres requis";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handlePay = async () => {
    if (!validate()) return;
    setStep("processing");
    setError("");
    try {
      const response = await api.post("/api/paiements/valider", { planId: selectedPlan.id });
      if (response.data && response.data.success) {
        setStep("success");
        setTimeout(() => {
          onSuccess(response.data);
        }, 1800);
      } else {
        throw new Error(response.data?.error || "Erreur lors du paiement");
      }
    } catch (err) {
      console.error("Erreur paiement:", err);
      setError(err.response?.data?.error || "Erreur de connexion au serveur");
      setStep("form");
    }
  };

  const useTestCard = () => {
    setCard({
      numero: "4242 4242 4242 4242",
      exp: "12/28",
      cvc: "123",
      nom: "TEST USER"
    });
    setErrors({});
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.65)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 24, width: step === "plans" ? 720 : 480, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 32px 80px rgba(0,0,0,0.25)", transition: "width 0.3s ease" }}>
        
        {step === "plans" && (
          <>
            <div style={{ padding: "28px 32px 0", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "#fef3c7", border: "1px solid #fde68a", borderRadius: 8, padding: "4px 12px", fontSize: 12, fontWeight: 700, color: "#b45309", marginBottom: 12 }}>
                  <AlertCircle size={13} /> Quota atteint — {offresCount} offres publiées
                </div>
                <h2 style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>Débloquez plus d'offres</h2>
                <p style={{ fontSize: 14, color: "#64748b" }}>Vous avez utilisé vos 20 offres gratuites. Choisissez un pack pour continuer.</p>
              </div>
              <button onClick={onClose} style={{ border: "none", background: "#f1f5f9", borderRadius: 10, width: 34, height: 34, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><X size={16} color="#64748b" /></button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, padding: "24px 32px" }}>
              {PLANS.map(plan => (
                <div key={plan.id} onClick={() => setSelectedPlan(plan)} style={{ borderRadius: 18, border: `2px solid ${selectedPlan.id === plan.id ? plan.couleur : "#e2e8f0"}`, background: selectedPlan.id === plan.id ? plan.bg : "#fff", padding: "22px 20px", cursor: "pointer", transition: "all 0.2s", position: "relative" }}>
                  {plan.badge && <div style={{ position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)", background: plan.couleur, color: "#fff", borderRadius: 20, padding: "3px 12px", fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>{plan.badge}</div>}
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: `${plan.couleur}18`, border: `1.5px solid ${plan.couleur}33`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}><Zap size={18} color={plan.couleur} /></div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: "#0f172a", marginBottom: 4 }}>{plan.name}</div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: plan.couleur, marginBottom: 2 }}>{plan.prix}<span style={{ fontSize: 14, fontWeight: 700, color: "#64748b" }}> DT</span></div>
                  <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600, marginBottom: 14 }}>par mois</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{plan.offres === 999 ? "Offres illimitées" : `+${plan.offres} offres`}</div>
                  <div style={{ marginTop: 14, padding: "8px 14px", borderRadius: 10, background: selectedPlan.id === plan.id ? plan.couleur : "#f1f5f9", color: selectedPlan.id === plan.id ? "#fff" : "#64748b", fontSize: 12, fontWeight: 700, textAlign: "center", transition: "0.2s" }}>
                    {selectedPlan.id === plan.id ? "✓ Sélectionné" : "Choisir"}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ padding: "0 32px 28px", display: "flex", gap: 12 }}>
              <button onClick={onClose} style={{ flex: 1, padding: "13px 20px", borderRadius: 12, border: "2px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 700, cursor: "pointer", fontSize: 14 }}>Annuler</button>
              <button onClick={() => setStep("form")} style={{ flex: 2, padding: "13px 20px", borderRadius: 12, background: selectedPlan.couleur, color: "#fff", border: "none", fontWeight: 800, cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                Continuer — {selectedPlan.prix} DT/mois <ArrowRight size={16} />
              </button>
            </div>
          </>
        )}

        {step === "form" && (
          <div style={{ padding: 32 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <button onClick={() => setStep("plans")} style={{ border: "none", background: "none", color: "#64748b", fontSize: 13, fontWeight: 600, cursor: "pointer", padding: 0, marginBottom: 6, display: "flex", alignItems: "center", gap: 4 }}>← Retour</button>
                <h2 style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>Paiement sécurisé</h2>
              </div>
              <button onClick={onClose} style={{ border: "none", background: "#f1f5f9", borderRadius: 10, width: 34, height: 34, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={16} color="#64748b" /></button>
            </div>
            <div style={{ background: `${selectedPlan.bg}`, border: `1.5px solid ${selectedPlan.border}`, borderRadius: 14, padding: "14px 18px", marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}><Zap size={16} color={selectedPlan.couleur} /><span style={{ fontWeight: 700, color: "#0f172a", fontSize: 14 }}>Plan {selectedPlan.name}</span><span style={{ fontSize: 12, color: "#64748b" }}>— {selectedPlan.offres === 999 ? "Illimité" : `+${selectedPlan.offres} offres`}</span></div>
              <span style={{ fontWeight: 900, fontSize: 18, color: selectedPlan.couleur }}>{selectedPlan.prix} DT</span>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 20, alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600 }}>Cartes acceptées :</span>
              {["VISA", "MC", "AMEX"].map(c => <div key={c} style={{ background: "#f8fafc", border: "1.5px solid #e2e8f0", borderRadius: 6, padding: "3px 8px", fontSize: 11, fontWeight: 800, color: "#475569" }}>{c}</div>)}
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "#374151", display: "block", marginBottom: 6 }}>Numéro de carte *</label>
              <div style={{ position: "relative" }}>
                <CreditCard size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
                <input placeholder="1234 5678 9012 3456" value={card.numero} onChange={e => setCard({ ...card, numero: formatCard(e.target.value) })} style={{ width: "100%", padding: "13px 14px 13px 42px", borderRadius: 12, border: `2px solid ${errors.numero ? "#ef4444" : "#e2e8f0"}`, fontFamily: "monospace", fontSize: 15, fontWeight: 600, outline: "none", boxSizing: "border-box", letterSpacing: 1 }} onFocus={e => e.target.style.borderColor = selectedPlan.couleur} onBlur={e => e.target.style.borderColor = errors.numero ? "#ef4444" : "#e2e8f0"} />
              </div>
              {errors.numero && <div style={{ fontSize: 11, color: "#ef4444", marginTop: 4 }}>{errors.numero}</div>}
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "#374151", display: "block", marginBottom: 6 }}>Nom sur la carte *</label>
              <input placeholder="Mohamed Ben Ali" value={card.nom} onChange={e => setCard({ ...card, nom: e.target.value.toUpperCase() })} style={{ width: "100%", padding: "13px 14px", borderRadius: 12, border: `2px solid ${errors.nom ? "#ef4444" : "#e2e8f0"}`, fontSize: 14, outline: "none", boxSizing: "border-box" }} onFocus={e => e.target.style.borderColor = selectedPlan.couleur} onBlur={e => e.target.style.borderColor = errors.nom ? "#ef4444" : "#e2e8f0"} />
              {errors.nom && <div style={{ fontSize: 11, color: "#ef4444", marginTop: 4 }}>{errors.nom}</div>}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 24 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#374151", display: "block", marginBottom: 6 }}>Date d'expiration *</label>
                <input placeholder="MM/AA" value={card.exp} onChange={e => setCard({ ...card, exp: formatExp(e.target.value) })} style={{ width: "100%", padding: "13px 14px", borderRadius: 12, border: `2px solid ${errors.exp ? "#ef4444" : "#e2e8f0"}`, fontFamily: "monospace", fontSize: 14, outline: "none", boxSizing: "border-box" }} onFocus={e => e.target.style.borderColor = selectedPlan.couleur} onBlur={e => e.target.style.borderColor = errors.exp ? "#ef4444" : "#e2e8f0"} />
                {errors.exp && <div style={{ fontSize: 11, color: "#ef4444", marginTop: 4 }}>{errors.exp}</div>}
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#374151", display: "block", marginBottom: 6 }}>CVC *</label>
                <input placeholder="123" value={card.cvc} type="password" maxLength={4} onChange={e => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })} style={{ width: "100%", padding: "13px 14px", borderRadius: 12, border: `2px solid ${errors.cvc ? "#ef4444" : "#e2e8f0"}`, fontFamily: "monospace", fontSize: 14, outline: "none", boxSizing: "border-box" }} onFocus={e => e.target.style.borderColor = selectedPlan.couleur} onBlur={e => e.target.style.borderColor = errors.cvc ? "#ef4444" : "#e2e8f0"} />
                {errors.cvc && <div style={{ fontSize: 11, color: "#ef4444", marginTop: 4 }}>{errors.cvc}</div>}
              </div>
            </div>
            <button onClick={useTestCard} style={{ marginBottom: 16, padding: "8px 16px", fontSize: 12, background: "#f1f5f9", border: "none", borderRadius: 8, cursor: "pointer", color: "#64748b" }}>🧪 Utiliser une carte de test</button>
            {error && <div style={{ background: "#fef2f2", borderRadius: 10, padding: 10, marginBottom: 20, color: "#ef4444", fontSize: 12, textAlign: "center" }}>{error}</div>}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20, padding: "10px 14px", background: "#f0fdf4", borderRadius: 10, border: "1px solid #bbf7d0" }}>
              <Lock size={13} color="#d97820" />
              <span style={{ fontSize: 12, color: "#d97820", fontWeight: 600 }}>Paiement chiffré SSL 256-bit — Vos données sont sécurisées (simulation)</span>
            </div>
            <button onClick={handlePay} style={{ width: "100%", padding: "15px 20px", borderRadius: 13, background: selectedPlan.couleur, color: "#fff", border: "none", fontWeight: 800, fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, boxShadow: `0 4px 20px ${selectedPlan.couleur}44` }}>
              <Lock size={16} /> Payer {selectedPlan.prix} DT / mois
            </button>
          </div>
        )}

        {step === "processing" && (
          <div style={{ padding: "60px 40px", textAlign: "center" }}>
            <div style={{ width: 72, height: 72, borderRadius: "50%", border: `4px solid ${selectedPlan.couleur}33`, borderTop: `4px solid ${selectedPlan.couleur}`, margin: "0 auto 24px", animation: "spin 1s linear infinite" }} />
            <h3 style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", marginBottom: 8 }}>Traitement en cours...</h3>
            <p style={{ fontSize: 14, color: "#64748b" }}>Validation du paiement de {selectedPlan.prix} DT</p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {step === "success" && (
          <div style={{ padding: "50px 40px", textAlign: "center" }}>
            <div style={{ width: 72, height: 72, borderRadius: "50%", background: `${selectedPlan.couleur}18`, border: `3px solid ${selectedPlan.couleur}`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", animation: "popIn 0.4s cubic-bezier(0.175,0.885,0.32,1.275)" }}>
              <CheckCircle size={36} color={selectedPlan.couleur} />
            </div>
            <h3 style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginBottom: 8 }}>Paiement confirmé ! 🎉</h3>
            <p style={{ fontSize: 14, color: "#64748b", marginBottom: 6 }}>Plan <strong>{selectedPlan.name}</strong> activé avec succès</p>
            <p style={{ fontSize: 13, color: selectedPlan.couleur, fontWeight: 700 }}>{selectedPlan.offres === 999 ? "Offres illimitées débloquées" : `+${selectedPlan.offres} offres débloquées`}</p>
            <style>{`@keyframes popIn { from { transform: scale(0.5); opacity: 0; } to { transform: scale(1); opacity: 1; } }`}</style>
          </div>
        )}
      </div>
    </div>
  );
}