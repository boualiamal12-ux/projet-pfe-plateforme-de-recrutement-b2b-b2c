// src/components/VerifyEmail.jsx
import React, { useEffect, useState, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { CheckCircle, XCircle, Loader, Clock, Sparkles } from "lucide-react";
import api from "../api/axiosConfig";
import { useApp } from "../context/AppContext";


const LEFT_CONTENT = {
  loading: {
    tag:   "Activation en cours",
    title: <>Vérification de <span>votre email</span>...</>,
    sub:   "Nous vérifions votre lien d'activation. Cela ne prend que quelques secondes.",
  },
  success: {
    tag:   "Compte activé ✅",
    title: <>Votre compte est <span>prêt !</span></>,
    sub:   `Votre email a été vérifié avec succès. Vous pouvez maintenant accéder à toutes les fonctionnalités de la plateforme.`,
  },
  success_entreprise: {
    tag:   "Email vérifié ✅",
    title: <>En attente de <span>validation</span>.</>,
    sub:   "Votre email a été confirmé. Notre équipe va examiner votre dossier et vous notifier par email dès approbation.",
  },
  error: {
    tag:   "Lien invalide ❌",
    title: <>Ce lien est <span>expiré</span> ou invalide.</>,
    sub:   "Le lien d'activation a expiré ou a déjà été utilisé. Inscrivez-vous à nouveau pour recevoir un nouveau lien.",
  },
};

export default function VerifyEmail() {
  const { platformName } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status,  setStatus]  = useState("loading");
  const [message, setMessage] = useState("");
  // useRef pour éviter un double-appel en StrictMode React
  const hasCalled = useRef(false);

  useEffect(() => {
    const token = searchParams.get("token");

    if (!token) {
      setStatus("error");
      setMessage("Le jeton de vérification est manquant.");
      return;
    }

    if (hasCalled.current) return;
    hasCalled.current = true;

    api.get(`/auth/verify-email?token=${token}`)
      .then(res => {
        setStatus(res.data.role === "ENTREPRISE" ? "success_entreprise" : "success");
      })
      .catch(err => {
        setStatus("error");
        setMessage(err.response?.data?.error || "Le lien est invalide ou a expiré.");
      });
  }, [searchParams]);

  const left = LEFT_CONTENT[status] || LEFT_CONTENT.loading;

  return (
    <>
<div className="ve-root">

        {/* ── Panneau gauche ── */}
        <div className="ve-left">
          <div className="ve-left-content">
            <div className="ve-brand">
              <div className="ve-brand-icon">{platformName[0]}</div>
              <span className="ve-brand-name">{platformName}</span>
            </div>
            <div className="ve-tag"><Sparkles size={14} /> {left.tag}</div>
            <h1 className="ve-left-title">{left.title}</h1>
            <p className="ve-left-sub">{left.sub}</p>
          </div>
        </div>

        {/* ── Panneau droit ── */}
        <div className="ve-right">
          <div className="ve-card">

            {status === "loading" && (
              <>
                <div className="ve-icon-wrap">
                  <Loader size={56} color="#26c1c9" className="spin" />
                </div>
                <h2 className="ve-title">Vérification en cours...</h2>
                <p className="ve-sub">Nous activons votre compte, veuillez patienter.</p>
              </>
            )}

            {status === "success" && (
              <>
                <div className="ve-icon-wrap">
                  <CheckCircle size={60} color="#F28C28" />
                </div>
                <h2 className="ve-title">Compte activé ! ✅</h2>
                <p className="ve-sub">
                  Votre email a été vérifié avec succès.<br />
                  Vous faites maintenant partie de {platformName}.
                </p>
                <button onClick={() => navigate("/login")} className="ve-btn ve-btn-success">
                  Se connecter →
                </button>
              </>
            )}

            {status === "success_entreprise" && (
              <>
                <div className="ve-icon-wrap">
                  <Clock size={60} color="#26c1c9" />
                </div>
                <div className="ve-pending-badge">
                  <Sparkles size={12} /> En attente de validation
                </div>
                <h2 className="ve-title">Email vérifié ! ✅</h2>
                <p className="ve-sub">
                  Votre email a été confirmé avec succès.<br /><br />
                  Votre compte entreprise est en cours d'examen
                  par notre équipe. Vous recevrez un email
                  dès que votre compte sera approuvé. ⏳
                </p>
                <button onClick={() => navigate("/")} className="ve-btn ve-btn-pending">
                  Retour à l'accueil
                </button>
              </>
            )}

            {status === "error" && (
              <>
                <div className="ve-icon-wrap">
                  <XCircle size={60} color="#e11d48" />
                </div>
                <h2 className="ve-title">Échec de l'activation ❌</h2>
                <p className="ve-sub">{message}</p>
                <button onClick={() => navigate("/register")} className="ve-btn ve-btn-error">
                  Retour à l'inscription
                </button>
              </>
            )}

          </div>
        </div>
      </div>
    </>
  );
}
