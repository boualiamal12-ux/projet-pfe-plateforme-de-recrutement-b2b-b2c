import React, { useState, useEffect } from "react";
import { RefreshCw, Download, TrendingUp, TrendingDown, Users, Briefcase, FileText, Mail, Calendar } from "lucide-react";
import { API } from "./adminStyles";
import axios from "axios";
import { toast } from "react-toastify";

export default function StatistiquesPage({ stats, entreprises = [], onRefresh }) {
  const [period, setPeriod] = useState("12months");
  const [evolutionData, setEvolutionData] = useState([]);
  const [loadingEvo, setLoadingEvo] = useState(false);
  const [inscriptionsRecentes, setInscriptionsRecentes] = useState([]);
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (stats) {
      fetchEvolution();
      fetchRecentInscriptions();
    }
  }, [period, stats]);

  const fetchEvolution = async () => {
    setLoadingEvo(true);
    try {
      let filtered = Array.isArray(stats.evolutionInscriptions) ? stats.evolutionInscriptions : [];
      if (period === "7days") {
        filtered = filtered.slice(-1);
      } else if (period === "30days") {
        filtered = filtered.slice(-2);
      }
      setEvolutionData(filtered);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingEvo(false);
    }
  };

  const fetchRecentInscriptions = async () => {
    try {
      const [entRes, candRes] = await Promise.all([
        axios.get(`${API}/admin/all`, { headers: { Authorization: token } }),
        axios.get(`${API}/admin/candidats`, { headers: { Authorization: token } })
      ]);

      const entreprisesList = Array.isArray(entRes.data) ? entRes.data : [];
      const candidatsList = Array.isArray(candRes.data) ? candRes.data : [];

      const entreprises = entreprisesList
        .sort((a, b) => new Date(b.dateCreation) - new Date(a.dateCreation))
        .slice(0, 5)
        .map(e => ({ type: "entreprise", nom: e.nomEntreprise || e.email, date: e.dateCreation, email: e.email }));

      const candidats = candidatsList
        .sort((a, b) => new Date(b.dateCreation) - new Date(a.dateCreation))
        .slice(0, 5)
        .map(c => ({ type: "candidat", nom: c.prenom && c.nom ? `${c.prenom} ${c.nom}` : c.email, date: c.dateCreation, email: c.email }));

      const all = [...entreprises, ...candidats]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 8);
      setInscriptionsRecentes(all);
    } catch (err) {
      console.error("Erreur chargement inscriptions récentes:", err);
      setInscriptionsRecentes([]);
    }
  };

  const exportStatsCSV = () => {
    if (!stats) return;
    const rows = [
      ["Métrique", "Valeur"],
      ["Entreprises", stats.totalEntreprises],
      ["Candidats", stats.totalCandidats],
      ["Offres", stats.totalOffres],
      ["Candidatures", stats.totalCandidatures],
      ["Acceptées", stats.repartitionStatuts?.ACCEPTEE || 0],
      ["En attente", stats.repartitionStatuts?.EN_ATTENTE || 0],
      ["Refusées", stats.repartitionStatuts?.REFUSEE || 0],
      ...(stats.topEntreprises?.map(e => [`Top: ${e.nom}`, e.nbOffres]) || [])
    ];
    const csv = rows.map(row => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `stats_${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
    toast.info("Export CSV lancé");
  };

  if (!stats) return (
    <div style={{ padding:"40px", textAlign:"center", color:"#64748b" }}>
      Chargement des statistiques...
    </div>
  );

  // ── Stats entreprises ──
  const entValidees    = entreprises.filter(e => e.validated).length;
  const entEnAttente   = entreprises.filter(e => !e.validated).length;
  const totalEnt       = entreprises.length;

  // Répartition par secteur (top 5)
  const secteurMap = {};
  entreprises.forEach(e => {
    const s = e.secteur || "Non renseigné";
    secteurMap[s] = (secteurMap[s] || 0) + 1;
  });
  const secteurs = Object.entries(secteurMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxSecteur = secteurs.length > 0 ? secteurs[0][1] : 1;

  // Répartition par taille
  const tailleMap = {};
  entreprises.forEach(e => {
    const t = e.taille || "Non renseignée";
    tailleMap[t] = (tailleMap[t] || 0) + 1;
  });
  const tailles = Object.entries(tailleMap).sort((a, b) => b[1] - a[1]);

  const totalCandidatures = (stats.repartitionStatuts?.ACCEPTEE||0) + (stats.repartitionStatuts?.REFUSEE||0) + (stats.repartitionStatuts?.EN_ATTENTE||0);
  const pct = val => totalCandidatures > 0 ? Math.round((val / totalCandidatures) * 100) : 0;
  const topList = stats.topEntreprises || [];
  const maxOffres = Math.max(...topList.map(e => e.nbOffres || 0), 1);
  const evol = evolutionData.length ? evolutionData : (Array.isArray(stats.evolutionInscriptions) ? stats.evolutionInscriptions : []);
  const maxEvol = Math.max(...evol.map(e => (Number(e.entreprises)||0) + (Number(e.candidats)||0)), 1);

  const getGrowth = (arr, key) => {
    if (arr.length < 2) return 0;
    const last = Number(arr[arr.length-1][key]) || 0;
    const prev = Number(arr[arr.length-2][key]) || 0;
    if (prev === 0) return last > 0 ? 100 : 0;
    return Math.round(((last - prev) / prev) * 100);
  };
  const entGrowth = getGrowth(evol, "entreprises");
  const candGrowth = getGrowth(evol, "candidats");

  return (
    <>
      <header className="ad-topbar">
        <div>
          <h1 className="ad-page-title">Statistiques <span>globales</span></h1>
          <p className="ad-page-sub">Vue d'ensemble et tendances</p>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ display: "flex", gap: 6, background: "#f1f5f9", borderRadius: 12, padding: 4 }}>
            {[
              { value: "7days", label: "7j" },
              { value: "30days", label: "30j" },
              { value: "12months", label: "12 mois" }
            ].map(opt => (
              <button key={opt.value} onClick={() => setPeriod(opt.value)}
                style={{ padding: "6px 14px", borderRadius: 9, border: "none", background: period === opt.value ? "#fff" : "transparent", color: period === opt.value ? "#0f172a" : "#64748b", fontWeight: 700, fontSize: 12, cursor: "pointer", boxShadow: period === opt.value ? "0 1px 4px rgba(0,0,0,0.05)" : "none" }}>
                {opt.label}
              </button>
            ))}
          </div>
          <button className="ad-filter-btn" onClick={exportStatsCSV}><Download size={14}/> Export CSV</button>
          <button className="ad-filter-btn" onClick={onRefresh}><RefreshCw size={14}/> Actualiser</button>
        </div>
      </header>

      {/* KPIs avec croissance */}
      <div className="ad-stats-4">
        {[
          { label:"Entreprises", val:stats.totalEntreprises, icon:"🏢", color:"#26c1c9", growth: entGrowth },
          { label:"Candidats",   val:stats.totalCandidats,   icon:"👤", color:"#F28C28", growth: candGrowth },
          { label:"Offres",      val:stats.totalOffres,      icon:"📋", color:"#10b981", growth: 0 },
          { label:"Candidatures",val:stats.totalCandidatures,icon:"📨", color:"#f59e0b", growth: 0 },
        ].map(s => (
          <div key={s.label} style={{ background:"#fff", borderRadius:"20px", border:"1.5px solid #e2e8f0", padding:"22px 24px", display:"flex", alignItems:"center", gap:"16px" }}>
            <div style={{ fontSize:"28px" }}>{s.icon}</div>
            <div>
              <div style={{ fontSize:"26px", fontWeight:"900", color:s.color }}>{s.val ?? "—"}</div>
              <div style={{ fontSize:"12px", fontWeight:"700", color:"#64748b", textTransform:"uppercase" }}>{s.label}</div>
              {s.growth !== 0 && (
                <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:4 }}>
                  {s.growth > 0 ? <TrendingUp size={12} color="#10b981"/> : <TrendingDown size={12} color="#ef4444"/>}
                  <span style={{ fontSize:11, fontWeight:700, color: s.growth > 0 ? "#10b981" : "#ef4444" }}>
                    {s.growth > 0 ? `+${s.growth}%` : `${s.growth}%`} vs mois préc.
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"24px", marginBottom:"24px" }}>
        {/* Candidatures répartition */}
        <div className="ad-chart-card">
          <div className="ad-chart-title">📊 Répartition candidatures</div>
          {totalCandidatures === 0 ? (
            <p style={{ color:"#94a3b8", fontSize:"13px" }}>Aucune candidature</p>
          ) : (
            <>
              <div className="ad-donut-row">
                {[
                  { val:stats.repartitionStatuts?.ACCEPTEE||0,   color:"#d97820", label:"✅ Acceptées" },
                  { val:stats.repartitionStatuts?.EN_ATTENTE||0, color:"#d97706", label:"⏳ En attente" },
                  { val:stats.repartitionStatuts?.REFUSEE||0,    color:"#dc2626", label:"❌ Refusées" },
                ].map(item => (
                  <div key={item.label} className="ad-donut-item">
                    <div className="ad-donut-val" style={{ color:item.color }}>{item.val}</div>
                    <div className="ad-donut-label">{item.label}</div>
                    <div style={{ fontSize:"13px", color:item.color, fontWeight:"800", marginTop:"4px" }}>{pct(item.val)}%</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:"20px", width:"100%", height:"12px", borderRadius:"99px", overflow:"hidden", display:"flex" }}>
                <div style={{ width:`${pct(stats.repartitionStatuts?.ACCEPTEE||0)}%`, background:"#d97820" }}/>
                <div style={{ width:`${pct(stats.repartitionStatuts?.EN_ATTENTE||0)}%`, background:"#d97706" }}/>
                <div style={{ width:`${pct(stats.repartitionStatuts?.REFUSEE||0)}%`, background:"#dc2626" }}/>
              </div>
            </>
          )}
        </div>

        {/* Top entreprises */}
        <div className="ad-chart-card">
          <div className="ad-chart-title">🏆 Top entreprises (offres publiées)</div>
          {topList.length === 0 ? (
            <p style={{ color:"#94a3b8", fontSize:"13px" }}>Aucune donnée</p>
          ) : topList.map((ent, i) => (
            <div key={ent.id} className="ad-bar-row">
              <div className="ad-bar-label">
                <span style={{ color:"var(--primary)", fontWeight:"800", marginRight:"6px" }}>#{i+1}</span>
                {ent.nom}
              </div>
              <div className="ad-bar-track">
                <div className="ad-bar-fill" style={{ width:`${Math.round(((ent.nbOffres||0)/maxOffres)*100)}%`, background:"var(--primary)" }}/>
              </div>
              <div className="ad-bar-val">{ent.nbOffres}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats entreprises */}
      {totalEnt > 0 && (
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"24px", marginBottom:"24px" }}>
          {/* Statut entreprises */}
          <div className="ad-chart-card">
            <div className="ad-chart-title">🏢 Statut des entreprises</div>
            <div style={{ display:"flex", gap:24, marginBottom:16 }}>
              <div style={{ textAlign:"center" }}>
                <div style={{ fontSize:28, fontWeight:900, color:"#10b981" }}>{entValidees}</div>
                <div style={{ fontSize:12, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Validées</div>
                <div style={{ fontSize:11, fontWeight:700, color:"#10b981", marginTop:2 }}>{totalEnt > 0 ? Math.round((entValidees/totalEnt)*100) : 0}%</div>
              </div>
              <div style={{ textAlign:"center" }}>
                <div style={{ fontSize:28, fontWeight:900, color:"#f59e0b" }}>{entEnAttente}</div>
                <div style={{ fontSize:12, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>En attente</div>
                <div style={{ fontSize:11, fontWeight:700, color:"#f59e0b", marginTop:2 }}>{totalEnt > 0 ? Math.round((entEnAttente/totalEnt)*100) : 0}%</div>
              </div>
              <div style={{ textAlign:"center" }}>
                <div style={{ fontSize:28, fontWeight:900, color:"#26c1c9" }}>{totalEnt}</div>
                <div style={{ fontSize:12, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Total</div>
              </div>
            </div>
            <div style={{ width:"100%", height:12, borderRadius:99, overflow:"hidden", display:"flex" }}>
              <div style={{ width:`${totalEnt > 0 ? Math.round((entValidees/totalEnt)*100) : 0}%`, background:"#10b981", transition:"width 0.5s" }}/>
              <div style={{ width:`${totalEnt > 0 ? Math.round((entEnAttente/totalEnt)*100) : 0}%`, background:"#f59e0b", transition:"width 0.5s" }}/>
            </div>
            <div style={{ display:"flex", gap:16, marginTop:10 }}>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}><div style={{ width:10, height:10, borderRadius:3, background:"#10b981" }}/><span style={{ fontSize:12, color:"#64748b" }}>Validées</span></div>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}><div style={{ width:10, height:10, borderRadius:3, background:"#f59e0b" }}/><span style={{ fontSize:12, color:"#64748b" }}>En attente</span></div>
            </div>

            {/* Répartition par taille */}
            {tailles.length > 0 && (
              <div style={{ marginTop:20 }}>
                <div style={{ fontSize:13, fontWeight:700, color:"#0f172a", marginBottom:8 }}>Taille des entreprises</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                  {tailles.map(([taille, nb]) => (
                    <div key={taille} style={{ background:"#f1f5f9", borderRadius:8, padding:"4px 12px", fontSize:12, fontWeight:700, color:"#475569" }}>
                      {taille} <span style={{ color:"#26c1c9" }}>({nb})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Répartition par secteur */}
          <div className="ad-chart-card">
            <div className="ad-chart-title">🏭 Top secteurs d'activité</div>
            {secteurs.length === 0 ? (
              <p style={{ color:"#94a3b8", fontSize:13 }}>Aucune donnée</p>
            ) : secteurs.map(([secteur, nb], i) => (
              <div key={secteur} className="ad-bar-row">
                <div className="ad-bar-label">
                  <span style={{ color:"var(--primary)", fontWeight:800, marginRight:6 }}>#{i+1}</span>
                  {secteur}
                </div>
                <div className="ad-bar-track">
                  <div className="ad-bar-fill" style={{ width:`${Math.round((nb/maxSecteur)*100)}%`, background:"#26c1c9" }}/>
                </div>
                <div className="ad-bar-val">{nb}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Évolution inscriptions */}
      <div className="ad-chart-card" style={{ marginBottom: 24 }}>
        <div className="ad-chart-title">📈 Évolution des inscriptions ({period === "12months" ? "12 derniers mois" : period === "30days" ? "30 derniers jours" : "7 derniers jours"})</div>
        {loadingEvo ? (
          <p style={{ color:"#94a3b8", fontSize:"13px" }}>Chargement...</p>
        ) : evol.length === 0 ? (
          <p style={{ color:"#94a3b8", fontSize:"13px" }}>Aucune donnée d'inscription</p>
        ) : (
          <>
            <div className="ad-evol-row">
              {evol.map((m, i) => {
                const nbEnt = Number(m.entreprises) || 0;
                const nbCand = Number(m.candidats) || 0;
                const hE = Math.round((nbEnt / maxEvol) * 72);
                const hC = Math.round((nbCand / maxEvol) * 72);
                const moisLabel = m.mois || (m.annee && m.moisNum ? `${m.moisNum}/${m.annee}` : `${m.annee || ""}`);
                return (
                  <div key={i} className="ad-evol-bar-wrap" title={`${moisLabel}: ${nbEnt} ent., ${nbCand} cand.`}>
                    <div style={{ display:"flex", flexDirection:"column", justifyContent:"flex-end", height:"72px", width:"100%", gap:"1px" }}>
                      <div className="ad-evol-bar" style={{ height:`${hC}px`, background:"#F28C28" }}/>
                      <div className="ad-evol-bar" style={{ height:`${hE}px`, background:"var(--primary)" }}/>
                    </div>
                    <div className="ad-evol-month">{moisLabel}</div>
                  </div>
                );
              })}
            </div>
            <div style={{ display:"flex", gap:"20px", marginTop:"12px" }}>
              <div style={{ display:"flex", alignItems:"center", gap:"6px" }}><div style={{ width:"10px", height:"10px", borderRadius:"3px", background:"var(--primary)" }}/><span style={{ fontSize:"12px", color:"#64748b" }}>Entreprises</span></div>
              <div style={{ display:"flex", alignItems:"center", gap:"6px" }}><div style={{ width:"10px", height:"10px", borderRadius:"3px", background:"#F28C28" }}/><span style={{ fontSize:"12px", color:"#64748b" }}>Candidats</span></div>
            </div>
          </>
        )}
      </div>

      {/* Dernières inscriptions */}
      <div className="ad-chart-card">
        <div className="ad-chart-title">🕒 Dernières inscriptions</div>
        {inscriptionsRecentes.length === 0 ? (
          <p style={{ color:"#94a3b8", fontSize:"13px" }}>Aucune inscription récente</p>
        ) : (
          <div style={{ display:"flex", flexDirection:"column", gap: 8 }}>
            {inscriptionsRecentes.map((item, idx) => (
              <div key={idx} style={{ display:"flex", alignItems:"center", gap:12, padding:"8px 12px", background:"#f8fafc", borderRadius:12 }}>
                {item.type === "entreprise" ? <Briefcase size={14} color="#26c1c9"/> : <Users size={14} color="#F28C28"/>}
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:13 }}>{item.nom}</div>
                  <div style={{ fontSize:11, color:"#94a3b8", display:"flex", alignItems:"center", gap:4 }}><Mail size={10}/> {item.email}</div>
                </div>
                <div style={{ fontSize:11, color:"#64748b", display:"flex", alignItems:"center", gap:4 }}><Calendar size={10}/> {item.date ? new Date(item.date).toLocaleDateString("fr-FR") : "—"}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}