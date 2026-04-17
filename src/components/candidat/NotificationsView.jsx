// ============================================================
// NotificationsView.jsx — Page dédiée aux notifications (vue centrale)
// ============================================================
import React, { useState, useEffect, useCallback } from "react";
import api from "../../api/axiosConfig";
import {
  Bell, Briefcase, UserCheck, Plane, Info, BookOpen,
  CheckCheck, Trash2, RefreshCw, Filter,
  ChevronDown, ChevronUp, ExternalLink, Clock,
} from "lucide-react";

// ── Icône + couleur + label par type ──
function typeConfig(type) {
  if (type === "NOUVELLE_OFFRE")       return { icon: <Briefcase size={18} />,  color: "#F28C28", label: "Nouvelle offre",        bg: "rgba(242,140,40,0.10)" };
  if (type === "OFFRE_FERMEE")          return { icon: <Briefcase size={18} />,  color: "#ef4444", label: "Offre clôturée",        bg: "rgba(239,68,68,0.10)" };
  if (type === "NOUVELLE_CANDIDATURE") return { icon: <UserCheck size={18} />,  color: "#3b82f6", label: "Candidature",            bg: "rgba(59,130,246,0.10)" };
  if (type === "DEMANDE_VISA")         return { icon: <Plane size={18} />,      color: "#a855f7", label: "Visa",                   bg: "rgba(168,85,247,0.10)" };
  if (type === "COURS_MANQUANT")       return { icon: <BookOpen size={18} />,   color: "#d97706", label: "Compétences manquantes", bg: "rgba(217,119,6,0.10)" };
  return                                      { icon: <Info size={18} />,       color: "#f59e0b", label: "Information",            bg: "rgba(245,158,11,0.10)" };
}

// ── Temps relatif ──
function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return "À l'instant";
  if (m < 60) return `Il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Il y a ${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7)  return `Il y a ${d}j`;
  return new Date(dateStr).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

// ── Date complète ──
function fullDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleString("fr-FR", {
    weekday: "long", day: "2-digit", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

// ── Grouper par date ──
function groupByDay(notifs) {
  const groups = {};
  notifs.forEach(n => {
    const d = new Date(n.dateCreation);
    const today    = new Date(); today.setHours(0,0,0,0);
    const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
    const day = new Date(d); day.setHours(0,0,0,0);
    let label;
    if (day.getTime() === today.getTime())     label = "Aujourd'hui";
    else if (day.getTime() === yesterday.getTime()) label = "Hier";
    else label = d.toLocaleDateString("fr-FR", { weekday: "long", day: "2-digit", month: "long" });
    if (!groups[label]) groups[label] = [];
    groups[label].push(n);
  });
  return groups;
}

export default function NotificationsView({ userId, onNavigate }) {
  const [notifs,   setNotifs]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [marking,  setMarking]  = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [filter,   setFilter]   = useState("all"); // "all" | "unread" | type
  const [unread,   setUnread]   = useState(0);

  const fetchNotifs = useCallback(async () => {
    if (!userId) return;
    try {
      setLoading(true);
      const [resAll, resCount] = await Promise.all([
        api.get(`/notifications/${userId}`),
        api.get(`/notifications/${userId}/count`),
      ]);
      setNotifs(resAll.data || []);
      setUnread(resCount.data?.count ?? 0);
    } catch { /* silencieux */ }
    finally { setLoading(false); }
  }, [userId]);

  useEffect(() => { fetchNotifs(); }, [fetchNotifs]);

  const markOne = async (notif) => {
    setExpanded(prev => prev === notif.id ? null : notif.id);
    if (!notif.lu) {
      try {
        await api.put(`/notifications/${notif.id}/lire`);
        setNotifs(prev => prev.map(n => n.id === notif.id ? { ...n, lu: true } : n));
        setUnread(prev => Math.max(0, prev - 1));
      } catch { /* silencieux */ }
    }
  };

  const markAll = async () => {
    try {
      setMarking(true);
      await api.put(`/notifications/${userId}/lire-tout`);
      setNotifs(prev => prev.map(n => ({ ...n, lu: true })));
      setUnread(0);
    } catch { /* silencieux */ }
    finally { setMarking(false); }
  };

  const deleteLues = async () => {
    try {
      setDeleting(true);
      await api.delete(`/notifications/${userId}/lues`);
      setNotifs(prev => prev.filter(n => !n.lu));
    } catch { /* silencieux */ }
    finally { setDeleting(false); }
  };

  // ── Filtrage ──
  const types = [...new Set(notifs.map(n => n.type))];
  const displayed = notifs.filter(n => {
    if (filter === "all")    return true;
    if (filter === "unread") return !n.lu;
    return n.type === filter;
  });

  const groups = groupByDay(displayed);
  const hasLues = notifs.some(n => n.lu);

  // ── Render ──
  return (
    <div style={{ maxWidth: 780, margin: "0 auto", padding: "0 8px 40px" }}>

      {/* ── Header page ── */}
      <div style={{
        display: "flex", alignItems: "flex-start", justifyContent: "space-between",
        marginBottom: 28, flexWrap: "wrap", gap: 14,
      }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <div style={{
              width: 42, height: 42, borderRadius: 13,
              background: "linear-gradient(135deg,#F28C28,#f59e0b)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 4px 16px rgba(242,140,40,0.3)",
            }}>
              <Bell size={20} color="#fff" />
            </div>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", margin: 0 }}>
                Notifications
              </h1>
              <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>
                {notifs.length} notification{notifs.length !== 1 ? "s" : ""}
                {unread > 0 && (
                  <span style={{
                    marginLeft: 8, background: "#ef4444", color: "#fff",
                    borderRadius: 20, padding: "1px 8px", fontSize: 11, fontWeight: 800,
                  }}>{unread} non lue{unread > 1 ? "s" : ""}</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            onClick={fetchNotifs}
            disabled={loading}
            style={actionBtn("#f1f5f9", "#e2e8f0")}
            title="Actualiser"
          >
            <RefreshCw size={14} style={{ animation: loading ? "spin 1s linear infinite" : "none" }} />
            <span>Actualiser</span>
          </button>
          {unread > 0 && (
            <button
              onClick={markAll}
              disabled={marking}
              style={actionBtn("rgba(242,140,40,0.12)", "rgba(242,140,40,0.25)")}
            >
              <CheckCheck size={14} color="#F28C28" />
              <span style={{ color: "#F28C28" }}>Tout marquer lu</span>
            </button>
          )}
          {hasLues && (
            <button
              onClick={deleteLues}
              disabled={deleting}
              style={actionBtn("rgba(239,68,68,0.08)", "rgba(239,68,68,0.2)")}
            >
              <Trash2 size={14} color="#ef4444" />
              <span style={{ color: "#ef4444" }}>Supprimer les lues</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Filtres ── */}
      <div style={{
        display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap",
      }}>
        {[
          { key: "all",    label: `Toutes (${notifs.length})` },
          { key: "unread", label: `Non lues (${unread})` },
          ...types.map(t => {
            const { label, color } = typeConfig(t);
            return { key: t, label, color };
          }),
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            style={{
              padding: "7px 16px", borderRadius: 30, fontSize: 12, fontWeight: 600,
              cursor: "pointer", border: "1.5px solid",
              borderColor: filter === tab.key ? (tab.color || "#F28C28") : "#e2e8f0",
              background: filter === tab.key
                ? `${tab.color || "#F28C28"}18`
                : "#fff",
              color: filter === tab.key ? (tab.color || "#F28C28") : "#64748b",
              transition: "all 0.15s",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Contenu ── */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "#334155" }}>
          <div style={{
            width: 40, height: 40, borderRadius: "50%",
            border: "3px solid #F28C28", borderTopColor: "transparent",
            animation: "spin 0.8s linear infinite",
            margin: "0 auto 16px",
          }} />
          <p style={{ fontSize: 14 }}>Chargement des notifications…</p>
        </div>
      ) : displayed.length === 0 ? (
        <div style={{
          textAlign: "center", padding: "70px 20px",
          background: "#ffffff", borderRadius: 20,
          border: "1px dashed #e2e8f0",
        }}>
          <div style={{
            width: 60, height: 60, borderRadius: 18,
            background: "rgba(242,140,40,0.08)", border: "1.5px solid rgba(242,140,40,0.15)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 16px",
          }}>
            <Bell size={26} color="#F28C28" />
          </div>
          <h3 style={{ color: "#475569", fontWeight: 700, fontSize: 16, marginBottom: 6 }}>
            {filter === "unread" ? "Aucune notification non lue" : "Aucune notification"}
          </h3>
          <p style={{ color: "#334155", fontSize: 13 }}>
            {filter === "unread"
              ? "Vous êtes à jour ! Toutes vos notifications ont été lues."
              : "Vous serez notifié ici des nouvelles offres, candidatures et demandes de visa."}
          </p>
        </div>
      ) : (
        Object.entries(groups).map(([dayLabel, dayNotifs]) => (
          <div key={dayLabel} style={{ marginBottom: 28 }}>

            {/* Séparateur de date */}
            <div style={{
              display: "flex", alignItems: "center", gap: 12, marginBottom: 14,
            }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 6,
                fontSize: 11, fontWeight: 700, color: "#475569",
                textTransform: "uppercase", letterSpacing: 1,
              }}>
                <Clock size={12} />
                {dayLabel}
              </div>
              <div style={{ flex: 1, height: 1, background: "#f1f5f9" }} />
              <span style={{ fontSize: 11, color: "#334155" }}>
                {dayNotifs.length} notif{dayNotifs.length > 1 ? "s" : ""}
              </span>
            </div>

            {/* Cartes notifications */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {dayNotifs.map(n => {
                const { icon, color, label, bg } = typeConfig(n.type);
                const isExpanded = expanded === n.id;
                return (
                  <div
                    key={n.id}
                    style={{
                      background: n.lu
                        ? "#ffffff"
                        : "rgba(242,140,40,0.04)",
                      border: `1.5px solid ${n.lu
                        ? "#e2e8f0"
                        : "rgba(242,140,40,0.18)"}`,
                      borderRadius: 16,
                      overflow: "hidden",
                      transition: "all 0.2s",
                      cursor: "pointer",
                    }}
                    onClick={() => markOne(n)}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = n.lu
                        ? "#cbd5e1"
                        : "rgba(242,140,40,0.35)";
                      e.currentTarget.style.background = n.lu
                        ? "#f1f5f9"
                        : "rgba(242,140,40,0.07)";
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = n.lu
                        ? "#e2e8f0"
                        : "rgba(242,140,40,0.18)";
                      e.currentTarget.style.background = n.lu
                        ? "#ffffff"
                        : "rgba(242,140,40,0.04)";
                    }}
                  >
                    {/* ── Ligne principale ── */}
                    <div style={{
                      display: "flex", alignItems: "flex-start", gap: 14,
                      padding: "16px 18px",
                    }}>
                      {/* Icône type */}
                      <div style={{
                        width: 44, height: 44, borderRadius: 13, flexShrink: 0,
                        background: bg, border: `1.5px solid ${color}33`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        color,
                      }}>
                        {icon}
                      </div>

                      {/* Contenu */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                          display: "flex", alignItems: "center",
                          gap: 8, marginBottom: 5, flexWrap: "wrap",
                        }}>
                          <span style={{
                            fontSize: 10, fontWeight: 700, color,
                            background: bg, borderRadius: 6, padding: "2px 8px",
                            textTransform: "uppercase", letterSpacing: 0.5,
                          }}>{label}</span>
                          <span style={{
                            marginLeft: "auto", fontSize: 11, color: "#475569",
                            display: "flex", alignItems: "center", gap: 4,
                          }}>
                            <Clock size={10} />
                            {timeAgo(n.dateCreation)}
                          </span>
                        </div>

                        <h3 style={{
                          margin: "0 0 5px",
                          fontSize: 14, fontWeight: n.lu ? 600 : 800,
                          color: n.lu ? "#64748b" : "#0f172a",
                          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                        }}>
                          {n.titre}
                        </h3>

                        <p style={{
                          margin: 0, fontSize: 13, color: "#64748b", lineHeight: 1.5,
                          display: isExpanded ? "block" : "-webkit-box",
                          WebkitLineClamp: isExpanded ? "unset" : 2,
                          WebkitBoxOrient: "vertical",
                          overflow: isExpanded ? "visible" : "hidden",
                        }}>
                          {n.message}
                        </p>
                      </div>

                      {/* Indicateurs droite */}
                      <div style={{
                        display: "flex", flexDirection: "column",
                        alignItems: "flex-end", gap: 8, flexShrink: 0,
                      }}>
                        {!n.lu && (
                          <div style={{
                            width: 9, height: 9, borderRadius: "50%",
                            background: "#F28C28",
                            boxShadow: "0 0 8px rgba(242,140,40,0.7)",
                          }} />
                        )}
                        {isExpanded
                          ? <ChevronUp size={16} color="#475569" />
                          : <ChevronDown size={16} color="#475569" />
                        }
                      </div>
                    </div>

                    {/* ── Détail expandé ── */}
                    {isExpanded && (
                      <div style={{
                        padding: "0 18px 18px",
                        borderTop: "1px solid #f1f5f9",
                        background: "#f8fafc",
                      }}>
                        {/* Message complet */}
                        <div style={{
                          margin: "14px 0 12px",
                          padding: "14px 16px",
                          background: `${color}0a`,
                          borderRadius: 12,
                          border: `1px solid ${color}22`,
                        }}>
                          <div style={{ fontSize: 10, fontWeight: 700, color, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
                            📩 Message complet
                          </div>
                          <p style={{ margin: 0, fontSize: 13, color: "#334155", lineHeight: 1.7 }}>
                            {n.message}
                          </p>
                        </div>

                        {/* Grille de détails */}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
                          <div style={detailCardStyle}>
                            <div style={detailLabelStyle}>📅 Reçue le</div>
                            <div style={detailValueStyle}>{fullDate(n.dateCreation)}</div>
                          </div>
                          <div style={detailCardStyle}>
                            <div style={detailLabelStyle}>📌 Statut</div>
                            <div style={{ ...detailValueStyle, color: n.lu ? "#22c55e" : "#f59e0b", fontWeight: 700 }}>
                              {n.lu ? "✓ Lue" : "● Non lue"}
                            </div>
                          </div>
                          <div style={detailCardStyle}>
                            <div style={detailLabelStyle}>🏷️ Catégorie</div>
                            <div style={detailValueStyle}>
                              <span style={{ background: `${color}18`, color, borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>
                                {label}
                              </span>
                            </div>
                          </div>
                          {n.lienId && (
                            <div style={detailCardStyle}>
                              <div style={detailLabelStyle}>🔗 Référence</div>
                              <div style={{ ...detailValueStyle, fontFamily: "monospace" }}>#{n.lienId}</div>
                            </div>
                          )}
                        </div>

                        {/* Bouton navigation */}
                        {n.lienId && onNavigate && (
                          <button
                            onClick={(e) => { e.stopPropagation(); onNavigate(n.type, n.lienId); }}
                            style={{
                              display: "flex", alignItems: "center", justifyContent: "center",
                              gap: 8, width: "100%", padding: "11px 16px",
                              background: `${color}18`, border: `1.5px solid ${color}44`,
                              borderRadius: 10, color, fontWeight: 700, fontSize: 13,
                              cursor: "pointer", transition: "all 0.15s",
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = `${color}30`}
                            onMouseLeave={e => e.currentTarget.style.background = `${color}18`}
                          >
                            <ExternalLink size={14} />
                            Voir le détail →
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

// ── Styles détail notification ──
const detailCardStyle = {
  padding: "10px 12px",
  background: "#f8fafc",
  borderRadius: 10,
  border: "1px solid #e2e8f0",
};
const detailLabelStyle = {
  fontSize: 10,
  color: "#475569",
  fontWeight: 600,
  marginBottom: 4,
};
const detailValueStyle = {
  fontSize: 12,
  color: "#334155",
  fontWeight: 600,
  lineHeight: 1.4,
};

// ── Style bouton action ──
function actionBtn(bg, bgHover) {
  return {
    display: "flex", alignItems: "center", gap: 6,
    padding: "8px 14px", borderRadius: 10, fontSize: 12, fontWeight: 600,
    cursor: "pointer", border: "1.5px solid #e2e8f0",
    background: bg, color: "#94a3b8", transition: "all 0.15s",
  };
}