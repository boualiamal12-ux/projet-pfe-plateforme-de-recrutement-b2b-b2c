// ============================================================
// ProfilEntreprise.jsx — Infos société + logo
// ============================================================
import React from "react";
import { Building2, Upload, Edit3, Save } from "lucide-react";

export default function ProfilEntreprise({
  profilForm,
  setProfilForm,
  profilEdit,
  setProfilEdit,
  savingProfil,
  handleSaveProfil,
  currentLogo,
  logoInputRef,
  userEmail,
}) {
  const fields = [
    { label: "Nom de l'entreprise", key: "nomEntreprise", ph: "ex: Orange Tunisie" },
    { label: "Secteur d'activité", key: "secteur", ph: "ex: Télécommunications" },
    { label: "Ville", key: "ville", ph: "ex: Tunis" },
    { label: "Téléphone", key: "telephone", ph: "ex: +216 71 XXX XXX" },
    { label: "Responsable RH", key: "responsableRH", ph: "ex: Nom Prénom" },
    { label: "Site web", key: "siteWeb", ph: "ex: https://orange.tn" },
  ];

  return (
    <>
      <header className="go-header">
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {currentLogo && <img src={currentLogo} alt="Logo" style={{ width: 52, height: 52, borderRadius: 14, objectFit: "cover", border: "2px solid #e2e8f0" }} />}
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.5px" }}>Mon entreprise 🏢</h1>
            <p style={{ color: "#64748b", fontSize: 14, marginTop: 4 }}>Gérez les informations de votre entreprise</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {profilEdit ? (
            <>
              <button onClick={handleSaveProfil} disabled={savingProfil} className="go-btn-add">
                <Save size={16} />{savingProfil ? "Sauvegarde..." : "Sauvegarder"}
              </button>
              <button onClick={() => setProfilEdit(false)} style={{ padding: "10px 18px", borderRadius: 10, border: "2px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600, color: "#64748b", fontFamily: "inherit" }}>Annuler</button>
            </>
          ) : (
            <button onClick={() => setProfilEdit(true)} style={{ padding: "10px 18px", borderRadius: 10, border: "2px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600, color: "#64748b", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 8 }}>
              <Edit3 size={16} /> Modifier
            </button>
          )}
        </div>
      </header>

      <div className="go-profil-card">
        {/* Logo */}
        <div style={{ marginBottom: 28, paddingBottom: 28, borderBottom: "2px solid #f1f5f9" }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#475569", marginBottom: 12 }}>Logo de l'entreprise</label>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            {currentLogo
              ? <img src={currentLogo} alt="Logo" style={{ width: 72, height: 72, borderRadius: 16, objectFit: "cover", border: "2px solid #e2e8f0" }} />
              : <div style={{ width: 72, height: 72, borderRadius: 16, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" }}><Building2 size={28} color="#94a3b8" /></div>}
            <button onClick={() => logoInputRef.current?.click()} style={{ padding: "10px 18px", borderRadius: 10, border: "2px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 13, fontFamily: "inherit", display: "flex", alignItems: "center", gap: 8, color: "#475569" }}>
              <Upload size={14} /> Changer le logo
            </button>
          </div>
        </div>

        {/* Champs */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {fields.map(f => (
            <div key={f.key} className="go-field">
              <label>{f.label}</label>
              <input value={profilForm[f.key] || ""} disabled={!profilEdit} placeholder={f.ph}
                onChange={e => setProfilForm({ ...profilForm, [f.key]: e.target.value })} />
            </div>
          ))}
          <div className="go-field">
            <label>Taille de l'entreprise</label>
            <select
              value={profilForm.taille || ""}
              disabled={!profilEdit}
              onChange={e => setProfilForm({ ...profilForm, taille: e.target.value })}
              style={{ opacity: !profilEdit ? 0.6 : 1 }}
            >
              <option value="">— Sélectionner —</option>
              <option value="1-10">1 – 10 employés</option>
              <option value="11-50">11 – 50 employés</option>
              <option value="51-200">51 – 200 employés</option>
              <option value="201-500">201 – 500 employés</option>
              <option value="501-1000">501 – 1 000 employés</option>
              <option value="+1000">+1 000 employés</option>
            </select>
          </div>
          <div className="go-field" style={{ gridColumn: "span 2" }}>
            <label>Adresse</label>
            <input value={profilForm.adresse || ""} disabled={!profilEdit} placeholder="ex: Avenue Mohamed V, Tunis"
              onChange={e => setProfilForm({ ...profilForm, adresse: e.target.value })} />
          </div>
          <div className="go-field" style={{ gridColumn: "span 2" }}>
            <label>Email</label>
            <input value={userEmail || ""} disabled />
          </div>
        </div>
      </div>
    </>
  );
}