// ============================================================
// BlogCandidat.jsx — Lecture des articles conseils emploi
// ============================================================
import React, { useState, useEffect } from "react";
import api from "../../api/axiosConfig";
import { BookOpen, Clock, TrendingUp, Tag, ChevronLeft, Search, X } from "lucide-react";

const CATEGORIES = [
  "Tous",
  "CV & Lettre de motivation",
  "Entretien",
  "Carrière",
  "Marché de l'emploi",
  "Soft Skills",
  "Reconversion",
];

const CAT_COLORS = {
  "CV & Lettre de motivation": { bg: "rgba(242,140,40,0.08)",  color: "#F28C28",  border: "rgba(242,140,40,0.2)" },
  "Entretien":                 { bg: "rgba(38,193,201,0.08)",  color: "#26c1c9",  border: "rgba(38,193,201,0.2)" },
  "Carrière":                  { bg: "rgba(16,185,129,0.08)",  color: "#10b981",  border: "rgba(16,185,129,0.2)" },
  "Marché de l'emploi":        { bg: "rgba(245,158,11,0.08)",  color: "#f59e0b",  border: "rgba(245,158,11,0.2)" },
  "Soft Skills":               { bg: "rgba(236,72,153,0.08)",  color: "#ec4899",  border: "rgba(236,72,153,0.2)" },
  "Reconversion":              { bg: "rgba(239,68,68,0.08)",   color: "#ef4444",  border: "rgba(239,68,68,0.2)" },
};

const DEMO_ARTICLES = [
  {
    id: 1, publie: true, vues: 142,
    titre: "5 erreurs à éviter absolument en entretien d'embauche",
    categorie: "Entretien",
    resume: "Évitez ces pièges classiques qui font échouer même les meilleurs candidats.",
    contenu: `L'entretien d'embauche est souvent le moment décisif de votre recherche d'emploi. Voici les 5 erreurs les plus fréquentes :\n\n1. Arriver sans préparer\nNe pas se renseigner sur l'entreprise est un signal très négatif. Préparez au minimum son activité, ses valeurs et ses actualités récentes.\n\n2. Parler négativement de son ancien employeur\nMême si votre départ s'est mal passé, restez toujours professionnel et positif.\n\n3. Ne pas poser de questions\nUn entretien est un échange. Préparez 3-4 questions pertinentes sur le poste ou l'équipe.\n\n4. Minimiser ses réalisations\nUtilisez des chiffres concrets : "j'ai augmenté les ventes de 20%" est bien plus fort que "j'ai amélioré les ventes".\n\n5. Ne pas faire de suivi\nEnvoyez un email de remerciement dans les 24h après l'entretien. Peu le font, et ça fait la différence.`,
    tempsLecture: 4,
    dateCreation: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 2, publie: true, vues: 98,
    titre: "Comment rédiger un CV qui passe les filtres ATS",
    categorie: "CV & Lettre de motivation",
    resume: "Les systèmes ATS rejettent 75% des CV avant qu'un humain les lise. Voici comment passer ce filtre.",
    contenu: `Les logiciels ATS (Applicant Tracking System) analysent automatiquement votre CV avant qu'un recruteur le voie.\n\nOptimisez votre CV :\n\n• Utilisez les mots-clés exacts de l'offre d'emploi\n• Évitez les tableaux, colonnes et graphiques\n• Choisissez une police simple (Arial, Calibri)\n• Nommez vos sections de façon classique : "Expérience professionnelle", "Formation", "Compétences"\n• Exportez en .docx ou .pdf simple\n\nLa règle d'or : lisibilité avant esthétique.`,
    tempsLecture: 5,
    dateCreation: new Date(Date.now() - 86400000 * 7).toISOString(),
  },
  {
    id: 3, publie: true, vues: 76,
    titre: "Négocier son salaire sans avoir peur : la méthode qui marche",
    categorie: "Carrière",
    resume: "La négociation salariale s'apprend. Voici comment aborder ce moment redouté avec confiance.",
    contenu: `La négociation salariale fait peur à beaucoup. Pourtant, c'est une compétence qui s'apprend.\n\nAvant la négociation :\n• Faites des recherches sur les salaires du marché (LinkedIn Salary, Glassdoor)\n• Préparez vos arguments basés sur votre valeur, pas sur vos besoins\n• Définissez votre fourchette (minimum, cible, idéal)\n\nPendant la négociation :\n• Laissez l'employeur parler en premier si possible\n• Répondez avec une fourchette, pas un chiffre fixe\n• Restez calme, souriant et confiant\n\nAprès une offre :\n• Prenez 24h avant de répondre\n• Négociez les avantages si le salaire est bloqué (jours de télétravail, formation, équipement)`,
    tempsLecture: 5,
    dateCreation: new Date(Date.now() - 86400000 * 10).toISOString(),
  },
  {
    id: 4, publie: true, vues: 61,
    titre: "LinkedIn : optimiser son profil pour être trouvé par les recruteurs",
    categorie: "Marché de l'emploi",
    resume: "Un profil LinkedIn bien optimisé peut générer 5x plus de contacts de recruteurs.",
    contenu: `LinkedIn est devenu incontournable dans la recherche d'emploi. Voici comment optimiser votre profil :\n\nLes éléments clés :\n• Photo professionnelle (sourire naturel, fond neutre)\n• Titre accrocheur avec vos mots-clés métier\n• Résumé en 3 paragraphes : qui vous êtes, ce que vous faites, ce que vous cherchez\n• Expériences détaillées avec des résultats chiffrés\n• Compétences : ajoutez-en 10-15 pertinentes\n\nActiver le signal de recherche :\nDans Paramètres > Préférences d'emploi, activez "Open to Work" en mode privé (visible uniquement des recruteurs).`,
    tempsLecture: 4,
    dateCreation: new Date(Date.now() - 86400000 * 14).toISOString(),
  },
  {
    id: 5, publie: true, vues: 55,
    titre: "Développer ses soft skills pour se démarquer",
    categorie: "Soft Skills",
    resume: "En 2024, les recruteurs valorisent autant les compétences comportementales que techniques.",
    contenu: `Les soft skills sont les compétences comportementales qui font la différence entre deux candidats au même niveau technique.\n\nLes plus recherchées :\n• Communication claire et concise\n• Esprit d'équipe et collaboration\n• Adaptabilité face au changement\n• Gestion du temps et des priorités\n• Pensée critique et résolution de problèmes\n\nComment les développer :\n• Rejoindre des associations ou clubs\n• Prendre la parole en public (Toastmasters)\n• Accepter des projets transverses au travail\n• Lire des livres sur le leadership et la communication`,
    tempsLecture: 3,
    dateCreation: new Date(Date.now() - 86400000 * 18).toISOString(),
  },
  {
    id: 6, publie: true, vues: 44,
    titre: "Se reconvertir à 35 ans : mode d'emploi",
    categorie: "Reconversion",
    resume: "La reconversion professionnelle est possible à tout âge. Voici les étapes pour réussir.",
    contenu: `Changer de carrière à mi-parcours est un défi, mais des milliers de personnes le font chaque année avec succès.\n\nÉtape 1 : Faire le bilan\nIdentifiez vos compétences transférables et ce qui vous motive vraiment.\n\nÉtape 2 : Tester avant de plonger\nFaites du bénévolat, des formations courtes, ou du freelance dans votre nouveau domaine.\n\nÉtape 3 : Former-vous\nDes formations accélérées existent dans presque tous les domaines.\n\nÉtape 4 : Activer votre réseau\nVotre réseau actuel connaît des gens dans votre domaine cible.\n\nÉtape 5 : Soignez votre discours\nPréparez une histoire cohérente qui explique votre reconversion de façon positive.`,
    tempsLecture: 6,
    dateCreation: new Date(Date.now() - 86400000 * 21).toISOString(),
  },
];

export default function BlogCandidat() {
  const [articles,  setArticles]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState("");
  const [filterCat, setFilterCat] = useState("Tous");
  const [selected,  setSelected]  = useState(null);

  useEffect(() => {
    api.get("/blog/public")
      .then(r => setArticles(r.data.filter(a => a.publie)))
      .catch(() => setArticles(DEMO_ARTICLES))
      .finally(() => setLoading(false));
  }, []);

  const filtered = articles.filter(a => {
    const matchSearch = (a.titre || "").toLowerCase().includes(search.toLowerCase())
      || (a.resume || "").toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === "Tous" || a.categorie === filterCat;
    return matchSearch && matchCat;
  });

  // ── Vue lecture ──
  if (selected) {
    const c = CAT_COLORS[selected.categorie] || { bg: "#f1f5f9", color: "#64748b" };
    return (
      <div style={{ maxWidth: 760, margin: "0 auto", animation: "fadeIn 0.3s ease" }}>
        <button onClick={() => setSelected(null)} style={{
          display: "flex", alignItems: "center", gap: 6, background: "none", border: "none",
          color: "#64748b", cursor: "pointer", fontSize: 14, fontWeight: 600,
          marginBottom: 24, padding: "8px 0", fontFamily: "inherit",
        }}>
          <ChevronLeft size={18} /> Retour aux articles
        </button>

        <div style={{ background: "#fff", borderRadius: 24, border: "2px solid #e2e8f0", padding: "40px 48px" }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
            <span style={{ background: c.bg, color: c.color, border: `1px solid ${c.border}`, fontSize: 12, fontWeight: 700, padding: "4px 12px", borderRadius: 8, display: "flex", alignItems: "center", gap: 4 }}>
              <Tag size={10} /> {selected.categorie}
            </span>
            <span style={{ background: "#f8fafc", color: "#64748b", fontSize: 12, fontWeight: 600, padding: "4px 12px", borderRadius: 8, display: "flex", alignItems: "center", gap: 4 }}>
              <Clock size={10} /> {selected.tempsLecture} min de lecture
            </span>
            <span style={{ background: "#f8fafc", color: "#94a3b8", fontSize: 12, fontWeight: 500, padding: "4px 12px", borderRadius: 8, display: "flex", alignItems: "center", gap: 4 }}>
              <TrendingUp size={10} /> {selected.vues || 0} vues
            </span>
          </div>

          <h1 style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", lineHeight: 1.3, marginBottom: 16 }}>
            {selected.titre}
          </h1>

          {selected.resume && (
            <p style={{ fontSize: 16, color: "#26c1c9", fontWeight: 600, marginBottom: 28, fontStyle: "italic", lineHeight: 1.6, paddingBottom: 24, borderBottom: "1.5px solid #e2e8f0" }}>
              {selected.resume}
            </p>
          )}

          <div style={{ fontSize: 15, color: "#374151", lineHeight: 1.9, whiteSpace: "pre-wrap" }}>
            {selected.contenu}
          </div>

          {selected.dateCreation && (
            <div style={{ marginTop: 36, paddingTop: 20, borderTop: "1.5px solid #e2e8f0", fontSize: 13, color: "#94a3b8" }}>
              Publié le {new Date(selected.dateCreation).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Vue liste ──
  return (
    <div style={{ animation: "fadeIn 0.3s ease" }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.5px", marginBottom: 4 }}>
          Conseils & <span style={{ color: "#26c1c9" }}>Ressources</span>
        </h1>
        <p style={{ fontSize: 14, color: "#64748b" }}>
          {articles.length} article{articles.length > 1 ? "s" : ""} pour booster votre carrière
        </p>
      </div>

      {/* Recherche */}
      <div style={{ position: "relative", marginBottom: 16 }}>
        <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher un article..."
          style={{ width: "100%", padding: "12px 12px 12px 42px", borderRadius: 14, border: "2px solid #e2e8f0", background: "#fff", fontSize: 14, fontFamily: "inherit", outline: "none", color: "#0f172a", transition: "0.2s" }}
          onFocus={e => e.target.style.borderColor = "#26c1c9"}
          onBlur={e => e.target.style.borderColor = "#e2e8f0"}
        />
        {search && (
          <button onClick={() => setSearch("")} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}>
            <X size={16} />
          </button>
        )}
      </div>

      {/* Filtres catégories */}
      <div style={{ display: "flex", gap: 8, marginBottom: 28, flexWrap: "wrap" }}>
        {CATEGORIES.map(cat => {
          const c = CAT_COLORS[cat];
          const isActive = filterCat === cat;
          return (
            <button key={cat} onClick={() => setFilterCat(cat)}
              style={{
                padding: "7px 14px", borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: 600,
                fontFamily: "inherit", transition: "0.2s",
                border: isActive && c ? `2px solid ${c.border}` : "2px solid #e2e8f0",
                background: isActive && c ? c.bg : "#fff",
                color: isActive && c ? c.color : isActive ? "#26c1c9" : "#64748b",
              }}>
              {cat}
            </button>
          );
        })}
      </div>

      {/* Articles */}
      {loading ? (
        <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>
          <BookOpen size={32} style={{ marginBottom: 12, color: "#cbd5e1" }} />
          <p>Chargement...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>
          <BookOpen size={32} style={{ marginBottom: 12, color: "#cbd5e1" }} />
          <p style={{ fontWeight: 600 }}>Aucun article trouvé</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 20 }}>
          {filtered.map(art => {
            const c = CAT_COLORS[art.categorie] || { bg: "#f8fafc", color: "#64748b", border: "#e2e8f0" };
            return (
              <div key={art.id}
                onClick={() => setSelected(art)}
                style={{
                  background: "#fff", borderRadius: 20, border: "2px solid #e2e8f0",
                  padding: "24px", cursor: "pointer", transition: "0.25s",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "#26c1c9"; e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "0 12px 30px rgba(38,193,201,0.1)"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}
              >
                <span style={{ background: c.bg, color: c.color, border: `1px solid ${c.border}`, fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 7, display: "inline-flex", alignItems: "center", gap: 4, marginBottom: 14 }}>
                  <Tag size={9} /> {art.categorie}
                </span>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", lineHeight: 1.4, marginBottom: 10 }}>
                  {art.titre}
                </h3>
                {art.resume && (
                  <p style={{ fontSize: 13, color: "#64748b", lineHeight: 1.6, marginBottom: 16 }}>
                    {art.resume}
                  </p>
                )}
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: "#94a3b8", display: "flex", alignItems: "center", gap: 4 }}>
                    <Clock size={11} /> {art.tempsLecture} min
                  </span>
                  <span style={{ fontSize: 12, color: "#94a3b8", display: "flex", alignItems: "center", gap: 4 }}>
                    <TrendingUp size={11} /> {art.vues || 0} vues
                  </span>
                  <span style={{ marginLeft: "auto", fontSize: 12, color: "#26c1c9", fontWeight: 700 }}>
                    Lire →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
