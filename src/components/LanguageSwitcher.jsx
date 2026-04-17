// src/components/LanguageSwitcher.jsx
import React, { useState, useRef, useEffect } from "react";
import { useLanguage } from "../context/LanguageContext";
import { Globe, ChevronDown } from "lucide-react";


export default function LanguageSwitcher({ variant = "dark" }) {
  const { lang, changeLang, LANGUAGES } = useLanguage();
  const [open, setOpen]     = useState(false);
  const [saving, setSaving] = useState(false);
  const ref     = useRef(null);
  const current = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  // ── Fermer au clic extérieur ──
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // ── Changer langue + sauvegarder en DB via le context ──
  const handleChange = async (code) => {
    setOpen(false);
    if (code === lang) return;
    setSaving(true);
    await changeLang(code); // → LanguageContext fait le PUT /api/utilisateurs/{id}/langue
    setSaving(false);
  };

  return (
    <>
<div className="lang-switcher" ref={ref}>
        <button className={`lang-btn ${variant}`} onClick={() => setOpen((o) => !o)}>
          <Globe size={14} />
          <span style={{ fontSize: 16 }}>{current.flag}</span>
          <span style={{ letterSpacing: "0.5px", textTransform: "uppercase" }}>{current.code}</span>
          {/* ── Dot de sauvegarde ── */}
          {saving && (
            <span style={{
              width: 7, height: 7, borderRadius: "50%",
              background: "#26c1c9",
              animation: "ls-pulse 1s infinite",
              display: "inline-block",
            }} />
          )}
          <ChevronDown size={13} className={`lang-chevron ${open ? "open" : ""}`} />
        </button>

        {open && (
          <div className="lang-dropdown">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                className={`lang-option ${lang === l.code ? "active" : ""}`}
                onClick={() => handleChange(l.code)}
              >
                <span style={{ fontSize: 18 }}>{l.flag}</span>
                <span>{l.label}</span>
                {lang === l.code && <span className="lang-check">✓</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}