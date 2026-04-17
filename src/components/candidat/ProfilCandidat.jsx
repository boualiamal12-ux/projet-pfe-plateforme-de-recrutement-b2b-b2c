// ============================================================
// ProfilCandidat.jsx — Profil candidat + photo + édition
// ============================================================
import React from "react";
import { Edit, Save, Camera, X } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

export default function ProfilCandidat({
  profilForm,
  setProfilForm,
  editMode,
  setEditMode,
  handleSaveProfil,
  fetchProfil,
  photoInputRef,
  handlePhotoChange,
  currentPhoto,
  initiales,
  nomAffiche,
  userEmail,
}) {
  const { t } = useLanguage();
  return (
    <>
      <header className="dc-header">
        <div>
          <h1 className="dc-title">{t("candidat.mon_profil")} 👤</h1>
          <p className="dc-subtitle">{t("candidat.modifier")} {t("candidat.nom").toLowerCase()}...</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {editMode
            ? <>
              <button className="dc-btn-save" onClick={handleSaveProfil}><Save size={16} /> {t("candidat.enregistrer")}</button>
              <button className="dc-btn-edit" onClick={() => { setEditMode(false); fetchProfil(); }}><X size={16} /> {t("candidat.annuler")}</button>
            </>
            : <button className="dc-btn-edit" onClick={() => setEditMode(true)}><Edit size={16} /> {t("candidat.modifier")}</button>
          }
        </div>
      </header>

      <div className="dc-profil-card">
        <input ref={photoInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handlePhotoChange} />

        <div className="dc-photo-wrap">
          {currentPhoto
            ? <img src={currentPhoto} alt="Photo" className="dc-photo-img" />
            : <div className="dc-photo-avatar">{initiales}</div>
          }
          <div className="dc-photo-btn" onClick={() => photoInputRef.current?.click()}>
            <Camera size={14} color="#fff" />
          </div>
          <div className="dc-photo-hover-card">
            {currentPhoto
              ? <img src={currentPhoto} alt="Photo" className="dc-hover-img" />
              : <div className="dc-hover-avatar">{initiales}</div>
            }
            <div>
              <div className="dc-hover-name">{nomAffiche}</div>
              <div className="dc-hover-role">Candidat</div>
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div className="dc-field">
            <label>{t("candidat.prenom")}</label>
            <input value={profilForm.prenom} disabled={!editMode} onChange={e => setProfilForm({ ...profilForm, prenom: e.target.value })} />
          </div>
          <div className="dc-field">
            <label>{t("candidat.nom")}</label>
            <input value={profilForm.nom} disabled={!editMode} onChange={e => setProfilForm({ ...profilForm, nom: e.target.value })} />
          </div>
          <div className="dc-field">
            <label>{t("candidat.telephone")}</label>
            <input value={profilForm.telephone} disabled={!editMode} placeholder="+216 XX XXX XXX" onChange={e => setProfilForm({ ...profilForm, telephone: e.target.value })} />
          </div>
          <div className="dc-field">
            <label>{t("candidat.ville")}</label>
            <input value={profilForm.ville} disabled={!editMode} onChange={e => setProfilForm({ ...profilForm, ville: e.target.value })} />
          </div>
          <div className="dc-field">
            <label>{t("candidat.nationalite")}</label>
            <input value={profilForm.nationalite} disabled={!editMode} onChange={e => setProfilForm({ ...profilForm, nationalite: e.target.value })} />
          </div>
          <div className="dc-field">
            <label>{t("candidat.linkedin")}</label>
            <input value={profilForm.linkedin} disabled={!editMode} placeholder="https://linkedin.com/in/..." onChange={e => setProfilForm({ ...profilForm, linkedin: e.target.value })} />
          </div>
          <div className="dc-field" style={{ gridColumn: "span 2" }}>
            <label>Email</label>
            <input value={userEmail || ""} disabled />
          </div>
        </div>
      </div>
    </>
  );
}
