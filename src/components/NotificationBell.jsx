// ============================================================
// NotificationBell.jsx — Cloche notifications connectée au backend
// GET /api/notifications/{userId}
// GET /api/notifications/{userId}/count
// PUT /api/notifications/{id}/lire
// PUT /api/notifications/{userId}/lire-tout
// DEL /api/notifications/{userId}/lues
// ============================================================
import React, { useState, useEffect, useRef, useCallback } from "react";
import api from "../api/axiosConfig";
import { X, CheckCheck, Trash2, Briefcase, UserCheck, Info, Plane, Bell, BookOpen } from "lucide-react";

const POLL_INTERVAL = 30_000;

// ── Custom Bell Icon ──
function CustomBell({ size = 20, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2C8.13 2 5 5.13 5 9v5l-1.71 1.71C2.79 16.21 3.24 17 4 17h16c.76 0 1.21-.79.71-1.29L19 14V9c0-3.87-3.13-7-7-7z" fill={color} />
      <path d="M10 17a2 2 0 0 0 4 0" stroke={color} strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

// ── Icône + couleur par type ──
function typeConfig(type) {
  if (type === "NOUVELLE_OFFRE")        return { icon: <Briefcase size={16} />, color: "#F28C28", label: "Nouvelle offre" };
  if (type === "OFFRE_FERMEE")           return { icon: <Briefcase size={16} />, color: "#ef4444", label: "Offre clôturée" };
  if (type === "NOUVELLE_CANDIDATURE")  return { icon: <UserCheck size={16} />, color: "#3b82f6", label: "Candidature" };
  if (type === "DEMANDE_VISA")          return { icon: <Plane size={16} />,     color: "#a855f7", label: "Visa" };
  if (type === "COURS_MANQUANT")        return { icon: <BookOpen size={16} />,  color: "#d97706", label: "Compétences manquantes" };
  return { icon: <Info size={16} />, color: "#f59e0b", label: "Info" };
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
  return `Il y a ${d}j`;
}

// ── Formatage date complète ──
function fullDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export default function NotificationBell({ userId, onNavigate, navClassName, dropUp = false, onUnreadChange, mobileMode = false }) {
  const [notifs,     setNotifs]     = useState([]);
  const [unread,     setUnread]     = useState(0);
  const [open,       setOpen]       = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [deleting,   setDeleting]   = useState(false);
  const [expanded,   setExpanded]   = useState(null); // id of expanded notif
  const [filter,     setFilter]     = useState("all"); // "all" | "unread"
  const panelRef  = useRef(null);
  const timerRef  = useRef(null);

  const fetchNotifs = useCallback(async () => {
    if (!userId) return;
    try {
      const [resAll, resCount] = await Promise.all([
        api.get(`/notifications/${userId}`),
        api.get(`/notifications/${userId}/count`),
      ]);
      const data = resAll.data || [];
      const count = resCount.data?.count ?? 0;
      setNotifs(data);
      setUnread(count);
      if (onUnreadChange) onUnreadChange(count);
    } catch { /* silencieux */ }
  }, [userId, onUnreadChange]);

  useEffect(() => {
    fetchNotifs();
    timerRef.current = setInterval(fetchNotifs, POLL_INTERVAL);
    return () => clearInterval(timerRef.current);
  }, [fetchNotifs]);

  useEffect(() => {
    const handler = e => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleToggle = () => {
    if (!open) { fetchNotifs(); setExpanded(null); setFilter("all"); }
    setOpen(v => !v);
  };

  const markOne = async (notif) => {
    if (!notif.lu) {
      try {
        await api.put(`/notifications/${notif.id}/lire`);
        setNotifs(prev => prev.map(n => n.id === notif.id ? { ...n, lu: true } : n));
        setUnread(prev => {
          const next = Math.max(0, prev - 1);
          if (onUnreadChange) onUnreadChange(next);
          return next;
        });
      } catch { /* silencieux */ }
    }
    // Toggle expanded detail
    setExpanded(prev => prev === notif.id ? null : notif.id);
  };

  const handleNavigate = (notif) => {
    if (onNavigate && notif.lienId && notif.type) {
      onNavigate(notif.type, notif.lienId);
      setOpen(false);
    }
  };

  const markAll = async () => {
    try {
      setLoading(true);
      await api.put(`/notifications/${userId}/lire-tout`);
      setNotifs(prev => prev.map(n => ({ ...n, lu: true })));
      setUnread(0);
      if (onUnreadChange) onUnreadChange(0);
    } catch { /* silencieux */ }
    finally { setLoading(false); }
  };

  const deleteLues = async () => {
    try {
      setDeleting(true);
      await api.delete(`/notifications/${userId}/lues`);
      setNotifs(prev => prev.filter(n => !n.lu));
    } catch { /* silencieux */ }
    finally { setDeleting(false); }
  };

  const hasLues = notifs.some(n => n.lu);
  const displayed = filter === "unread" ? notifs.filter(n => !n.lu) : notifs;

  // ── Panel position ──
  const panelStyle = mobileMode
    ? { position: "fixed", bottom: 70, left: "50%", transform: "translateX(-50%)", width: "calc(100vw - 32px)", maxWidth: 400 }
    : dropUp
    ? { position: "fixed", bottom: 90, left: 16, width: 380 }
    : { position: "absolute", top: "calc(100% + 10px)", right: 0, width: 380 };

  // ── Render trigger ──
  const renderTrigger = () => {
    // As a nav item in sidebar
    if (navClassName) {
      return (
        <div onClick={handleToggle} className={navClassName} style={{ position: "relative" }}>
          <CustomBell size={18} color="currentColor" />
          <span>Notifications</span>
          {unread > 0 && (
            <span style={{
              marginLeft: "auto",
              background: "#ef4444", color: "#fff",
              borderRadius: 20, padding: "2px 8px",
              fontSize: 11, fontWeight: 800,
              animation: "bellPulse 1.5s ease infinite",
            }}>
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </div>
      );
    }
    // Mobile mode — minimal bell, no label
    if (mobileMode) {
      return (
        <button onClick={handleToggle} style={{
          background: "none", border: "none", cursor: "pointer",
          display: "flex", flexDirection: "column", alignItems: "center",
          color: open ? "#F28C28" : "#64748b", padding: 0, position: "relative",
        }}>
          <div style={{ position: "relative" }}>
            <CustomBell size={22} color={open ? "#F28C28" : "#64748b"} />
            {unread > 0 && (
              <span style={{
                position: "absolute", top: -5, right: -7,
                background: "#ef4444", color: "#fff",
                borderRadius: "50%", width: 16, height: 16,
                fontSize: 9, fontWeight: 800,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>{unread > 9 ? "9+" : unread}</span>
            )}
          </div>
        </button>
      );
    }
    // Default floating button
    return (
      <button onClick={handleToggle} style={{
        position: "relative",
        background: open ? "rgba(242,140,40,0.15)" : "rgba(255,255,255,0.06)",
        border: open ? "1.5px solid rgba(34,197,94,0.4)" : "1.5px solid rgba(255,255,255,0.1)",
        borderRadius: 12, padding: "8px 10px", cursor: "pointer",
        display: "flex", alignItems: "center",
        color: open ? "#F28C28" : "#94a3b8", transition: "all 0.2s",
      }} title="Notifications">
        <CustomBell size={20} color={open ? "#F28C28" : "#94a3b8"} />
        {unread > 0 && (
          <span style={{
            position: "absolute", top: -6, right: -6,
            background: "#ef4444", color: "#fff", borderRadius: "50%",
            width: 19, height: 19, fontSize: 10, fontWeight: 800,
            display: "flex", alignItems: "center", justifyContent: "center",
            border: "2px solid #1e1e1e", animation: "bellPulse 1.5s ease infinite",
          }}>{unread > 9 ? "9+" : unread}</span>
        )}
      </button>
    );
  };

  return (
    <div ref={panelRef} style={{ position: "relative" }}>
      {renderTrigger()}

      {open && (
        <div style={{
          ...panelStyle,
          background: "#161b27",
          border: "1.5px solid rgba(242,140,40,0.2)",
          borderRadius: 18,
          boxShadow: "0 24px 70px rgba(0,0,0,0.65)",
          zIndex: 9999,
          overflow: "hidden",
          animation: "slideDown 0.2s ease",
        }}>

          {/* ── Header ── */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "14px 16px",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            background: "rgba(242,140,40,0.05)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <CustomBell size={15} color="#F28C28" />
              <span style={{ fontWeight: 700, fontSize: 14, color: "#fff" }}>Notifications</span>
              {unread > 0 && (
                <span style={{
                  background: "#ef4444", color: "#fff",
                  borderRadius: 20, padding: "2px 8px",
                  fontSize: 11, fontWeight: 800,
                }}>{unread} non lue{unread > 1 ? "s" : ""}</span>
              )}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {unread > 0 && (
                <button onClick={markAll} disabled={loading} title="Tout marquer comme lu" style={iconBtn}>
                  <CheckCheck size={14} color="#F28C28" />
                </button>
              )}
              {hasLues && (
                <button onClick={deleteLues} disabled={deleting} title="Supprimer les lues" style={iconBtn}>
                  <Trash2 size={14} color="#f87171" />
                </button>
              )}
              <button onClick={() => setOpen(false)} style={iconBtn}>
                <X size={14} color="#64748b" />
              </button>
            </div>
          </div>

          {/* ── Filter tabs ── */}
          <div style={{
            display: "flex", gap: 0,
            borderBottom: "1px solid rgba(255,255,255,0.05)",
            padding: "0 16px",
          }}>
            {[
              { key: "all",    label: `Toutes (${notifs.length})` },
              { key: "unread", label: `Non lues (${unread})` },
            ].map(tab => (
              <button key={tab.key} onClick={() => setFilter(tab.key)} style={{
                background: "none", border: "none", cursor: "pointer",
                padding: "10px 14px", fontSize: 12, fontWeight: 600,
                color: filter === tab.key ? "#F28C28" : "#475569",
                borderBottom: filter === tab.key ? "2px solid #F28C28" : "2px solid transparent",
                transition: "all 0.15s",
              }}>{tab.label}</button>
            ))}
          </div>

          {/* ── Liste ── */}
          <div style={{ maxHeight: 420, overflowY: "auto" }}>
            {displayed.length === 0 ? (
              <div style={{ padding: "40px 20px", textAlign: "center" }}>
                <Bell size={32} color="#1e3a2a" style={{ marginBottom: 10 }} />
                <div style={{ fontWeight: 600, color: "#334155", marginBottom: 4, fontSize: 13 }}>
                  {filter === "unread" ? "Aucune notification non lue" : "Aucune notification"}
                </div>
                <div style={{ fontSize: 12, color: "#475569" }}>Vous serez notifié des nouveautés ici</div>
              </div>
            ) : (
              displayed.map((n, i) => {
                const { icon, color, label } = typeConfig(n.type);
                const isExpanded = expanded === n.id;
                return (
                  <div key={n.id} style={{
                    borderBottom: i < displayed.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                    background: n.lu ? "transparent" : "rgba(242,140,40,0.03)",
                    transition: "background 0.15s",
                  }}>
                    {/* ── Main row ── */}
                    <div
                      onClick={() => markOne(n)}
                      style={{
                        display: "flex", gap: 12, padding: "12px 16px",
                        cursor: "pointer",
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                    >
                      {/* Icon */}
                      <div style={{
                        width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                        background: `${color}18`, border: `1.5px solid ${color}33`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        color,
                      }}>{icon}</div>

                      {/* Content */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                          <span style={{
                            fontSize: 10, fontWeight: 700, color,
                            background: `${color}18`, borderRadius: 6,
                            padding: "1px 6px", textTransform: "uppercase", letterSpacing: 0.5,
                          }}>{label}</span>
                          <span style={{ fontSize: 11, color: "#334155", marginLeft: "auto" }}>
                            {timeAgo(n.dateCreation)}
                          </span>
                        </div>
                        <div style={{
                          fontWeight: n.lu ? 500 : 700, fontSize: 13,
                          color: n.lu ? "#94a3b8" : "#fff",
                          marginBottom: 3,
                          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                        }}>{n.titre}</div>
                        <div style={{
                          fontSize: 12, color: "#64748b", lineHeight: 1.45,
                          display: isExpanded ? "block" : "-webkit-box",
                          WebkitLineClamp: isExpanded ? "unset" : 2,
                          WebkitBoxOrient: "vertical",
                          overflow: isExpanded ? "visible" : "hidden",
                        }}>{n.message}</div>

                        {/* Expanded detail */}
                        {isExpanded && (
                          <div style={{
                            marginTop: 10, padding: "10px 12px",
                            background: "rgba(255,255,255,0.03)",
                            borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)",
                          }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                              <span style={{ fontSize: 11, color: "#475569" }}>📅 {fullDate(n.dateCreation)}</span>
                              <span style={{
                                fontSize: 11, fontWeight: 700,
                                color: n.lu ? "#22c55e" : "#f59e0b",
                              }}>{n.lu ? "✓ Lue" : "● Non lue"}</span>
                            </div>
                            {n.lienId && onNavigate && (
                              <button
                                onClick={(e) => { e.stopPropagation(); handleNavigate(n); }}
                                style={{
                                  width: "100%", padding: "7px 0",
                                  background: `${color}22`, border: `1px solid ${color}44`,
                                  borderRadius: 8, color, fontWeight: 700, fontSize: 12,
                                  cursor: "pointer",
                                }}
                              >→ Voir le détail</button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Unread dot */}
                      {!n.lu && (
                        <div style={{
                          width: 8, height: 8, borderRadius: "50%",
                          background: "#F28C28", flexShrink: 0, marginTop: 6,
                          boxShadow: "0 0 6px #F28C28",
                        }} />
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* ── Footer ── */}
          {notifs.length > 0 && (
            <div style={{
              padding: "10px 16px",
              borderTop: "1px solid rgba(242,140,40,0.08)",
              fontSize: 11, color: "#475569", textAlign: "center",
              background: "rgba(0,0,0,0.2)",
              display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <span>{notifs.length} notification{notifs.length > 1 ? "s" : ""}</span>
              <button onClick={fetchNotifs} style={{
                background: "none", border: "none", cursor: "pointer",
                fontSize: 11, color: "#F28C28", fontWeight: 600,
              }}>↻ Actualiser</button>
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes bellPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.15); } }
        @keyframes slideDown { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}

const iconBtn = {
  background: "rgba(255,255,255,0.06)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 8, padding: "5px 7px",
  cursor: "pointer", display: "flex", alignItems: "center",
  transition: "background 0.15s",
};