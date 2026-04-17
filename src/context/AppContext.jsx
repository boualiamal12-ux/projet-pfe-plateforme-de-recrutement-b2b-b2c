// src/context/AppContext.jsx
import React, { createContext, useContext, useState, useEffect } from "react";
import api from "../api/axiosConfig";

const AppContext = createContext(null);

const DEFAULT_NAME = "RecruitPro";
const STORAGE_KEY  = "recruitpro_platform_name";

export function AppProvider({ children }) {
  const [platformName, setPlatformName] = useState(
    () => localStorage.getItem(STORAGE_KEY) || DEFAULT_NAME
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (token) {
      // Utilisateur connecté → récupère le vrai nom depuis l'API privée
      api.get("/admin/parametres")
        .then(res => {
          const params = Array.isArray(res.data) ? res.data : [];
          const nomP = params.find(p => p.cle === "NOM_PLATEFORME");
          if (nomP?.valeur) {
            setPlatformName(nomP.valeur);
            localStorage.setItem(STORAGE_KEY, nomP.valeur);
          }
        })
        .catch(() => {
          // Silencieux — on garde le nom cached
        })
        .finally(() => setLoading(false));
    } else {
      // Pas de token (page publique) → on utilise le nom cached ou le défaut
      // On évite l'appel /api/public/platform-name qui retourne 401
      setLoading(false);
    }
  }, []);

  const updatePlatformName = (name) => {
    if (!name) return;
    setPlatformName(name);
    localStorage.setItem(STORAGE_KEY, name);
  };

  return (
    <AppContext.Provider value={{ platformName, loading, updatePlatformName }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}