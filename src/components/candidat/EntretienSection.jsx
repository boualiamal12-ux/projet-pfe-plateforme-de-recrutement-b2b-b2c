// ============================================================
// EntretienSection.jsx — Entretiens + Préparation IA (5 questions)
// ============================================================
import React, { useState, useEffect, useRef } from "react";
import {
  CalendarCheck, Clock, Video, MapPin, Phone, Plus, X,
  Edit3, Calendar, Bot, Send, Sparkles, Loader2,
  ChevronDown, ChevronUp, RefreshCw, Lightbulb, Target,
  MessageSquare, CheckCircle2, AlertTriangle, Briefcase, UserCheck, Rocket
} from "lucide-react";
import api from "../../api/axiosConfig";
import { toast } from "react-toastify";

// ── Types & Statuts ──
const TYPES = [
  { value: "VISIO",      label: "Visioconférence", icon: <Video size={14} />,  color: "#26c1c9", bg: "rgba(38,193,201,0.1)" },
  { value: "PRESENTIEL", label: "Présentiel",      icon: <MapPin size={14} />, color: "#a855f7", bg: "rgba(168,85,247,0.1)" },
  { value: "TELEPHONE",  label: "Téléphonique",    icon: <Phone size={14} />,  color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
];

const STATUTS = {
  A_VENIR:  { label: "À venir",  color: "#26c1c9", bg: "rgba(38,193,201,0.1)",  icon: "📅" },
  CONFIRME: { label: "Confirmé", color: "#F28C28", bg: "rgba(242,140,40,0.1)",   icon: "✅" },
  TERMINE:  { label: "Terminé",  color: "#64748b", bg: "rgba(100,116,139,0.1)", icon: "✓"  },
  ANNULE:   { label: "Annulé",   color: "#ef4444", bg: "rgba(239,68,68,0.1)",   icon: "❌" },
};

// ── Badges ──
function TypeBadge({ type }) {
  const t = TYPES.find(t => t.value === type) || TYPES[0];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: t.bg, color: t.color, border: `1px solid ${t.color}22`, borderRadius: 8, padding: "3px 10px", fontSize: 12, fontWeight: 700 }}>
      {t.icon} {t.label}
    </span>
  );
}

function StatutBadge({ statut }) {
  const s = STATUTS[statut] || STATUTS.A_VENIR;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: s.bg, color: s.color, borderRadius: 8, padding: "4px 10px", fontSize: 12, fontWeight: 800 }}>
      {s.icon} {s.label}
    </span>
  );
}

// ══════════════════════════════════════════════════════════════
// ── Section IA Préparation (5 questions personnalisées) ──
// ══════════════════════════════════════════════════════════════
function IaPreparation({ entretien }) {
  const [open, setOpen]         = useState(false);
  const [loading, setLoading]   = useState(false);
  const [questions, setQuestions] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (chatEndRef.current) chatEndRef.current.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  // ── Générer 5 questions personnalisées selon le poste ──
  const handleGenererQuestions = async () => {
    setLoading(true);
    setQuestions(null);
    try {
      const res = await api.post("/ai/questions-entretien", {
        poste: entretien.titre,
        entreprise: entretien.entreprise || "",
        typeEntretien: entretien.type,
        notes: entretien.notes || "",
      });
      
      const data = res.data;
      
      // Structure pour 5 questions organisées par catégorie
      const formattedQuestions = {
        questions_techniques: [],
        questions_experience: [],
        questions_comportementales: [],
        questions_motivation: [],
        questions_projet: [],
        conseils: []
      };
      
      // Organiser les questions par catégorie
      if (data.questions && Array.isArray(data.questions)) {
        data.questions.forEach(q => {
          switch(q.categorie) {
            case "Technique":
              formattedQuestions.questions_techniques.push({
                question: q.question,
                conseil: q.conseil || "Préparez des exemples concrets de projets où vous avez utilisé cette compétence.",
                mots_cles: q.mots_cles || []
              });
              break;
            case "Experience":
              formattedQuestions.questions_experience.push({
                question: q.question,
                conseil: q.conseil || "Utilisez la méthode STAR pour structurer votre réponse.",
                mots_cles: q.mots_cles || []
              });
              break;
            case "Comportementale":
              formattedQuestions.questions_comportementales.push({
                question: q.question,
                conseil: q.conseil || "Donnez un exemple réel avec des résultats mesurables.",
                mots_cles: q.mots_cles || []
              });
              break;
            case "Motivation":
              formattedQuestions.questions_motivation.push({
                question: q.question,
                conseil: q.conseil || "Montrez que vous avez fait des recherches sur l'entreprise.",
                mots_cles: q.mots_cles || []
              });
              break;
            case "Projet":
              formattedQuestions.questions_projet.push({
                question: q.question,
                conseil: q.conseil || "Soyez précis sur votre approche et les technologies utilisées.",
                mots_cles: q.mots_cles || []
              });
              break;
            default:
              formattedQuestions.questions_comportementales.push({
                question: q.question,
                conseil: q.conseil || "",
                mots_cles: []
              });
          }
        });
      }
      
      // Ajouter les conseils généraux
      if (data.conseils && Array.isArray(data.conseils)) {
        formattedQuestions.conseils = data.conseils;
      }
      
      setQuestions(formattedQuestions);
      setChatHistory([{
        role: "assistant",
        content: `🎯 **5 questions personnalisées** pour votre entretien **${entretien.titre}**${entretien.entreprise ? ` chez **${entretien.entreprise}**` : ""}.\n\nRépondez à chaque question ci-dessous, je vous donnerai un feedback détaillé. Bonne préparation ! 💪`,
      }]);
    } catch (err) {
      toast.error("Erreur génération IA");
      // Questions par défaut en cas d'erreur
      setQuestions(getDefaultQuestions(entretien.titre));
    } finally {
      setLoading(false);
    }
  };
  
  // Questions par défaut (fallback)
  const getDefaultQuestions = (poste) => ({
    questions_techniques: [{
      question: `Quelles sont vos compétences techniques pour le poste de ${poste} ?`,
      conseil: "Listez vos compétences clés et donnez des exemples concrets.",
      mots_cles: ["compétences", "technologies", "projets"]
    }],
    questions_experience: [{
      question: "Pouvez-vous décrire votre expérience la plus pertinente pour ce poste ?",
      conseil: "Parlez de vos réalisations et de l'impact que vous avez eu.",
      mots_cles: ["expérience", "réalisations", "responsabilités"]
    }],
    questions_comportementales: [{
      question: "Décrivez une situation où vous avez dû résoudre un problème complexe.",
      conseil: "Utilisez STAR : Situation, Tâche, Action, Résultat.",
      mots_cles: ["problème", "solution", "résultat"]
    }],
    questions_motivation: [{
      question: "Pourquoi souhaitez-vous rejoindre notre entreprise ?",
      conseil: "Montrez que vous connaissez l'entreprise et ses valeurs.",
      mots_cles: ["motivation", "valeurs", "objectifs"]
    }],
    questions_projet: [{
      question: "Comment abordez-vous un nouveau projet technique ?",
      conseil: "Parlez de votre méthodologie et des outils que vous utilisez.",
      mots_cles: ["méthodologie", "organisation", "outils"]
    }],
    conseils: [
      "Préparez des exemples concrets pour chaque réponse",
      "Entraînez-vous à voix haute avant l'entretien",
      "Préparez aussi des questions à poser au recruteur"
    ]
  });

  // ── Chat IA ──
  const handleChat = async () => {
    const msg = chatInput.trim();
    if (!msg || chatLoading) return;
    setChatInput("");
    const newHistory = [...chatHistory, { role: "user", content: msg }];
    setChatHistory(newHistory);
    setChatLoading(true);
    try {
      const res = await api.post("/ai/chat-entretien", {
        poste: entretien.titre,
        entreprise: entretien.entreprise || "",
        typeEntretien: entretien.type,
        message: msg,
        historique: newHistory.slice(-6).map(m => ({ role: m.role, content: m.content })),
      });
      setChatHistory(h => [...h, { role: "assistant", content: res.data.reponse }]);
    } catch {
      setChatHistory(h => [...h, { role: "assistant", content: "Désolé, une erreur s'est produite. Réessayez." }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div style={{ marginTop: 14, borderTop: "1px solid #f1f5f9", paddingTop: 14 }}>
      {/* Toggle IA */}
      <button
        onClick={() => { setOpen(o => !o); if (!open && !questions) handleGenererQuestions(); }}
        style={{
          display: "flex", alignItems: "center", gap: 8,
          background: open ? "rgba(38,193,201,0.08)" : "linear-gradient(135deg,rgba(38,193,201,0.06),rgba(168,85,247,0.06))",
          border: `1px solid ${open ? "#26c1c9" : "rgba(38,193,201,0.2)"}`,
          borderRadius: 10, padding: "9px 16px", cursor: "pointer",
          fontSize: 13, fontWeight: 700, color: open ? "#26c1c9" : "#475569",
          fontFamily: "inherit", transition: "0.2s", width: "100%", justifyContent: "space-between",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Sparkles size={15} color="#26c1c9" />
          Préparer avec l'IA (5 questions)
          <span style={{ background: "linear-gradient(135deg,#26c1c9,#a855f7)", borderRadius: 6, padding: "1px 7px", fontSize: 10, fontWeight: 800, color: "#fff" }}>PERSONNALISÉ</span>
        </span>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>

      {/* Panel IA */}
      {open && (
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Loading */}
          {loading && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, background: "rgba(38,193,201,0.04)", border: "1px solid rgba(38,193,201,0.15)", borderRadius: 14, padding: "20px 24px" }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(38,193,201,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Loader2 size={18} color="#26c1c9" style={{ animation: "spin 1s linear infinite" }} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: "#0f172a" }}>L'IA prépare vos 5 questions…</div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>Analyse du poste {entretien.titre} en cours</div>
              </div>
            </div>
          )}

          {/* Questions générées - 5 sections */}
          {questions && !loading && (
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 16, overflow: "hidden" }}>
              {/* Header */}
              <div style={{ background: "linear-gradient(135deg,#060b13,#0c2240)", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(38,193,201,0.15)", border: "1px solid rgba(38,193,201,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Bot size={16} color="#26c1c9" />
                  </div>
                  <span style={{ fontWeight: 800, fontSize: 13, color: "#fff" }}>5 questions personnalisées</span>
                  <span style={{ background: "rgba(38,193,201,0.2)", borderRadius: 20, padding: "2px 10px", fontSize: 10, fontWeight: 700, color: "#26c1c9" }}>
                    {entretien.titre}
                  </span>
                </div>
                <button onClick={handleGenererQuestions}
                  style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "6px 12px", color: "#94a3b8", cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit" }}>
                  <RefreshCw size={12} /> Regénérer
                </button>
              </div>

              <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
                
                {/* Question 1: Technique */}
                {questions.questions_techniques?.length > 0 && (
                  <QuestionGroupAdvanced
                    icon={<Target size={14} />}
                    title="1. Question Technique"
                    subtitle="Compétences spécifiques au poste"
                    color="#26c1c9"
                    bg="rgba(38,193,201,0.06)"
                    items={questions.questions_techniques}
                  />
                )}
                
                {/* Question 2: Expérience */}
                {questions.questions_experience?.length > 0 && (
                  <QuestionGroupAdvanced
                    icon={<Briefcase size={14} />}
                    title="2. Question Expérience"
                    subtitle="Votre parcours et réalisations"
                    color="#3b82f6"
                    bg="rgba(59,130,246,0.06)"
                    items={questions.questions_experience}
                  />
                )}
                
                {/* Question 3: Comportementale */}
                {questions.questions_comportementales?.length > 0 && (
                  <QuestionGroupAdvanced
                    icon={<MessageSquare size={14} />}
                    title="3. Question Comportementale"
                    subtitle="Gestion de situations (méthode STAR)"
                    color="#a855f7"
                    bg="rgba(168,85,247,0.06)"
                    items={questions.questions_comportementales}
                  />
                )}
                
                {/* Question 4: Motivation */}
                {questions.questions_motivation?.length > 0 && (
                  <QuestionGroupAdvanced
                    icon={<UserCheck size={14} />}
                    title="4. Question Motivation"
                    subtitle="Pourquoi vous et pourquoi cette entreprise"
                    color="#f59e0b"
                    bg="rgba(245,158,11,0.06)"
                    items={questions.questions_motivation}
                  />
                )}
                
                {/* Question 5: Projet */}
                {questions.questions_projet?.length > 0 && (
                  <QuestionGroupAdvanced
                    icon={<Rocket size={14} />}
                    title="5. Question Projet"
                    subtitle="Vision et approche"
                    color="#ec4899"
                    bg="rgba(236,72,153,0.06)"
                    items={questions.questions_projet}
                  />
                )}

                {/* Conseils généraux */}
                {questions.conseils?.length > 0 && (
                  <div style={{ background: "rgba(34,197,94,0.05)", border: "1px solid rgba(242,140,40,0.15)", borderRadius: 12, padding: "14px 18px", marginTop: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 12, color: "#d97820", marginBottom: 10 }}>
                      <CheckCircle2 size={14} /> Conseils de l'IA pour réussir
                    </div>
                    {questions.conseils.map((c, i) => (
                      <div key={i} style={{ fontSize: 12, color: "#374151", lineHeight: 1.6, paddingLeft: 8, borderLeft: "2px solid rgba(34,197,94,0.3)", marginBottom: i < questions.conseils.length - 1 ? 8 : 0 }}>
                        💡 {c}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Chat IA */}
          {(questions || chatHistory.length > 0) && !loading && (
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 16, overflow: "hidden" }}>
              <div style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", padding: "12px 16px", display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: "linear-gradient(135deg,#26c1c9,#a855f7)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Bot size={14} color="#fff" />
                </div>
                <span style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>Coach IA</span>
                <span style={{ fontSize: 11, color: "#F28C28", fontWeight: 600, background: "#f0fdf4", borderRadius: 6, padding: "2px 8px" }}>● En ligne</span>
              </div>

              {/* Messages */}
              <div style={{ maxHeight: 280, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: 12 }}>
                {chatHistory.map((msg, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, flexDirection: msg.role === "user" ? "row-reverse" : "row" }}>
                    <div style={{
                      width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                      background: msg.role === "user" ? "#060b13" : "linear-gradient(135deg,#26c1c9,#a855f7)",
                      display: "flex", alignItems: "center", justifyContent: "center"
                    }}>
                      {msg.role === "user"
                        ? <span style={{ fontSize: 12, color: "#fff", fontWeight: 800 }}>Moi</span>
                        : <Bot size={14} color="#fff" />
                      }
                    </div>
                    <div style={{
                      maxWidth: "75%", background: msg.role === "user" ? "#060b13" : "#f8fafc",
                      color: msg.role === "user" ? "#fff" : "#0f172a",
                      borderRadius: msg.role === "user" ? "14px 4px 14px 14px" : "4px 14px 14px 14px",
                      padding: "10px 14px", fontSize: 13, lineHeight: 1.6,
                      border: msg.role === "assistant" ? "1px solid #e2e8f0" : "none",
                      whiteSpace: "pre-wrap"
                    }}>
                      {msg.content}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div style={{ display: "flex", gap: 10 }}>
                    <div style={{ width: 30, height: 30, borderRadius: 8, background: "linear-gradient(135deg,#26c1c9,#a855f7)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Bot size={14} color="#fff" />
                    </div>
                    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "4px 14px 14px 14px", padding: "12px 16px" }}>
                      <div style={{ display: "flex", gap: 4 }}>
                        {[0,1,2].map(i => (
                          <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: "#26c1c9", animation: `bounce 0.8s ${i * 0.15}s infinite` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input */}
              <div style={{ borderTop: "1px solid #e2e8f0", padding: "12px 16px", display: "flex", gap: 8 }}>
                <input
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleChat()}
                  placeholder="Posez une question sur une question ou demandez un exemple de réponse..."
                  style={{ flex: 1, padding: "10px 14px", borderRadius: 10, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 13, outline: "none", transition: "0.2s" }}
                  onFocus={e => e.target.style.borderColor = "#26c1c9"}
                  onBlur={e => e.target.style.borderColor = "#e2e8f0"}
                />
                <button onClick={handleChat} disabled={chatLoading || !chatInput.trim()}
                  style={{ background: chatInput.trim() ? "#060b13" : "#f1f5f9", color: chatInput.trim() ? "#fff" : "#cbd5e1", border: "none", padding: "0 16px", borderRadius: 10, cursor: chatInput.trim() ? "pointer" : "not-allowed", transition: "0.2s", display: "flex", alignItems: "center", gap: 6 }}>
                  <Send size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Composant QuestionGroup avancé avec conseil et mots-clés ──
function QuestionGroupAdvanced({ icon, title, subtitle, color, bg, items }) {
  const [open, setOpen] = useState(true);
  
  if (!items || items.length === 0) return null;
  
  return (
    <div style={{ border: `1px solid ${color}22`, borderRadius: 12, overflow: "hidden" }}>
      <div onClick={() => setOpen(o => !o)}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", background: bg, cursor: "pointer", userSelect: "none" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ color, display: "flex", alignItems: "center" }}>{icon}</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 13, color }}>{title}</div>
            <div style={{ fontSize: 10, color: "#64748b", marginTop: 1 }}>{subtitle}</div>
          </div>
        </div>
        {open ? <ChevronUp size={14} color={color} /> : <ChevronDown size={14} color={color} />}
      </div>
      {open && (
        <div style={{ padding: "14px 16px" }}>
          {items.map((item, idx) => (
            <div key={idx}>
              <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
                <div style={{
                  width: 24, height: 24, borderRadius: 6, background: bg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 11, fontWeight: 800, color, flexShrink: 0
                }}>
                  {idx + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#0f172a", lineHeight: 1.5, marginBottom: 8 }}>
                    {item.question}
                  </div>
                  {item.conseil && (
                    <div style={{ background: "#f8fafc", borderRadius: 8, padding: "8px 12px", marginBottom: 6 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>💡 Conseil :</span>
                      <span style={{ fontSize: 12, color: "#475569", marginLeft: 6 }}>{item.conseil}</span>
                    </div>
                  )}
                  {item.mots_cles && item.mots_cles.length > 0 && (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                      {item.mots_cles.map((mot, i) => (
                        <span key={i} style={{ fontSize: 10, background: "#f1f5f9", color: "#64748b", padding: "2px 8px", borderRadius: 12 }}>
                          #{mot}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {idx < items.length - 1 && <div style={{ height: 1, background: "#f1f5f9", margin: "12px 0" }} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function QuestionGroup({ icon, title, color, bg, items }) {
  const [open, setOpen] = useState(true);
  if (!items || items.length === 0) return null;
  return (
    <div style={{ border: `1px solid ${color}22`, borderRadius: 12, overflow: "hidden" }}>
      <div onClick={() => setOpen(o => !o)}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: bg, cursor: "pointer", userSelect: "none" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 12, color }}>
          {icon} {title} <span style={{ background: color, color: "#fff", borderRadius: 6, padding: "0px 6px", fontSize: 10 }}>{items.length}</span>
        </span>
        {open ? <ChevronUp size={13} color={color} /> : <ChevronDown size={13} color={color} />}
      </div>
      {open && (
        <div style={{ padding: "8px 14px 12px" }}>
          {items.map((q, i) => (
            <div key={i} style={{ display: "flex", gap: 10, paddingTop: i > 0 ? 8 : 4, paddingBottom: 8, borderBottom: i < items.length - 1 ? "1px solid #f1f5f9" : "none" }}>
              <span style={{ width: 20, height: 20, borderRadius: 6, background: bg, color, fontSize: 11, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                {i + 1}
              </span>
              <span style={{ fontSize: 13, color: "#374151", lineHeight: 1.6 }}>{typeof q === 'string' ? q : q.question}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// ── Formulaire ajout/édition ──
// ══════════════════════════════════════════════════════════════
function EntretienForm({ onSave, onClose, initial }) {
  const [form, setForm] = useState(initial || {
    titre: "",
    competences: "",
    date: new Date().toISOString().split("T")[0],
    heure: "09:00",
    type: "VISIO",
    statut: "A_VENIR",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.titre) {
      toast.error("Le titre / poste est obligatoire");
      return;
    }
    onSave(form);
  };

  return (
    <div className="dc-overlay" onClick={onClose}>
      <div style={{ background: "#fff", width: 480, borderRadius: 24, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 25px 60px rgba(0,0,0,0.15)" }} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ background: "linear-gradient(135deg,#060b13,#0c2240)", padding: "24px 28px", borderRadius: "24px 24px 0 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: "#fff" }}>
              {initial ? "✏️ Modifier l'entretien" : "📅 Nouvel entretien"}
            </h2>
            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>Poste ciblé et compétences requises</p>
          </div>
          <button onClick={onClose} style={{ border: "none", background: "rgba(255,255,255,0.08)", padding: 8, borderRadius: 8, cursor: "pointer", color: "#94a3b8" }}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "24px 28px 28px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="dc-field">
              <label>Titre / Poste *</label>
              <input
                required
                value={form.titre}
                onChange={e => setForm({ ...form, titre: e.target.value })}
                placeholder="ex: Développeur Full Stack, Chef de projet..."
              />
            </div>

            <div className="dc-field">
              <label>Compétences requises</label>
              <textarea
                value={form.competences}
                onChange={e => setForm({ ...form, competences: e.target.value })}
                placeholder="ex: React, Node.js, gestion d'équipe, SQL..."
                style={{ width: "100%", padding: "11px 14px", borderRadius: 12, border: "2px solid #e2e8f0", fontFamily: "inherit", fontSize: 14, resize: "vertical", minHeight: 100, outline: "none", background: "#f8fafc", boxSizing: "border-box" }}
                onFocus={e => e.target.style.borderColor = "#26c1c9"}
                onBlur={e => e.target.style.borderColor = "#e2e8f0"}
              />
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>
                💡 Ces informations aideront l'IA à générer des questions personnalisées
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
            <button type="submit" style={{ flex: 1, padding: "13px", borderRadius: 12, background: "#060b13", color: "#fff", fontWeight: 800, fontSize: 14, border: "none", cursor: "pointer", fontFamily: "inherit" }}>
              {initial ? "✅ Enregistrer" : "📅 Ajouter l'entretien"}
            </button>
            <button type="button" onClick={onClose} style={{ padding: "13px 20px", borderRadius: 12, background: "#f1f5f9", color: "#64748b", fontWeight: 700, fontSize: 14, border: "none", cursor: "pointer", fontFamily: "inherit" }}>
              Annuler
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// ── Composant Principal ──
// ══════════════════════════════════════════════════════════════
export default function EntretienSection({ userId, mesCandidatures, offres, entretiens, setEntretiens }) {
  const [showForm, setShowForm]     = useState(false);
  const [editItem, setEditItem]     = useState(null);
  const [filterStatut, setFilterStatut] = useState("TOUS");

  useEffect(() => {
    if (!userId) return;
    try {
      const stored = JSON.parse(localStorage.getItem(`entretiens_${userId}`) || "[]");
      setEntretiens(stored);
    } catch { setEntretiens([]); }
  }, [userId]);

  const save = (list) => {
    setEntretiens(list);
    localStorage.setItem(`entretiens_${userId}`, JSON.stringify(list));
  };

  const handleAdd = (form) => {
    save([{ ...form, id: Date.now().toString(), createdAt: new Date().toISOString() }, ...entretiens]);
    toast.success("✅ Entretien ajouté !");
    setShowForm(false);
  };

  const handleEdit = (form) => {
    save(entretiens.map(e => e.id === editItem.id ? { ...e, ...form } : e));
    toast.success("✅ Entretien mis à jour !");
    setEditItem(null);
  };

  const handleDelete = (id) => {
    if (!window.confirm("Supprimer cet entretien ?")) return;
    save(entretiens.filter(e => e.id !== id));
    toast.info("Entretien supprimé");
  };

  const handleStatutChange = (id, statut) => {
    save(entretiens.map(e => e.id === id ? { ...e, statut } : e));
  };

  const filtered = filterStatut === "TOUS" ? entretiens : entretiens.filter(e => e.statut === filterStatut);

  const stats = {
    total:    entretiens.length,
    aVenir:   entretiens.filter(e => e.statut === "A_VENIR").length,
    confirme: entretiens.filter(e => e.statut === "CONFIRME").length,
    termine:  entretiens.filter(e => e.statut === "TERMINE").length,
  };

  const now = new Date();
  const prochain = entretiens
    .filter(e => e.statut !== "ANNULE" && new Date(`${e.date}T${e.heure}`) > now)
    .sort((a, b) => new Date(`${a.date}T${a.heure}`) - new Date(`${b.date}T${b.heure}`))[0];

  const formatDate = (date, heure) => {
    const d = new Date(`${date}T${heure}`);
    return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + " à " + heure;
  };

  const daysUntil = (date, heure) => {
    const diff = Math.ceil((new Date(`${date}T${heure}`) - now) / (1000 * 60 * 60 * 24));
    if (diff === 0) return "Aujourd'hui !";
    if (diff === 1) return "Demain";
    return `Dans ${diff} jours`;
  };

  return (
    <>
      {/* ── Header ── */}
      <header className="dc-header">
        <div>
          <h1 className="dc-title">Mes entretiens 📅</h1>
          <p className="dc-subtitle">{entretiens.length} entretien(s) enregistré(s)</p>
        </div>
        <button onClick={() => setShowForm(true)}
          style={{ background: "var(--bg-dark)", color: "#fff", padding: "11px 20px", borderRadius: 12, border: "none", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontFamily: "inherit", fontSize: 13 }}>
          <Plus size={18} /> Ajouter un entretien
        </button>
      </header>

      {/* ── Prochain entretien ── */}
      {prochain && (
        <div style={{ background: "linear-gradient(135deg,#060b13 0%,#0c2240 100%)", borderRadius: 20, padding: "24px 28px", marginBottom: 24, border: "1px solid rgba(38,193,201,0.2)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 52, height: 52, background: "rgba(38,193,201,0.12)", border: "1px solid rgba(38,193,201,0.25)", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <CalendarCheck size={22} color="#26c1c9" />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#26c1c9", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Prochain entretien</div>
              <div style={{ fontWeight: 800, fontSize: 17, color: "#fff", marginBottom: 4 }}>{prochain.titre}</div>
              {prochain.entreprise && <div style={{ fontSize: 13, color: "#94a3b8" }}>{prochain.entreprise}</div>}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: "#26c1c9", marginBottom: 4 }}>{daysUntil(prochain.date, prochain.heure)}</div>
            <div style={{ fontSize: 13, color: "#64748b", marginBottom: 8 }}>{formatDate(prochain.date, prochain.heure)}</div>
            <TypeBadge type={prochain.type} />
          </div>
        </div>
      )}

      {/* ── Liste ── */}
      {entretiens.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 20px", background: "#fff", borderRadius: 24, border: "2px dashed #e2e8f0" }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>📅</div>
          <p style={{ fontWeight: 800, fontSize: 16, color: "#0f172a", marginBottom: 8 }}>Aucun entretien enregistré</p>
          <p style={{ fontSize: 14, color: "#94a3b8", marginBottom: 24 }}>Ajoutez vos entretiens pour les suivre et vous préparer avec l'IA.</p>
          <button onClick={() => setShowForm(true)}
            style={{ background: "#060b13", color: "#fff", border: "none", padding: "11px 24px", borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Plus size={16} /> Ajouter mon premier entretien
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: 60, color: "#94a3b8" }}>Aucun entretien pour ce filtre</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {filtered.map(e => {
            const isPast = new Date(`${e.date}T${e.heure}`) < now;
            const typeInfo = TYPES.find(t => t.value === e.type) || TYPES[0];
            return (
              <div key={e.id} style={{ background: "#fff", borderRadius: 20, border: "1px solid #e2e8f0", padding: "22px 24px", transition: "0.2s", opacity: e.statut === "ANNULE" ? 0.6 : 1 }}
                onMouseEnter={el => el.currentTarget.style.boxShadow = "0 4px 24px rgba(0,0,0,0.07)"}
                onMouseLeave={el => el.currentTarget.style.boxShadow = "none"}>

                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
                  <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flex: 1 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 14, background: typeInfo.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: typeInfo.color }}>
                      {e.type === "VISIO" ? <Video size={20} /> : e.type === "PRESENTIEL" ? <MapPin size={20} /> : <Phone size={20} />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: 16, color: "#0f172a", marginBottom: 4 }}>{e.titre}</div>
                      {e.entreprise && <div style={{ fontSize: 13, color: "#26c1c9", fontWeight: 600, marginBottom: 6 }}>{e.entreprise}</div>}
                      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13, color: "#64748b" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <Calendar size={13} /> {new Date(`${e.date}T${e.heure}`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })}
                        </span>
                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <Clock size={13} /> {e.heure}
                          {!isPast && e.statut !== "ANNULE" && (
                            <span style={{ marginLeft: 6, background: "rgba(38,193,201,0.08)", color: "#26c1c9", borderRadius: 6, padding: "1px 7px", fontSize: 11, fontWeight: 700 }}>
                              {daysUntil(e.date, e.heure)}
                            </span>
                          )}
                        </span>
                        {e.lien && <a href={e.lien} target="_blank" rel="noreferrer" style={{ color: "#26c1c9", fontWeight: 600, textDecoration: "none" }}>🔗 Rejoindre</a>}
                        {e.adresse && <span>📍 {e.adresse}</span>}
                        {e.telephone && <span>📞 {e.telephone}</span>}
                      </div>
                      {e.notes && (
                        <div style={{ marginTop: 10, background: "#f8fafc", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: "#475569", lineHeight: 1.6, borderLeft: "3px solid #26c1c9" }}>
                          📝 {e.notes}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10, flexShrink: 0 }}>
                    <StatutBadge statut={e.statut} />
                    <div style={{ display: "flex", gap: 6 }}>
                      <button onClick={() => setEditItem(e)}
                        style={{ border: "1px solid #e2e8f0", background: "#f8fafc", padding: "6px 10px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 700, color: "#475569", display: "flex", alignItems: "center", gap: 4, fontFamily: "inherit" }}>
                        <Edit3 size={12} /> Modifier
                      </button>
                      <button onClick={() => handleDelete(e.id)}
                        style={{ border: "1px solid #fee2e2", background: "#fef2f2", padding: "6px 10px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 700, color: "#dc2626", fontFamily: "inherit" }}>
                        <X size={12} />
                      </button>
                    </div>
                    <select value={e.statut} onChange={ev => handleStatutChange(e.id, ev.target.value)}
                      style={{ fontSize: 11, fontWeight: 700, border: "1px solid #e2e8f0", borderRadius: 8, padding: "4px 8px", background: "#fff", cursor: "pointer", fontFamily: "inherit", color: "#475569", outline: "none" }}>
                      {Object.entries(STATUTS).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
                    </select>
                  </div>
                </div>

                {/* IA Section avec 5 questions personnalisées */}
                <IaPreparation entretien={e} />
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      {showForm && (
        <EntretienForm onSave={handleAdd} onClose={() => setShowForm(false)} />
      )}
      {editItem && (
        <EntretienForm initial={editItem} onSave={handleEdit} onClose={() => setEditItem(null)} />
      )}
    </>
  );
}