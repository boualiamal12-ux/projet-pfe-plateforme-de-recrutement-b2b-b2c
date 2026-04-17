// ============================================================
// EntrepriseAvatar.jsx — Avatar entreprise avec logo ou initiales
// ============================================================
import React, { useState, useEffect } from "react";
import { Building2 } from "lucide-react";
import { logoCache } from "./sharedStyles";

// IDs en cours de fetch — évite le double-fetch de React StrictMode
const pendingFetch = new Set();

/**
 * Hook logo.
 * @param {number|null} userId  — user.id de l'entreprise (pour le endpoint /logo/view)
 */
export function useEntrepriseLogo(userId) {
  const [logoUrl, setLogoUrl] = useState(() =>
    logoCache[userId] !== undefined ? logoCache[userId] : null
  );

  useEffect(() => {
    if (!userId) return;

    // Cache hit
    if (logoCache[userId] !== undefined) {
      setLogoUrl(logoCache[userId]);
      return;
    }

    // Fetch déjà en cours
    if (pendingFetch.has(userId)) return;
    pendingFetch.add(userId);

    // ✅ FIX: l'endpoint backend utilise userId (user.id), pas entreprise.id
    const url   = `http://localhost:8081/api/entreprises/${userId}/logo/view`;
    const token = localStorage.getItem("token");

    fetch(url, { headers: token ? { Authorization: token } : {} })
      .then(res => {
        if (res.ok) {
          logoCache[userId] = url;
          setLogoUrl(url);
        } else {
          logoCache[userId] = null;
          setLogoUrl(null);
        }
      })
      .catch(() => { logoCache[userId] = null; })
      .finally(() => { pendingFetch.delete(userId); });
  }, [userId]);

  return logoUrl;
}

/**
 * Avatar entreprise.
 *
 * Props:
 *  - entrepriseUserId : user.id de l'entreprise  → utilisé pour fetcher le logo
 *  - nomEntreprise    : fallback initiales si pas de logo
 *  - size             : taille px (défaut 42)
 */
export default function EntrepriseAvatar({ entrepriseUserId, nomEntreprise, size = 42 }) {
  const logoUrl = useEntrepriseLogo(entrepriseUserId);

  if (logoUrl) return (
    <img src={logoUrl} alt={nomEntreprise}
      style={{ width: size, height: size, borderRadius: "10px", objectFit: "cover", border: "1.5px solid #e2e8f0", flexShrink: 0 }} />
  );
  if (nomEntreprise) return (
    <div style={{ width: size, height: size, borderRadius: "10px", background: "linear-gradient(135deg, #26c1c9, #0891b2)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: size * 0.38, fontWeight: 800, flexShrink: 0 }}>
      {nomEntreprise[0].toUpperCase()}
    </div>
  );
  return (
    <div style={{ width: size, height: size, borderRadius: "10px", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <Building2 size={size * 0.42} color="#94a3b8" />
    </div>
  );
}