import React, { useState, useEffect } from "react";
import api from "../../api/axiosConfig";
import { toast } from "react-toastify";
import { X, Mail, MapPin, Briefcase, Users, FileText, Link, Star, Globe } from "lucide-react";
import { EntLogo } from "./AdminShared";

// ══════════════════════════════════════════════════════════════
// Modal Détail Entreprise
// ══════════════════════════════════════════════════════════════
export function EntrepriseDetailModal({ userId, onClose }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        // ── 1. Infos de base depuis /entreprises/:userId ──
        let base = null;
        try {
          const r = await api.get(`/entreprises/${userId}`);
          base = r.data;
        } catch {
          // fallback : chercher dans la liste admin
          try {
            const r = await api.get(`/admin/all`);
            base = (r.data || []).find(e =>
              String(e.id) === String(userId) || String(e.userId) === String(userId)
            ) || null;
          } catch { base = null; }
        }

        if (!base) { setData(null); return; }

        // ── 2. Offres de cette entreprise ──
        let offres = [];
        try {
          const r = await api.get(`/offres/entreprise/${userId}`);
          offres = r.data || [];
        } catch { offres = []; }

        // ── 3. Pour chaque offre, compter les candidatures ──
        const offresEnrichies = await Promise.all(
          offres.map(async (o) => {
            if (o.nbCandidatures != null) return o;
            try {
              const r = await api.get(`/candidatures/entreprise/${o.id}`);
              return { ...o, nbCandidatures: (r.data || []).length };
            } catch {
              return { ...o, nbCandidatures: 0 };
            }
          })
        );

        // ── 4. Stats dérivées ──
        const totalCandidatures = offresEnrichies.reduce((s, o) => s + (o.nbCandidatures || 0), 0);
        const nbAcceptees = offresEnrichies.reduce((s, o) => {
          // compte depuis les candidatures si disponible
          return s;
        }, base.nbAcceptees ?? 0);

        setData({
          ...base,
          offres: offresEnrichies,
          nombreOffres: offres.length,
          totalCandidatures,
          nbAcceptees,
          nbEnAttente: base.nbEnAttente ?? totalCandidatures,
        });
      } catch (err) {
        console.error("EntrepriseDetailModal load error:", err);
        toast.error("Erreur chargement détails entreprise");
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId]);

  const field = (label, val, span = false) => (
    <div className="ad-detail-field" style={span ? { gridColumn:"span 2" } : {}}>
      <div className="ad-detail-field-label">{label}</div>
      <div className={`ad-detail-field-val ${!val ? "empty" : ""}`}>{val || "Non renseigné"}</div>
    </div>
  );

  return (
    <div className="ad-overlay" onClick={onClose}>
      <div className="ad-detail-modal" onClick={e => e.stopPropagation()}>
        <button className="ad-modal-close" style={{ top:16, right:16, zIndex:2, position:"absolute" }} onClick={onClose}><X size={16}/></button>

        {loading && <div style={{ padding:80, textAlign:"center", color:"#64748b" }}>Chargement...</div>}
        {!loading && !data && <div style={{ padding:80, textAlign:"center", color:"#ef4444" }}>Erreur de chargement</div>}

        {!loading && data && (<>
          <div className="ad-detail-hero">
            <div style={{ display:"flex", alignItems:"center", gap:16 }}>
              <EntLogo id={data.userId || userId} nom={data.nomEntreprise || data.email} size={72} radius={18}/>
              <div style={{ flex:1 }}>
                <div className="ad-detail-hero-name">{data.nomEntreprise || "Entreprise sans nom"}</div>
                <div className="ad-detail-hero-email">{data.email}</div>
                <div className="ad-detail-hero-tags">
                  {data.secteur && <span className="ad-detail-hero-tag"><Briefcase size={11}/>{data.secteur}</span>}
                  {data.ville   && <span className="ad-detail-hero-tag"><MapPin size={11}/>{data.ville}{data.pays ? `, ${data.pays}` : ""}</span>}
                  {data.taille  && <span className="ad-detail-hero-tag"><Users size={11}/>{data.taille} employés</span>}
                  <span className="ad-detail-hero-tag" style={{ color:data.validated?"#34d399":"#fbbf24", borderColor:data.validated?"rgba(52,211,153,0.3)":"rgba(251,191,36,0.3)" }}>
                    {data.validated ? "✓ Validé" : "⏳ En attente"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="ad-detail-body">
            <div className="ad-detail-stats">
              {[
                { val:data.nombreOffres,      color:"#26c1c9", label:"Offres" },
                { val:data.totalCandidatures, color:"#F28C28", label:"Candidatures" },
                { val:data.nbAcceptees,       color:"#10b981", label:"Acceptées" },
                { val:data.nbEnAttente,       color:"#f59e0b", label:"En attente" },
              ].map(s => (
                <div key={s.label} className="ad-detail-stat">
                  <div className="ad-detail-stat-val" style={{ color:s.color }}>{s.val}</div>
                  <div className="ad-detail-stat-label">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="ad-detail-section">
              <div className="ad-detail-section-title"><Mail size={14}/> Contact & Coordonnées</div>
              <div className="ad-detail-grid">
                {field("Email compte",     data.email)}
                {field("Email entreprise", data.emailEntreprise)}
                {field("Téléphone",        data.telephone)}
                {field("Site web",         data.siteWeb)}
                {field("Responsable RH",   data.responsableRH)}
                {field("Membre depuis",    data.dateCreation
                  ? new Date(data.dateCreation).toLocaleDateString("fr-FR", { day:"numeric", month:"long", year:"numeric" })
                  : null)}
              </div>
            </div>

            <div className="ad-detail-section">
              <div className="ad-detail-section-title"><MapPin size={14}/> Localisation</div>
              <div className="ad-detail-grid">
                {field("Ville",   data.ville)}
                {field("Pays",    data.pays)}
                {field("Adresse", data.adresse, true)}
              </div>
            </div>

            {data.description && (
              <div className="ad-detail-section">
                <div className="ad-detail-section-title"><FileText size={14}/> Description</div>
                <div className="ad-detail-desc">{data.description}</div>
              </div>
            )}

            {data.offres?.length > 0 && (
              <div className="ad-detail-section">
                <div className="ad-detail-section-title"><Briefcase size={14}/> Offres publiées ({data.offres.length})</div>
                {data.offres.map(o => (
                  <div key={o.id} className="ad-offre-row">
                    <div className="ad-offre-row-title">{o.titre}</div>
                    <span className="ad-offre-row-meta">{o.nbCandidatures ?? 0} candidature(s)</span>
                    <span className={o.statut === "ouverte" ? "ad-offre-badge-open" : "ad-offre-badge-closed"}>
                      {o.statut === "ouverte" ? "✅ Ouverte" : "🔒 Fermée"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>)}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// Modal Détail Candidat
// ══════════════════════════════════════════════════════════════
export function CandidatDetailModal({ userId, onClose }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        // ── 1. Infos candidat depuis /candidats/:userId ──
        let base = null;
        try {
          const r = await api.get(`/candidats/${userId}`);
          base = r.data;
        } catch {
          try {
            const r = await api.get(`/admin/candidats`);
            base = (r.data || []).find(c =>
              String(c.id) === String(userId) || String(c.userId) === String(userId)
            ) || null;
          } catch { base = null; }
        }

        if (!base) { setData(null); return; }

        // ── 2. Candidatures du candidat ──
        let candidatures = [];
        try {
          const candId = base.id || base.userId || userId;
          const r = await api.get(`/candidatures/candidat/${candId}`);
          candidatures = r.data || [];
        } catch { candidatures = []; }

        // ── 3. Stats dérivées ──
        const totalCandidatures = candidatures.length;
        const nbAcceptees = candidatures.filter(c => c.statut === "ACCEPTEE").length;
        const nbRefusees  = candidatures.filter(c => c.statut === "REFUSEE").length;

        setData({ ...base, candidatures, totalCandidatures, nbAcceptees, nbRefusees });
      } catch (err) {
        console.error("CandidatDetailModal load error:", err);
        toast.error("Erreur chargement détails candidat");
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId]);

  const field = (label, val, span = false) => (
    <div className="ad-detail-field" style={span ? { gridColumn:"span 2" } : {}}>
      <div className="ad-detail-field-label">{label}</div>
      <div className={`ad-detail-field-val ${!val ? "empty" : ""}`}>{val || "Non renseigné"}</div>
    </div>
  );

  const initials = data
    ? [(data.prenom||"")[0], (data.nom||"")[0]].filter(Boolean).join("").toUpperCase() || (data.email||"?")[0].toUpperCase()
    : "?";

  const statutBadge = s => {
    if (s === "ACCEPTEE") return { bg:"rgba(16,185,129,0.1)", color:"#10b981", label:"✅ Acceptée" };
    if (s === "REFUSEE")  return { bg:"rgba(239,68,68,0.1)",  color:"#ef4444", label:"❌ Refusée"  };
    return { bg:"rgba(245,158,11,0.1)", color:"#f59e0b", label:"⏳ En attente" };
  };

  return (
    <div className="ad-overlay" onClick={onClose}>
      <div className="ad-detail-modal" onClick={e => e.stopPropagation()}>
        <button className="ad-modal-close" style={{ top:16, right:16, zIndex:2, position:"absolute" }} onClick={onClose}><X size={16}/></button>

        {loading && <div style={{ padding:80, textAlign:"center", color:"#64748b" }}>Chargement...</div>}
        {!loading && !data && <div style={{ padding:80, textAlign:"center", color:"#ef4444" }}>Erreur de chargement</div>}

        {!loading && data && (<>
          <div className="ad-detail-hero">
            <div style={{ display:"flex", alignItems:"center", gap:16 }}>
              <div style={{ width:72, height:72, borderRadius:18, background:"linear-gradient(135deg,#3730a3,#F28C28)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:26, fontWeight:900, color:"#fff", flexShrink:0 }}>
                {initials}
              </div>
              <div style={{ flex:1 }}>
                <div className="ad-detail-hero-name">
                  {data.prenom && data.nom ? `${data.prenom} ${data.nom}` : data.email}
                </div>
                <div className="ad-detail-hero-email">{data.email}</div>
                <div className="ad-detail-hero-tags">
                  {data.ville       && <span className="ad-detail-hero-tag"><MapPin size={11}/>{data.ville}</span>}
                  {data.nationalite && <span className="ad-detail-hero-tag"><Globe size={11}/>{data.nationalite}</span>}
                  <span className="ad-detail-hero-tag" style={{ color:data.emailVerifie?"#34d399":"#fbbf24", borderColor:data.emailVerifie?"rgba(52,211,153,0.3)":"rgba(251,191,36,0.3)" }}>
                    {data.emailVerifie ? "✓ Email vérifié" : "⚠️ Non vérifié"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="ad-detail-body">
            <div className="ad-cand-stats">
              <div className="ad-detail-stat"><div className="ad-detail-stat-val" style={{ color:"#F28C28" }}>{data.totalCandidatures}</div><div className="ad-detail-stat-label">Candidatures</div></div>
              <div className="ad-detail-stat"><div className="ad-detail-stat-val" style={{ color:"#10b981" }}>{data.nbAcceptees}</div><div className="ad-detail-stat-label">Acceptées</div></div>
              <div className="ad-detail-stat"><div className="ad-detail-stat-val" style={{ color:"#ef4444" }}>{data.nbRefusees}</div><div className="ad-detail-stat-label">Refusées</div></div>
            </div>

            <div className="ad-detail-section">
              <div className="ad-detail-section-title"><Users size={14}/> Informations personnelles</div>
              <div className="ad-detail-grid">
                {field("Prénom",    data.prenom)}
                {field("Nom",       data.nom)}
                {field("Téléphone", data.telephone)}
                {field("Ville",     data.ville)}
                {field("Nationalité", data.nationalite)}
                {field("Membre depuis", data.dateCreation
                  ? new Date(data.dateCreation).toLocaleDateString("fr-FR", { day:"numeric", month:"long", year:"numeric" })
                  : null)}
              </div>
            </div>

            {data.linkedin && (
              <div className="ad-detail-section">
                <div className="ad-detail-section-title"><Link size={14}/> LinkedIn</div>
                <div className="ad-detail-field">
                  <a href={data.linkedin} target="_blank" rel="noreferrer" style={{ color:"#0891b2", fontWeight:600, fontSize:14, textDecoration:"none" }}>{data.linkedin}</a>
                </div>
              </div>
            )}

            {data.competences && (
              <div className="ad-detail-section">
                <div className="ad-detail-section-title"><Star size={14}/> Compétences</div>
                <div className="ad-competences">
                  {data.competences.split(",").map((c, i) => <span key={i} className="ad-competence-tag">{c.trim()}</span>)}
                </div>
              </div>
            )}

            {data.candidatures?.length > 0 && (
              <div className="ad-detail-section">
                <div className="ad-detail-section-title"><FileText size={14}/> Candidatures récentes</div>
                {data.candidatures.slice(0, 8).map((c, i) => {
                  const s = statutBadge(c.statut);
                  return (
                    <div key={i} className="ad-offre-row">
                      <div className="ad-offre-row-title">Offre #{c.offreId || c.id}</div>
                      {c.dateEnvoi && <span className="ad-offre-row-meta">{new Date(c.dateEnvoi).toLocaleDateString("fr-FR")}</span>}
                      {c.score != null && <span style={{ fontSize:12, fontWeight:800, color:c.score>=70?"#10b981":c.score>=40?"#f59e0b":"#ef4444" }}>{Math.round(c.score)}%</span>}
                      <span style={{ background:s.bg, color:s.color, padding:"3px 10px", borderRadius:7, fontSize:11, fontWeight:700 }}>{s.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>)}
      </div>
    </div>
  );
}