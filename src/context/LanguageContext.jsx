// src/context/LanguageContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { detectBrowserLang, LANGUAGES, t as translate } from "../i18n/translations";
import api from "../api/axiosConfig";

const LanguageContext = createContext(null);

// ── Helpers localStorage ──
const getStoredUser = () => {
  try { return JSON.parse(localStorage.getItem("user") || "{}"); }
  catch { return {}; }
};

const getInitialLang = () => {
  const saved = localStorage.getItem("recruitpro_lang");
  if (saved && LANGUAGES.find(l => l.code === saved)) return saved;
  return detectBrowserLang();
};

// ── Provider ──
export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(getInitialLang);

  // Appliquer direction HTML à chaque changement de langue
  useEffect(() => {
    const current = LANGUAGES.find(l => l.code === lang);
    document.documentElement.dir  = current?.dir || "ltr";
    document.documentElement.lang = lang;
  }, [lang]);

  /**
   * Synchroniser la langue depuis la DB au montage (si user connecté).
   * Priorité : DB > localStorage > navigateur
   */
  useEffect(() => {
    const user = getStoredUser();
    if (!user?.id) return;

    // Ne pas appeler l'API si aucun token n'est présent (page publique / non connecté)
    const token = localStorage.getItem("token");
    if (!token) return;

    api.get(`/utilisateurs/${user.id}/langue`)
      .then(res => {
        const langueDB = res.data?.langue;
        if (langueDB && LANGUAGES.find(l => l.code === langueDB)) {
          setLang(langueDB);
          localStorage.setItem("recruitpro_lang", langueDB);
        }
      })
      .catch(() => {}); // silencieux si non connecté ou erreur réseau
  }, []);

  /**
   * Changer la langue :
   * 1. Application immédiate (UX réactive)
   * 2. Persistance localStorage
   * 3. Persistance DB si user connecté
   */
  const changeLang = useCallback(async (code) => {
    if (!LANGUAGES.find(l => l.code === code)) return;

    setLang(code);
    localStorage.setItem("recruitpro_lang", code);

    const user = getStoredUser();
    if (user?.id) {
      try {
        await api.put(`/utilisateurs/${user.id}/langue`, { langue: code });
      } catch (err) {
        console.warn("⚠️ Erreur sauvegarde langue en DB :", err.message);
        // On conserve le changement local même si DB échoue
      }
    }
  }, []);

  /**
   * Appliquer une langue venant de la DB sans la re-sauvegarder
   * (utilisé après login pour éviter un double appel API inutile).
   */
  const applyLangFromDB = useCallback((code) => {
    if (!code || !LANGUAGES.find(l => l.code === code)) return;
    setLang(code);
    localStorage.setItem("recruitpro_lang", code);
  }, []);

  const t = useCallback((keyPath, vars = {}) => translate(keyPath, lang, vars), [lang]);

  return (
    <LanguageContext.Provider value={{ lang, changeLang, applyLangFromDB, t, LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside <LanguageProvider>");
  return ctx;
}
