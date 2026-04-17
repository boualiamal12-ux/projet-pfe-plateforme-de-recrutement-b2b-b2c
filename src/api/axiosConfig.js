// src/api/axiosConfig.js
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8081/api",
  timeout: 30000,
});

// ── Injecter le token + X-User-Id à chaque requête ──
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      // ✅ FIX BUG 1 : vérifier expiry avec le format custom (pas JWT standard)
      if (isTokenExpired(token)) {
        handleTokenExpiry();
        return Promise.reject(new Error("Token expiré. Veuillez vous reconnecter."));
      }
      config.headers.Authorization = token.startsWith("Bearer ") ? token : `Bearer ${token}`;
    }

    // ✅ FIX BUG 2 : injecter X-User-Id depuis localStorage (requis par le backend)
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      if (user?.id) {
        config.headers["X-User-Id"] = user.id;
      }
    } catch { }

    return config;
  },
  (error) => Promise.reject(error)
);

// ── Intercepter les 401/403 ──
// Certains endpoints peuvent retourner 403 sans que ce soit une expiration de session
const NO_LOGOUT_URLS = ["/notifications/admin", "/notifications/broadcast"];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url    = error.config?.url || "";
    const isNoLogout = NO_LOGOUT_URLS.some(u => url.includes(u));
    if ((status === 401 || status === 403) && !isNoLogout) {
      const token = localStorage.getItem("token");
      if (token) {
        const message =
          status === 403
            ? "Votre session a expiré. Veuillez vous reconnecter."
            : "Accès non autorisé. Veuillez vous reconnecter.";
        sessionStorage.setItem("authError", message);
        handleTokenExpiry();
      }
    }
    return Promise.reject(error);
  }
);

// ── ✅ FIX BUG 1 : Parser le token custom format : base64(email||role||expiry).hmac ──
function isTokenExpired(token) {
  try {
    const rawToken = token.startsWith("Bearer ") ? token.slice(7) : token;
    const parts = rawToken.split(".");

    // Format custom : 2 parts (payload.hmac)
    if (parts.length === 2) {
      const decoded = atob(parts[0]); // "email||role||expiry"
      const segments = decoded.split("||");
      if (segments.length >= 3) {
        const expiry = parseInt(segments[2], 10); // timestamp en millisecondes
        if (!isNaN(expiry)) {
          return Date.now() > expiry;
        }
      }
      return false; // pas d'expiry lisible → laisser le backend décider
    }

    // Fallback : format JWT standard (3 parts)
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1]));
      if (!payload.exp) return false;
      return payload.exp < Date.now() / 1000;
    }

    return false;
  } catch {
    return false; // si parsing échoue → laisser le backend décider
  }
}

// ── Nettoyer la session et rediriger vers login ──
function handleTokenExpiry() {
  localStorage.clear();
  if (!window.location.pathname.includes("/login")) {
    window.location.href = "/login";
  }
}

export default api;