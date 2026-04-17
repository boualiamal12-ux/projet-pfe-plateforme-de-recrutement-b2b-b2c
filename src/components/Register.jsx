// src/components/Register.jsx
import React, { useState } from "react";
import { toast } from "react-toastify";
import { User, Building2, Mail, Lock, MapPin, ArrowRight, Briefcase,
         Sparkles, CheckCircle2, Globe, Users, ArrowLeft, Eye, EyeOff } from "lucide-react";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { useLanguage } from "../context/LanguageContext";
import { useApp } from "../context/AppContext";
import LanguageSwitcher from "./LanguageSwitcher";
import { useNavigate } from "react-router-dom";
import api from "../api/axiosConfig";


function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 8)           score++;
  if (/[A-Z]/.test(pw))        score++;
  if (/[0-9]/.test(pw))        score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const levels = [
    { label: "",       color: "" },
    { label: "Faible", color: "#ef4444" },
    { label: "Moyen",  color: "#f59e0b" },
    { label: "Bon",    color: "#F28C28" },
    { label: "Fort",   color: "#d97820" },
  ];
  return { score, ...levels[score] };
}

// ── Barre de force du mot de passe (composant réutilisable) ──
function PasswordStrength({ password }) {
  const pw = getPasswordStrength(password);
  if (!password) return null;
  return (
    <div className="pw-strength">
      <div className="pw-strength-bar">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="pw-strength-seg"
            style={{ background: i <= pw.score ? pw.color : "#f1f5f9" }} />
        ))}
      </div>
      <span className="pw-strength-label" style={{ color: pw.color }}>{pw.label}</span>
    </div>
  );
}

function Register({ goLogin }) {
  const { t, lang } = useLanguage();
  const { platformName } = useApp();
  const navigate = useNavigate();

  const [role,             setRole]            = useState("CANDIDAT");
  const [formData,         setFormData]        = useState({});
  const [phone,            setPhone]           = useState("");
  const [loading,          setLoading]         = useState(false);
  const [emailSent,        setEmailSent]       = useState(false);
  const [registeredEmail,  setRegisteredEmail] = useState("");
  const [showPw,           setShowPw]          = useState(false);
  const [showConfirm,      setShowConfirm]     = useState(false);

  const handleChange = (e) =>
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const switchRole = (newRole) => {
    setRole(newRole);
    setFormData({});
    setPhone("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      toast.error(t("register.passwordMismatch"));
      return;
    }
    setLoading(true);
    try {
      await api.post("/auth/register", {
        ...formData,
        telephone: phone,
        role: role.toUpperCase(),
        langue: lang, // ← envoyer la langue sélectionnée à l'inscription
      });
      setRegisteredEmail(formData.email);
      setEmailSent(true);
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur d'inscription");
    } finally {
      setLoading(false);
    }
  };

  const benefits = role === "CANDIDAT"
    ? [t("register.benefit_c1"), t("register.benefit_c2"), t("register.benefit_c3")]
    : [t("register.benefit_e1"), t("register.benefit_e2"), t("register.benefit_e3")];

  // ── rendu inline stable (pas de composant séparé pour éviter le re-mount) ──
  const renderPasswordFields = () => (
    <>
      <div className="reg-field">
        <label>{t("register.password")}</label>
        <div className="reg-input-wrap">
          <Lock className="reg-field-icon" size={18} />
          <input
            key="pw-input"
            className="reg-input with-eye"
            name="password"
            type={showPw ? "text" : "password"}
            placeholder="••••••••"
            value={formData.password || ""}
            onChange={handleChange}
            required
            autoComplete="new-password"
          />
          <button type="button" className="reg-eye-btn" onClick={() => setShowPw(v => !v)}>
            {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
      <div className="reg-field">
        <label>{t("register.confirm")}</label>
        <div className="reg-input-wrap">
          <Lock className="reg-field-icon" size={18} />
          <input
            key="confirm-input"
            className="reg-input with-eye"
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            placeholder="••••••••"
            value={formData.confirmPassword || ""}
            onChange={handleChange}
            required
            autoComplete="new-password"
          />
          <button type="button" className="reg-eye-btn" onClick={() => setShowConfirm(v => !v)}>
            {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
      <PasswordStrength password={formData.password} />
    </>
  );

  return (
    <>
<div className="reg-root">

        {/* ── Panneau gauche ── */}
        <div className="reg-left">
          <div className="reg-left-content">
            <div className="reg-brand" onClick={() => navigate("/")}>
              <div className="reg-brand-icon">{platformName[0]}</div>
              <span className="reg-brand-name">{platformName}</span>
            </div>
            <div className="reg-hero">
              <div className="reg-tag">
                <Sparkles size={14} />
                {role === "CANDIDAT" ? t("register.tag_candidat") : t("register.tag_entreprise")}
              </div>
              <h1 className="reg-title">
                {t("register.heroTitle")} <span>{t("register.heroTitle2")}</span> {t("register.heroTitle3")}
              </h1>
              <div className="reg-benefits">
                {benefits.map((b, i) => (
                  <div className="reg-benefit" key={i}><CheckCircle2 size={18} /> {b}</div>
                ))}
              </div>
            </div>
            <p style={{ color: "rgba(255,255,255,0.3)", fontSize: "12px" }}>{t("register.rgpd")}</p>
          </div>
        </div>

        {/* ── Panneau droit ── */}
        <div className="reg-right">
          <button className="reg-back-btn" onClick={() => navigate("/")}>
            <ArrowLeft size={16} /> Accueil
          </button>
          <div className="reg-lang-top"><LanguageSwitcher variant="light" /></div>

          <div className="reg-card">
            <div className="reg-card-head">
              <h2 className="reg-card-title">{t("register.title")}</h2>
              <p style={{ color: "#94a3b8", fontSize: "14px" }}>{t("register.subtitle")}</p>
            </div>

            {/* ── Confirmation email envoyé ── */}
            {emailSent ? (
              <div className="reg-email-banner">
                <div className="reg-email-banner-icon"><Mail size={20} /></div>
                <div className="reg-email-banner-body">
                  <div className="reg-email-banner-title">
                    {role === "ENTREPRISE" ? "Vérifiez votre email 📧" : "Activez votre compte 📧"}
                  </div>
                  <div className="reg-email-banner-text">
                    Un lien a été envoyé à <strong>{registeredEmail}</strong>.<br />
                    {role === "ENTREPRISE"
                      ? "Après vérification, votre compte sera examiné par notre équipe."
                      : "Cliquez sur le lien pour activer votre compte."}
                  </div>
                  <span className="reg-email-banner-link" onClick={goLogin}>
                    Déjà vérifié ? Se connecter →
                  </span>
                </div>
              </div>
            ) : (
              <>
                {/* ── Onglets Candidat / Entreprise ── */}
                <div className="reg-tabs">
                  <button type="button" className={`reg-tab ${role === "CANDIDAT" ? "active" : ""}`}
                    onClick={() => switchRole("CANDIDAT")}>
                    <User size={16} /> {t("register.tabCandidat")}
                  </button>
                  <button type="button" className={`reg-tab ${role === "ENTREPRISE" ? "active" : ""}`}
                    onClick={() => switchRole("ENTREPRISE")}>
                    <Building2 size={16} /> {t("register.tabEntreprise")}
                  </button>
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="reg-grid">

                    {/* ════════ FORMULAIRE CANDIDAT ════════ */}
                    {role === "CANDIDAT" ? (
                      <>
                        <div className="reg-field">
                          <label>{t("register.nom")}</label>
                          <div className="reg-input-wrap"><User className="reg-field-icon" size={18} />
                            <input className="reg-input" name="nom" placeholder={t("register.nom")} onChange={handleChange} required />
                          </div>
                        </div>
                        <div className="reg-field">
                          <label>{t("register.prenom")}</label>
                          <div className="reg-input-wrap"><User className="reg-field-icon" size={18} />
                            <input className="reg-input" name="prenom" placeholder={t("register.prenom")} onChange={handleChange} required />
                          </div>
                        </div>
                        <div className="reg-field full">
                          <label>{t("register.email")}</label>
                          <div className="reg-input-wrap"><Mail className="reg-field-icon" size={18} />
                            <input className="reg-input" name="email" type="email" placeholder="email@exemple.tn" onChange={handleChange} required autoComplete="email" />
                          </div>
                        </div>
                        <div className="reg-field">
                          <label>{t("register.ville")}</label>
                          <div className="reg-input-wrap"><MapPin className="reg-field-icon" size={18} />
                            <input className="reg-input" name="ville" placeholder="Tunis" onChange={handleChange} required />
                          </div>
                        </div>
                        <div className="reg-field">
                          <label>Nationalité</label>
                          <div className="reg-input-wrap"><Globe className="reg-field-icon" size={18} />
                            <input className="reg-input" name="nationalite" placeholder="ex: Tunisienne" onChange={handleChange} />
                          </div>
                        </div>
                        <div className="reg-field full">
                          <label>{t("register.phone")}</label>
                          <PhoneInput country="tn" value={phone} onChange={setPhone} />
                        </div>
                        <div className="reg-field full">
                          <label>LinkedIn (optionnel)</label>
                          <div className="reg-input-wrap"><Globe className="reg-field-icon" size={18} />
                            <input className="reg-input" name="linkedin" placeholder="https://linkedin.com/in/..." onChange={handleChange} />
                          </div>
                        </div>
                        {renderPasswordFields()}
                      </>
                    ) : (
                      /* ════════ FORMULAIRE ENTREPRISE ════════ */
                      <>
                        <div className="reg-section-label">Identité de l'entreprise</div>
                        <div className="reg-field">
                          <label>{t("register.nomEntreprise")}</label>
                          <div className="reg-input-wrap"><Building2 className="reg-field-icon" size={18} />
                            <input className="reg-input" name="nomEntreprise" placeholder="ex: Orange Tunisie" onChange={handleChange} required />
                          </div>
                        </div>
                        <div className="reg-field">
                          <label>Secteur d'activité</label>
                          <div className="reg-input-wrap"><Briefcase className="reg-field-icon" size={18} />
                            <input className="reg-input" name="secteur" placeholder="IT, Finance, Santé..." onChange={handleChange} required />
                          </div>
                        </div>
                        <div className="reg-field">
                          <label>Taille de l'entreprise</label>
                          <div className="reg-input-wrap"><Users className="reg-field-icon" size={18} />
                            <select className="reg-select" name="taille" onChange={handleChange} required>
                              <option value="">Nombre d'employés</option>
                              <option value="1-10">1 – 10</option>
                              <option value="11-50">11 – 50</option>
                              <option value="51-200">51 – 200</option>
                              <option value="201-500">201 – 500</option>
                              <option value="500+">500+</option>
                            </select>
                          </div>
                        </div>
                        <div className="reg-field">
                          <label>Pays</label>
                          <div className="reg-input-wrap"><Globe className="reg-field-icon" size={18} />
                            <input className="reg-input" name="pays" placeholder="ex: Tunisie" onChange={handleChange} required />
                          </div>
                        </div>
                        <div className="reg-field">
                          <label>Ville</label>
                          <div className="reg-input-wrap"><MapPin className="reg-field-icon" size={18} />
                            <input className="reg-input" name="ville" placeholder="ex: Tunis" onChange={handleChange} required />
                          </div>
                        </div>
                        <div className="reg-field">
                          <label>Site web</label>
                          <div className="reg-input-wrap"><Globe className="reg-field-icon" size={18} />
                            <input className="reg-input" name="siteWeb" placeholder="https://entreprise.tn" onChange={handleChange} />
                          </div>
                        </div>
                        <div className="reg-field full">
                          <label>Description de l'entreprise</label>
                          <textarea className="reg-textarea" name="description" rows="3"
                            placeholder="Décrivez votre entreprise en quelques mots..." onChange={handleChange} />
                        </div>
                        <div className="reg-section-label">Contact</div>
                        <div className="reg-field full">
                          <label>Email professionnel</label>
                          <div className="reg-input-wrap"><Mail className="reg-field-icon" size={18} />
                            <input className="reg-input" name="email" type="email" placeholder="contact@entreprise.tn" onChange={handleChange} required autoComplete="email" />
                          </div>
                        </div>
                        <div className="reg-field full">
                          <label>Téléphone</label>
                          <PhoneInput country="tn" value={phone} onChange={setPhone} />
                        </div>
                        <div className="reg-section-label">Sécurité</div>
                        {renderPasswordFields()}
                      </>
                    )}

                    <button type="submit" className="reg-btn" disabled={loading}>
                      {loading
                        ? <div className="reg-spin" />
                        : <>{t("register.submit")} <ArrowRight size={18} /></>
                      }
                    </button>
                  </div>
                </form>
              </>
            )}

            <div className="reg-footer">
              {t("register.hasAccount")}
              <span className="reg-footer-link" onClick={goLogin}>{t("register.goLogin")}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Register;
