// ============================================================
// ParametresCandidat.jsx — Thème, Mdp, Notifs, Langue, Delete
// ============================================================
import React, { useState, useEffect, useRef } from "react";
import api from "../../api/axiosConfig";
import { toast } from "react-toastify";
import { useLanguage } from "../../context/LanguageContext";
import { useSearchParams } from "react-router-dom";
import {
  Moon, Sun, Monitor, Lock, Eye, EyeOff, Bell, BellRing,
  Globe, Trash2, Save, ShieldAlert, Check, ChevronRight, Plus, X, Tag,
} from "lucide-react";

// ── localStorage helpers ──
const PREF_KEY = "candidat_prefs";
const loadPrefs = () => {
  try { return JSON.parse(localStorage.getItem(PREF_KEY) || "{}"); }
  catch { return {}; }
};
const savePrefs = (prefs) => localStorage.setItem(PREF_KEY, JSON.stringify(prefs));

// ── alertes offres helpers ──
const ALERTE_KEY = "candidat_alertes_offres";
const loadAlertes = () => { try { return JSON.parse(localStorage.getItem(ALERTE_KEY) || "[]"); } catch { return []; } };
const saveAlertes = (a) => localStorage.setItem(ALERTE_KEY, JSON.stringify(a));

// ── Section card ──
function Section({ icon, color, title, desc, children }) {
  return (
    <div style={{
      background: "#fff", borderRadius: 20, border: "1px solid #e2e8f0",
      padding: "28px 32px", marginBottom: 20,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 22 }}>
        <div style={{
          width: 42, height: 42, borderRadius: 12,
          background: `${color}18`, display: "flex",
          alignItems: "center", justifyContent: "center", color, flexShrink: 0,
        }}>
          {icon}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: "#0f172a" }}>{title}</div>
          <div style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>{desc}</div>
        </div>
      </div>
      {children}
    </div>
  );
}

// ── Toggle Switch ──
function Toggle({ checked, onChange, label, sub, last }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "13px 0",
      borderBottom: last ? "none" : "1px solid #f1f5f9",
    }}>
      <div>
        <div style={{ fontWeight: 600, fontSize: 14, color: "#0f172a" }}>{label}</div>
        {sub && <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{sub}</div>}
      </div>
      <label style={{ position: "relative", display: "inline-block", width: 44, height: 24, cursor: "pointer", flexShrink: 0, marginLeft: 16 }}>
        <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)}
          style={{ opacity: 0, width: 0, height: 0 }} />
        <span style={{
          position: "absolute", inset: 0, borderRadius: 24, transition: ".3s",
          background: checked ? "#F28C28" : "#e2e8f0",
        }} />
        <span style={{
          position: "absolute", top: 3, left: checked ? 23 : 3,
          width: 18, height: 18, borderRadius: "50%", background: "#fff",
          transition: ".3s", boxShadow: "0 1px 3px rgba(0,0,0,.2)",
        }} />
      </label>
    </div>
  );
}

// ── Info tip ──
function Tip({ children }) {
  return (
    <div style={{
      marginTop: 14, padding: "10px 14px", borderRadius: 10,
      background: "#f8fafc", border: "1px solid #e2e8f0",
      fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 6,
    }}>
      <span>💡</span><span>{children}</span>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
export default function ParametresCandidat({ user, onLogout }) {
  const { lang, changeLang, LANGUAGES } = useLanguage();
  const [searchParams] = useSearchParams();
  const pwSectionRef = useRef(null);

  // ── Thème ──
  const [theme, setTheme] = useState(() => loadPrefs().theme || "light");

  // ── Mot de passe ──
  const [pwForm, setPwForm]   = useState({ ancien: "", nouveau: "", confirmer: "" });
  const [showPw, setShowPw]   = useState({ ancien: false, nouveau: false, confirmer: false });
  const [savingPw, setSavingPw] = useState(false);

  // ── Notifications ──
  const [notifs, setNotifs] = useState(() => ({
    candidatureAcceptee: true,
    candidatureRefusee:  true,
    entretienPlanifie:   true,
    nouvellesOffres:     false,
    newsletter:          false,
    ...loadPrefs().notifs,
  }));

  // ── Alertes offres ──
  const [alertes, setAlertes] = useState(() => loadAlertes());
  const [newAlerte, setNewAlerte] = useState("");

  const addAlerte = () => {
    const val = newAlerte.trim().toLowerCase();
    if (!val) return;
    if (alertes.some(a => a.motCle === val)) { toast.warn("Cette alerte existe déjà"); return; }
    const updated = [...alertes, { id: Date.now(), motCle: val, actif: true, createdAt: new Date().toISOString() }];
    setAlertes(updated);
    saveAlertes(updated);
    setNewAlerte("");
    toast.success(`Alerte créée pour "${val}" ✓`);
  };

  const toggleAlerte = (id) => {
    const updated = alertes.map(a => a.id === id ? { ...a, actif: !a.actif } : a);
    setAlertes(updated);
    saveAlertes(updated);
  };

  const deleteAlerte = (id) => {
    const updated = alertes.filter(a => a.id !== id);
    setAlertes(updated);
    saveAlertes(updated);
  };

  // ── Auto-scroll vers section mot de passe si param URL ──
  useEffect(() => {
    const section = searchParams.get("section");
    if (section === "password" && pwSectionRef.current) {
      setTimeout(() => {
        pwSectionRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
        pwSectionRef.current.style.boxShadow = "0 0 0 2px #26c1c9";
        setTimeout(() => { if (pwSectionRef.current) pwSectionRef.current.style.boxShadow = ""; }, 2000);
      }, 400);
    }
  }, [searchParams]);

  // ── Suppression ──
  const [deleteStep,     setDeleteStep]     = useState(0);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting,       setDeleting]       = useState(false);

  // Appliquer thème au body
  useEffect(() => {
    const prefs = loadPrefs();
    savePrefs({ ...prefs, theme });
    const resolved = theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : theme;
    document.body.setAttribute("data-theme", resolved);
  }, [theme]);

  // Persist notifs
  useEffect(() => {
    const prefs = loadPrefs();
    savePrefs({ ...prefs, notifs });
  }, [notifs]);

  // ── Changer mot de passe ──
  const handleChangePw = async () => {
    if (!pwForm.ancien || !pwForm.nouveau || !pwForm.confirmer) {
      toast.error("Remplissez tous les champs"); return;
    }
    if (pwForm.nouveau.length < 6) {
      toast.error("Minimum 6 caractères pour le nouveau mot de passe"); return;
    }
    if (pwForm.nouveau !== pwForm.confirmer) {
      toast.error("Les mots de passe ne correspondent pas"); return;
    }
    setSavingPw(true);
    try {
      await api.put(`/utilisateurs/${user?.id}/password`, {
        ancienMotDePasse: pwForm.ancien,
        nouveauMotDePasse: pwForm.nouveau,
      });
      toast.success("✅ Mot de passe mis à jour !");
      setPwForm({ ancien: "", nouveau: "", confirmer: "" });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Erreur lors du changement");
    } finally { setSavingPw(false); }
  };

  // ── Supprimer le compte ──
  const handleDeleteAccount = async () => {
    if (!deletePassword) { toast.error("Saisissez votre mot de passe"); return; }
    setDeleting(true);
    try {
      await api.delete(`/utilisateurs/${user?.id}`, { data: { motDePasse: deletePassword } });
      toast.success("Compte supprimé.");
      onLogout?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Mot de passe incorrect ou erreur serveur");
    } finally { setDeleting(false); }
  };

  // ── Force mdp ──
  const pwStrength = (() => {
    const p = pwForm.nouveau; if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();
  const strengthColors = ["#ef4444","#f59e0b","#3b82f6","#10b981"];
  const strengthLabels = ["Faible","Moyen","Fort","Très fort"];

  const THEMES_LIST = [
    { id:"light",  label:"Clair",   icon:<Sun size={18}/>,     desc:"Interface lumineuse",          color:"#f59e0b" },
    { id:"dark",   label:"Sombre",  icon:<Moon size={18}/>,    desc:"Réduit la fatigue oculaire",   color:"#F28C28" },
    { id:"system", label:"Système", icon:<Monitor size={18}/>, desc:"Suit les préférences de l'OS", color:"#10b981" },
  ];

  const PwField = ({ field, label }) => (
    <div className="dc-field">
      <label>{label}</label>
      <div style={{ position: "relative" }}>
        <input
          type={showPw[field] ? "text" : "password"}
          value={pwForm[field]}
          placeholder="••••••••"
          onChange={e => setPwForm(f => ({ ...f, [field]: e.target.value }))}
          style={{ paddingRight: 44 }}
        />
        <button type="button"
          onClick={() => setShowPw(s => ({ ...s, [field]: !s[field] }))}
          style={{
            position:"absolute", right:12, top:"50%", transform:"translateY(-50%)",
            border:"none", background:"transparent", cursor:"pointer", color:"#64748b",
            display:"flex", alignItems:"center",
          }}
        >
          {showPw[field] ? <EyeOff size={16}/> : <Eye size={16}/>}
        </button>
      </div>
    </div>
  );

  return (
    <div>
      {/* ── Header ── */}
      <header className="dc-header">
        <div>
          <h1 className="dc-title">Paramètres ⚙️</h1>
          <p className="dc-subtitle">Personnalisez votre expérience et sécurisez votre compte</p>
        </div>
      </header>

      {/* ════ 1. THÈME ════ */}
      <Section icon={<Sun size={18}/>} color="#f59e0b" title="Apparence" desc="Choisissez le thème de l'interface">
        <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
          {THEMES_LIST.map(t => (
            <div key={t.id} onClick={() => setTheme(t.id)} style={{
              flex:1, minWidth:130, padding:"16px 18px", borderRadius:14, cursor:"pointer",
              border: theme===t.id ? `2.5px solid ${t.color}` : "2px solid #e2e8f0",
              background: theme===t.id ? `${t.color}10` : "#fafafa",
              transition:"all .2s", position:"relative",
            }}>
              {theme===t.id && (
                <div style={{
                  position:"absolute", top:10, right:10,
                  width:20, height:20, borderRadius:"50%", background:t.color,
                  display:"flex", alignItems:"center", justifyContent:"center",
                }}>
                  <Check size={11} color="#fff"/>
                </div>
              )}
              <div style={{ color:t.color, marginBottom:8 }}>{t.icon}</div>
              <div style={{ fontWeight:700, fontSize:14, color:"#0f172a", marginBottom:3 }}>{t.label}</div>
              <div style={{ fontSize:12, color:"#64748b" }}>{t.desc}</div>
            </div>
          ))}
        </div>
        <Tip>Le thème est sauvegardé automatiquement sur cet appareil.</Tip>
      </Section>

      {/* ════ 2. MOT DE PASSE ════ */}
      <div ref={pwSectionRef} style={{ borderRadius: 20, transition: "box-shadow 0.4s" }}>
      <Section icon={<Lock size={18}/>} color="#F28C28" title="Mot de passe" desc="Modifiez votre mot de passe de connexion">
        <div style={{ maxWidth:440 }}>
          <PwField field="ancien"    label="Mot de passe actuel"/>
          <PwField field="nouveau"   label="Nouveau mot de passe"/>

          {pwForm.nouveau && (
            <div style={{ marginTop:-8, marginBottom:16 }}>
              <div style={{ display:"flex", gap:4, marginBottom:6 }}>
                {[0,1,2,3].map(i => (
                  <div key={i} style={{
                    flex:1, height:4, borderRadius:4, transition:"background .3s",
                    background: i < pwStrength ? strengthColors[pwStrength-1] : "#e2e8f0",
                  }}/>
                ))}
              </div>
              <span style={{ fontSize:12, fontWeight:600, color: strengthColors[pwStrength-1] || "#64748b" }}>
                {pwStrength > 0 ? strengthLabels[pwStrength-1] : ""}
              </span>
            </div>
          )}

          <PwField field="confirmer" label="Confirmer le nouveau mot de passe"/>

          {pwForm.confirmer && pwForm.nouveau !== pwForm.confirmer && (
            <div style={{ marginTop:-8, marginBottom:12, fontSize:12, color:"#ef4444" }}>
              ⚠ Les mots de passe ne correspondent pas
            </div>
          )}

          <button onClick={handleChangePw} disabled={savingPw} style={{
            display:"flex", alignItems:"center", gap:8, padding:"12px 24px",
            borderRadius:12, border:"none", background:"#F28C28", color:"#fff",
            fontWeight:700, fontSize:14, cursor: savingPw ? "not-allowed" : "pointer",
            fontFamily:"inherit", opacity: savingPw ? .7 : 1, transition:".2s",
          }}>
            <Save size={15}/>
            {savingPw ? "Sauvegarde..." : "Changer le mot de passe"}
          </button>
        </div>
      </Section>
      </div>

      {/* ════ 3. NOTIFICATIONS ════ */}
      <Section icon={<Bell size={18}/>} color="#26c1c9" title="Notifications" desc="Gérez les alertes que vous souhaitez recevoir">
        <Toggle
          checked={notifs.candidatureAcceptee}
          onChange={v => setNotifs(n => ({ ...n, candidatureAcceptee:v }))}
          label="Candidature acceptée"
          sub="Alerte quand un recruteur accepte votre candidature"
        />
        <Toggle
          checked={notifs.candidatureRefusee}
          onChange={v => setNotifs(n => ({ ...n, candidatureRefusee:v }))}
          label="Candidature refusée"
          sub="Soyez informé des refus pour mieux vous adapter"
        />
        <Toggle
          checked={notifs.entretienPlanifie}
          onChange={v => setNotifs(n => ({ ...n, entretienPlanifie:v }))}
          label="Entretien planifié"
          sub="Rappels pour vos entretiens à venir"
        />
        <Toggle
          checked={notifs.nouvellesOffres}
          onChange={v => setNotifs(n => ({ ...n, nouvellesOffres:v }))}
          label="Nouvelles offres correspondantes"
          sub="Offres qui correspondent à votre profil"
        />
        <Toggle
          checked={notifs.newsletter}
          onChange={v => setNotifs(n => ({ ...n, newsletter:v }))}
          label="Newsletter & conseils carrière"
          sub="Actualités du marché et ressources utiles"
          last
        />
        <Tip>Vos préférences sont sauvegardées automatiquement.</Tip>
      </Section>

      {/* ════ 4. ALERTES OFFRES ════ */}
      <Section icon={<BellRing size={18}/>} color="#F28C28" title="Alertes offres par email" desc="Soyez notifié dès qu'une offre correspond à vos mots-clés">

        {/* Input ajout alerte */}
        <div style={{ display:"flex", gap:10, marginBottom:20 }}>
          <input
            value={newAlerte}
            onChange={e => setNewAlerte(e.target.value)}
            onKeyDown={e => e.key === "Enter" && addAlerte()}
            placeholder="ex: développeur, CDI, Tunis, React..."
            style={{ flex:1, padding:"10px 14px", borderRadius:10, border:"1.5px solid #e2e8f0",
              fontSize:14, fontFamily:"inherit", outline:"none" }}
          />
          <button onClick={addAlerte} style={{
            padding:"10px 18px", borderRadius:10, border:"none",
            background:"#F28C28", color:"#fff", fontWeight:700,
            fontSize:14, cursor:"pointer", fontFamily:"inherit",
            display:"flex", alignItems:"center", gap:6,
          }}>
            <Plus size={16}/> Ajouter
          </button>
        </div>

        {/* Liste alertes */}
        {alertes.length === 0 ? (
          <div style={{ textAlign:"center", padding:"28px 0", color:"#94a3b8", fontSize:13 }}>
            <BellRing size={28} style={{ marginBottom:8, opacity:0.35 }}/><br/>
            Aucune alerte configurée.<br/>Ajoutez un mot-clé pour commencer.
          </div>
        ) : (
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {alertes.map(a => (
              <div key={a.id} style={{
                display:"flex", alignItems:"center", gap:10,
                padding:"11px 14px", borderRadius:12,
                border: a.actif ? "1.5px solid rgba(242,140,40,0.3)" : "1.5px solid #e2e8f0",
                background: a.actif ? "rgba(242,140,40,0.04)" : "#fafafa",
                transition:"all .2s",
              }}>
                <Tag size={14} color={a.actif ? "#F28C28" : "#94a3b8"} style={{ flexShrink:0 }}/>
                <span style={{ flex:1, fontSize:14, fontWeight:600,
                  color: a.actif ? "#0f172a" : "#94a3b8" }}>
                  {a.motCle}
                </span>
                <span style={{ fontSize:11, color:"#94a3b8" }}>
                  {new Date(a.createdAt).toLocaleDateString("fr-FR")}
                </span>
                {/* toggle actif/inactif */}
                <label style={{ position:"relative", display:"inline-block", width:36, height:20, cursor:"pointer", flexShrink:0 }}>
                  <input type="checkbox" checked={a.actif} onChange={() => toggleAlerte(a.id)}
                    style={{ opacity:0, width:0, height:0 }}/>
                  <span style={{
                    position:"absolute", inset:0, borderRadius:20, transition:".3s",
                    background: a.actif ? "#F28C28" : "#e2e8f0",
                  }}/>
                  <span style={{
                    position:"absolute", top:2, left: a.actif ? 18 : 2,
                    width:16, height:16, borderRadius:"50%", background:"#fff",
                    transition:".3s", boxShadow:"0 1px 3px rgba(0,0,0,.2)",
                  }}/>
                </label>
                <button onClick={() => deleteAlerte(a.id)} style={{
                  border:"none", background:"transparent", cursor:"pointer",
                  color:"#ef4444", display:"flex", alignItems:"center", padding:4,
                }}>
                  <X size={15}/>
                </button>
              </div>
            ))}
          </div>
        )}

        <Tip>
          Les alertes actives vérifient les nouvelles offres à chaque connexion et vous avertissent par notification.
        </Tip>
      </Section>

      {/* ════ 5. LANGUE ════ */}
      <Section icon={<Globe size={18}/>} color="#10b981" title="Langue de l'interface" desc="Choisissez la langue d'affichage de la plateforme">
        <div style={{ display:"flex", flexWrap:"wrap", gap:10 }}>
          {LANGUAGES.map(l => (
            <button key={l.code} onClick={() => changeLang(l.code)} style={{
              padding:"10px 18px", borderRadius:12, fontFamily:"inherit",
              fontSize:14, fontWeight: lang===l.code ? 700 : 500,
              cursor:"pointer", transition:"all .2s",
              border: lang===l.code ? "2.5px solid #10b981" : "2px solid #e2e8f0",
              background: lang===l.code ? "rgba(16,185,129,.08)" : "#fafafa",
              color: lang===l.code ? "#10b981" : "#64748b",
              display:"flex", alignItems:"center", gap:8,
            }}>
              <span style={{ fontSize:18 }}>{l.flag}</span>
              {l.label}
              {lang===l.code && <Check size={14} color="#10b981"/>}
            </button>
          ))}
        </div>
        <Tip>Le changement de langue est immédiat et synchronisé avec votre compte.</Tip>
      </Section>

      {/* ════ 5. SUPPRIMER LE COMPTE ════ */}
      <Section icon={<Trash2 size={18}/>} color="#ef4444" title="Zone de danger" desc="Actions irréversibles sur votre compte">

        {/* Étape 0 : bouton initial */}
        {deleteStep === 0 && (
          <div style={{
            border:"1.5px solid #fecaca", borderRadius:14, padding:"18px 20px",
            background:"#fff5f5", display:"flex", alignItems:"center",
            justifyContent:"space-between", flexWrap:"wrap", gap:12,
          }}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <ShieldAlert size={22} color="#ef4444"/>
              <div>
                <div style={{ fontWeight:700, fontSize:14, color:"#dc2626" }}>Supprimer mon compte</div>
                <div style={{ fontSize:13, color:"#64748b" }}>
                  Toutes vos données (profil, CV, candidatures) seront définitivement supprimées.
                </div>
              </div>
            </div>
            <button onClick={() => setDeleteStep(1)} style={{
              padding:"10px 18px", borderRadius:10, border:"2px solid #ef4444",
              background:"#fff", color:"#ef4444", fontWeight:700, fontSize:13,
              cursor:"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", gap:6,
            }}>
              <Trash2 size={14}/> Supprimer
            </button>
          </div>
        )}

        {/* Étape 1 : confirmation */}
        {deleteStep === 1 && (
          <div style={{ border:"2px solid #ef4444", borderRadius:14, padding:"22px 24px", background:"#fff5f5" }}>
            <div style={{ fontWeight:700, fontSize:15, color:"#dc2626", marginBottom:8 }}>
              ⚠️ Êtes-vous vraiment sûr ?
            </div>
            <p style={{ fontSize:13, color:"#64748b", marginBottom:18, lineHeight:1.6 }}>
              Cette action est <strong>irréversible</strong>. Votre profil, vos CV, vos candidatures
              et toutes vos données seront définitivement supprimés. Aucune récupération ne sera possible.
            </p>
            <div style={{ display:"flex", gap:10 }}>
              <button onClick={() => setDeleteStep(0)} style={{
                padding:"10px 20px", borderRadius:10, border:"2px solid #e2e8f0",
                background:"#fff", fontWeight:600, fontSize:13, cursor:"pointer", fontFamily:"inherit",
              }}>Annuler</button>
              <button onClick={() => setDeleteStep(2)} style={{
                padding:"10px 20px", borderRadius:10, border:"none",
                background:"#ef4444", color:"#fff", fontWeight:700, fontSize:13,
                cursor:"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", gap:6,
              }}>
                Oui, continuer <ChevronRight size={14}/>
              </button>
            </div>
          </div>
        )}

        {/* Étape 2 : saisie mot de passe */}
        {deleteStep === 2 && (
          <div style={{ border:"2px solid #ef4444", borderRadius:14, padding:"22px 24px", background:"#fff5f5" }}>
            <div style={{ fontWeight:700, fontSize:15, color:"#dc2626", marginBottom:6 }}>
              🔒 Confirmez avec votre mot de passe
            </div>
            <p style={{ fontSize:13, color:"#64748b", marginBottom:16 }}>
              Entrez votre mot de passe actuel pour confirmer la suppression définitive.
            </p>
            <div className="dc-field" style={{ maxWidth:360 }}>
              <label>Mot de passe</label>
              <input
                type="password"
                placeholder="••••••••"
                value={deletePassword}
                onChange={e => setDeletePassword(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleDeleteAccount()}
              />
            </div>
            <div style={{ display:"flex", gap:10, marginTop:4 }}>
              <button onClick={() => { setDeleteStep(0); setDeletePassword(""); }} style={{
                padding:"10px 20px", borderRadius:10, border:"2px solid #e2e8f0",
                background:"#fff", fontWeight:600, fontSize:13, cursor:"pointer", fontFamily:"inherit",
              }}>Annuler</button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleting || !deletePassword}
                style={{
                  padding:"10px 22px", borderRadius:10, border:"none",
                  background: deleting ? "#fca5a5" : "#ef4444",
                  color:"#fff", fontWeight:700, fontSize:13, fontFamily:"inherit",
                  cursor: deleting||!deletePassword ? "not-allowed" : "pointer",
                  display:"flex", alignItems:"center", gap:6,
                }}
              >
                <Trash2 size={14}/>
                {deleting ? "Suppression..." : "Supprimer définitivement"}
              </button>
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}