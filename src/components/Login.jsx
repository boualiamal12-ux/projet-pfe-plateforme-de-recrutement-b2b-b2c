// src/components/Login.jsx
import React, { useState } from "react";
import { toast } from "react-toastify";
import { Mail, Lock, ArrowRight, Sparkles, ShieldCheck, ArrowLeft, Clock } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useApp } from "../context/AppContext";
import LanguageSwitcher from "./LanguageSwitcher";
import { useNavigate } from "react-router-dom";
import api from "../api/axiosConfig";

// ── Styles injectés (inchangés, on garde le design existant) ──

function Login({ goRegister, onLoginSuccess, goForgot }) {
  const { t, applyLangFromDB } = useLanguage();
  const { platformName } = useApp();
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  // ── Bloc entreprise en attente de validation admin ──
  const [pendingEntreprise, setPendingEntreprise] = useState(false);

  const handleChange = (e) =>
    setCredentials(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", credentials);

      // ── Bloc validation entreprise ──
      // Si le compte entreprise n'est pas encore validé par l'admin, on bloque l'accès
      if (data.role === "ENTREPRISE" && data.validated === false) {
        setLoading(false);
        setPendingEntreprise(true);
        return;
      }

      // 1. Persister token + identité dans localStorage
      localStorage.setItem("token", data.token);
      localStorage.setItem("role",  data.role);
      localStorage.setItem("user",  JSON.stringify({
        id:    data.id,
        email: data.email,
        role:  data.role,
      }));

      // 2. Appliquer la langue DB sans re-sauvegarder (déjà en DB)
      if (data.langue) applyLangFromDB(data.langue);

      toast.success(t("login.success"));
      onLoginSuccess(data.role);

    } catch (err) {
      toast.error(err.response?.data?.message || t("login.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="auth-root">
        {/* Panneau gauche */}
        <div className="auth-left">
          <div className="left-content">
            <div className="brand" onClick={() => navigate("/")}>
              <div className="brand-icon">{platformName[0]}</div>
              <span className="brand-name">{platformName}</span>
            </div>
            <div className="hero-block">
              <div className="hero-tag"><Sparkles size={14} /> {t("login.tag")}</div>
              <h1 className="hero-title">
                {t("login.heroTitle")} <span>{t("login.heroTitle2")}</span>
              </h1>
              <p className="hero-desc">{t("login.heroDesc")}</p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "rgba(255,255,255,0.3)", fontSize: "12px" }}>
              <ShieldCheck size={14} /> {t("login.ssl")}
            </div>
          </div>
        </div>

        {/* Panneau droit */}
        <div className="auth-right">
          <button className="back-btn" onClick={() => navigate("/")}>
            <ArrowLeft size={16} /> Accueil
          </button>
          <div className="lang-topright">
            <LanguageSwitcher variant="light" />
          </div>

          <div className="auth-card">
            <div className="card-header">
              <h2 className="card-title">{t("login.title")}</h2>
              <p style={{ color: "#94a3b8", fontSize: "14px", marginTop: "5px" }}>
                {t("login.subtitle")}
              </p>
            </div>

            {/* ══════════════════════════════════════════════════════
                BLOC ENTREPRISE EN ATTENTE DE VALIDATION
                Affiché quand validated === false dans la réponse login
            ══════════════════════════════════════════════════════ */}
            {pendingEntreprise ? (
              <div style={{
                background: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)",
                border: "2px solid #fcd34d",
                borderRadius: 16,
                padding: "32px 24px",
                textAlign: "center",
              }}>
                <div style={{ fontSize: 52, marginBottom: 12 }}>⏳</div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 12 }}>
                  <Clock size={18} color="#d97706" />
                  <span style={{ fontWeight: 800, fontSize: 16, color: "#92400e" }}>
                    Compte en attente de validation
                  </span>
                </div>
                <p style={{ color: "#78350f", fontSize: 13, lineHeight: 1.8, marginBottom: 24 }}>
                  Votre compte entreprise a bien été créé.<br />
                  Un administrateur doit valider votre inscription<br />
                  avant que vous puissiez accéder à la plateforme.<br />
                  <strong>Vous serez notifié par email dès l'activation.</strong>
                </p>
                <button
                  onClick={() => setPendingEntreprise(false)}
                  style={{
                    padding: "10px 22px", borderRadius: 10,
                    border: "2px solid #fcd34d", background: "#fff",
                    cursor: "pointer", fontWeight: 700, fontSize: 13,
                    color: "#92400e", fontFamily: "inherit",
                  }}
                >
                  ← Retour à la connexion
                </button>
              </div>
            ) : (
              <>
                <form onSubmit={handleSubmit}>
                  <div className="form-field">
                    <div className="field-label">{t("login.email")}</div>
                    <div className="field-input-wrap">
                      <Mail className="field-icon" size={18} />
                      <input
                        className="field-input"
                        name="email"
                        type="email"
                        placeholder="nom@exemple.tn"
                        value={credentials.email}
                        onChange={handleChange}
                        required
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <div className="field-label">
                      <span>{t("login.password")}</span>
                      <span className="forgot-link" onClick={goForgot}>
                        {t("login.forgot")}
                      </span>
                    </div>
                    <div className="field-input-wrap">
                      <Lock className="field-icon" size={18} />
                      <input
                        className="field-input"
                        name="password"
                        type="password"
                        placeholder="••••••••"
                        value={credentials.password}
                        onChange={handleChange}
                        required
                        autoComplete="current-password"
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn-login" disabled={loading}>
                    {loading
                      ? <div className="spin" />
                      : <>{t("login.submit")} <ArrowRight size={18} /></>
                    }
                  </button>
                </form>

                <div className="card-footer">
                  {t("login.noAccount")}
                  <span className="card-footer-link" onClick={goRegister}>
                    {t("login.createAccount")}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default Login;
