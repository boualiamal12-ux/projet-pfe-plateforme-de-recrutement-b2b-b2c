// src/components/ForgotPassword.jsx
import React, { useState } from "react";
import { toast } from "react-toastify";
import { Mail, ArrowRight, ShieldCheck, ArrowLeft } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useApp } from "../context/AppContext";
import LanguageSwitcher from "./LanguageSwitcher";
import { useNavigate } from "react-router-dom";
import api from "../api/axiosConfig";


export default function ForgotPassword({ goLogin }) {
  const { t } = useLanguage();
  const { platformName } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
      toast.success(t("forgot.sent"));
      setTimeout(() => goLogin(), 5000);
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur lors de l'envoi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
<div className="fp-root">
        <button className="fp-back-btn" onClick={() => navigate("/")}>
          <ArrowLeft size={14} /> Accueil
        </button>
        <div className="fp-lang"><LanguageSwitcher variant="dark" /></div>

        <div className="fp-card">
          <div className="fp-brand" onClick={() => navigate("/")}>
            <div className="fp-brand-icon"><ShieldCheck size={20} /></div>
            <span className="fp-brand-name">{platformName}</span>
          </div>

          <h2 className="fp-title">{t("forgot.title")}</h2>
          <p className="fp-subtitle">{t("forgot.subtitle")}</p>

          {sent ? (
            <div className="fp-success">
              <div className="fp-success-icon">✉️</div>
              <p className="fp-success-title">{t("forgot.successTitle")}</p>
              <p className="fp-success-text">
                {t("forgot.successText")} <strong>{email}</strong>.
              </p>
              <div className="fp-progress-wrap"><div className="fp-progress-bar" /></div>
            </div>
          ) : (
            <>
              <div className="fp-hint">
                <span style={{ fontSize: 18 }}>✨</span>
                <p>{t("forgot.hint")}</p>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="fp-field">
                  <Mail className="fp-field-icon" size={18} />
                  <input className="fp-input" type="email" placeholder={t("forgot.email")}
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    required disabled={loading} autoComplete="email" />
                </div>
                <button type="submit" className="fp-btn" disabled={loading}>
                  {loading
                    ? <div className="fp-spinner" />
                    : <>{t("forgot.submit")} <ArrowRight size={18} /></>
                  }
                </button>
              </form>
            </>
          )}

          <button className="fp-back" onClick={goLogin}>
            <ArrowLeft size={15} /> {t("forgot.back")}
          </button>
        </div>
      </div>
    </>
  );
}
