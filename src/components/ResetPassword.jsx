// src/components/ResetPassword.jsx
import React, { useState } from "react";
import { toast } from "react-toastify";
import { Lock, Eye, EyeOff, ShieldCheck, CheckCircle2, ArrowLeft } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useApp } from "../context/AppContext";
import { useSearchParams } from "react-router-dom";
import LanguageSwitcher from "./LanguageSwitcher";
import api from "../api/axiosConfig";


function getStrength(pw) {
  if (!pw) return null;
  let score = 0;
  if (pw.length >= 8)           score++;
  if (/[A-Z]/.test(pw))        score++;
  if (/[0-9]/.test(pw))        score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: "Faible", color: "#f87171", pct: "25%" };
  if (score === 2) return { label: "Moyen",  color: "#fbbf24", pct: "50%" };
  if (score === 3) return { label: "Bon",    color: "#22d3ee", pct: "75%" };
  return              { label: "Fort",    color: "#26c1c9", pct: "100%" };
}

export default function ResetPassword({ goLogin }) {
  const { t } = useLanguage();
  const { platformName } = useApp();
  // ✅ useSearchParams au lieu de window.location.search (compatible React Router)
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [showPwd,  setShowPwd]  = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [done,     setDone]     = useState(false);

  const reqs = [
    { ok: password.length >= 8,                          label: t("reset.req1") },
    { ok: /[A-Z]/.test(password),                        label: t("reset.req2") },
    { ok: /[0-9]/.test(password),                        label: t("reset.req3") },
    { ok: password === confirm && confirm !== "",         label: t("reset.req4") },
  ];
  const allOk    = reqs.every(r => r.ok);
  const strength = getStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!allOk) return;
    if (!token) { toast.error(t("reset.invalid")); return; }
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      setDone(true);
      toast.success(t("reset.success"));
      setTimeout(() => goLogin(), 3500);
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
<div className="rp-root">
        <div className="rp-lang"><LanguageSwitcher variant="dark" /></div>

        <div className="rp-card">
          <div className="rp-brand">
            <div className="rp-brand-icon">{platformName[0]}</div>
            <span className="rp-brand-name">{platformName}</span>
          </div>

          {done ? (
            <div className="rp-success-card">
              <div className="rp-success-icon"><CheckCircle2 size={32} /></div>
              <h2 className="rp-title">{t("reset.doneTitle")}</h2>
              <p className="rp-subtitle">{t("reset.doneDesc")}</p>
              <div className="rp-spinner" style={{ margin: "0 auto", color: "#26c1c9" }} />
            </div>
          ) : (
            <>
              <h2 className="rp-title">{t("reset.title")}</h2>
              <p className="rp-subtitle">{t("reset.subtitle")}</p>

              <form onSubmit={handleSubmit}>
                <div className="rp-field">
                  <label className="rp-label">{t("reset.newPwd")}</label>
                  <div className="rp-input-wrap">
                    <Lock className="rp-input-icon" size={18} />
                    <input type={showPwd ? "text" : "password"} className="rp-input"
                      placeholder="••••••••" value={password}
                      onChange={e => setPassword(e.target.value)} required />
                    <button type="button" className="rp-eye-btn" onClick={() => setShowPwd(v => !v)}>
                      {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {strength && (
                    <div className="rp-strength-wrap">
                      <div className="rp-strength-track">
                        <div className="rp-strength-fill"
                          style={{ width: strength.pct, background: strength.color }} />
                      </div>
                      <span className="rp-strength-label" style={{ color: strength.color }}>
                        {strength.label}
                      </span>
                    </div>
                  )}
                </div>

                <div className="rp-field">
                  <label className="rp-label">{t("reset.confirmPwd")}</label>
                  <div className="rp-input-wrap">
                    <Lock className="rp-input-icon" size={18} />
                    <input type={showPwd ? "text" : "password"} className="rp-input"
                      placeholder="••••••••" value={confirm}
                      onChange={e => setConfirm(e.target.value)} required />
                  </div>
                </div>

                <div className="rp-reqs">
                  {reqs.map((r, i) => (
                    <div key={i} className="rp-req" style={{ color: r.ok ? "#059669" : "#94a3b8" }}>
                      <CheckCircle2 size={14} style={{ opacity: r.ok ? 1 : 0.3 }} /> {r.label}
                    </div>
                  ))}
                </div>

                <button type="submit" className={`rp-btn ${allOk ? "ready" : ""}`}
                  disabled={loading || !allOk}>
                  {loading ? <div className="rp-spinner" /> : t("reset.submit")}
                </button>
              </form>
            </>
          )}

          {!done && (
            <button className="rp-back" onClick={goLogin}>
              <ArrowLeft size={16} /> {t("reset.back")}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
