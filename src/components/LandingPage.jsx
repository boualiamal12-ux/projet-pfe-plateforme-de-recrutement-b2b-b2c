import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, MapPin, ArrowRight, ShieldCheck, Zap, Globe, Star,
  ChevronRight, Users, TrendingUp, Award, Play, BookOpen, Clock,
  Tag, Sparkles, Rocket, Brain, CheckCircle2, Menu, X
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useApp } from '../context/AppContext';
import LanguageSwitcher from './LanguageSwitcher';

/* ── Shared IntersectionObserver (one instance for all Reveal components) ── */
const revealCallbacks = new Map();
let sharedObserver = null;
function getObserver() {
  if (!sharedObserver && typeof window !== 'undefined') {
    sharedObserver = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const cb = revealCallbacks.get(e.target);
          if (cb) { cb(); sharedObserver.unobserve(e.target); revealCallbacks.delete(e.target); }
        }
      });
    }, { threshold: 0.1 });
  }
  return sharedObserver;
}

/* ── Scroll-reveal hook ── */
function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = getObserver();
    revealCallbacks.set(el, () => setVisible(true));
    obs.observe(el);
    return () => { obs.unobserve(el); revealCallbacks.delete(el); };
  }, []);
  return [ref, visible];
}

function Reveal({ children, delay = 0, from = 'bottom' }) {
  const [ref, visible] = useReveal();
  const t = { bottom: 'translateY(48px)', left: 'translateX(-48px)', right: 'translateX(48px)', scale: 'scale(0.9)' };
  return (
    <div ref={ref} style={{
      opacity: visible ? 1 : 0,
      transform: visible ? 'none' : (t[from] || t.bottom),
      transition: `opacity 0.7s cubic-bezier(.16,1,.3,1) ${delay}ms, transform 0.7s cubic-bezier(.16,1,.3,1) ${delay}ms`,
    }}>
      {children}
    </div>
  );
}

/* ── Data ── */
const CAT_COLORS_BLOG = {
  'CV & Lettre de motivation': { bg: 'rgba(34,197,94,0.1)', color: '#22c55e' },
  'Entretien':                 { bg: 'rgba(123,97,255,0.12)', color: '#7b61ff' },
  'Carrière':                  { bg: 'rgba(16,185,129,0.1)', color: '#10b981' },
  "Marché de l'emploi":        { bg: 'rgba(245,158,11,0.1)', color: '#f59e0b' },
  'Soft Skills':               { bg: 'rgba(255,107,154,0.1)', color: '#ff6b9a' },
  'Reconversion':              { bg: 'rgba(239,68,68,0.1)',  color: '#ef4444' },
};

const DEMO_CONSEILS = [
  { id: 1, titre: "5 erreurs à éviter absolument en entretien d'embauche", categorie: 'Entretien', resume: 'Évitez ces pièges classiques qui font échouer même les meilleurs candidats lors des entretiens.', tempsLecture: 4 },
  { id: 2, titre: 'Comment rédiger un CV qui passe les filtres ATS', categorie: 'CV & Lettre de motivation', resume: 'Les systèmes ATS rejettent 75% des CV. Voici comment optimiser le vôtre pour être sélectionné.', tempsLecture: 5 },
  { id: 3, titre: 'Se reconvertir à 35 ans : mode d\'emploi complet', categorie: 'Reconversion', resume: 'La reconversion professionnelle est possible à tout âge. Découvrez la méthode pas à pas.', tempsLecture: 6 },
];

const CATEGORIES = [
  { icon: '💻', name: 'Développement Web', count: '142 offres', color: '#7b61ff' },
  { icon: '📊', name: 'Data & IA', count: '89 offres', color: '#ff6b9a' },
  { icon: '🎨', name: 'Design UX/UI', count: '56 offres', color: '#a66cff' },
  { icon: '📱', name: 'Mobile', count: '67 offres', color: '#7b61ff' },
  { icon: '☁️', name: 'Cloud & DevOps', count: '45 offres', color: '#ff6b9a' },
  { icon: '🔒', name: 'Cybersécurité', count: '38 offres', color: '#a66cff' },
  { icon: '📈', name: 'Marketing Digital', count: '73 offres', color: '#7b61ff' },
  { icon: '🏦', name: 'Finance & Compta', count: '51 offres', color: '#ff6b9a' },
];

const SAMPLE_JOBS = [
  { id: 1, logo: 'O', logoColor: '#ff6b9a', logoBg: 'rgba(255,107,154,0.15)', title: 'Développeur Full Stack Senior', company: 'Orange Tunisie', location: 'Tunis, Berges du Lac', type: 'CDI', salary: '3500–5000 DT', isNew: true },
  { id: 2, logo: 'S', logoColor: '#7b61ff', logoBg: 'rgba(123,97,255,0.15)', title: 'Data Scientist – Machine Learning', company: 'Sopra HR Software', location: 'Ariana', type: 'CDI', salary: '2800–4000 DT', isNew: true },
  { id: 3, logo: 'T', logoColor: '#a66cff', logoBg: 'rgba(166,108,255,0.15)', title: 'DevOps Engineer – CI/CD & Cloud', company: 'Telnet Consulting', location: 'Tunis Centre', type: 'CDI', salary: '3000–4200 DT', isNew: false },
  { id: 4, logo: 'A', logoColor: '#ff6b9a', logoBg: 'rgba(255,107,154,0.15)', title: 'UX/UI Designer – Mobile App', company: 'Axian Group', location: 'Sfax', type: 'FREELANCE', salary: '2000–3000 DT', isNew: false },
];

const TESTIMONIALS = [
  { text: "Grâce à la plateforme, j'ai trouvé mon poste de développeur en moins de 2 semaines. L'interface est intuitive et les offres sont vraiment de qualité.", name: 'Mohamed Ben Ali', role: 'Développeur React @ Orange', initials: 'MB', color: '#7b61ff', bg: 'rgba(123,97,255,0.15)' },
  { text: "Nous avons recruté 3 ingénieurs en un mois. La qualité des candidats est excellente et le suivi des candidatures est très pratique.", name: 'Sarra Khlifi', role: 'RH Manager @ Sopra', initials: 'SK', color: '#ff6b9a', bg: 'rgba(255,107,154,0.15)' },
  { text: "La meilleure plateforme de recrutement en Tunisie. Simple, rapide et efficace. Je recommande à tous mes amis développeurs !", name: 'Yassine Trabelsi', role: 'DevOps Engineer @ Telnet', initials: 'YT', color: '#a66cff', bg: 'rgba(166,108,255,0.15)' },
];

/* ── Inline styles ── */
const S = {
  wrap: {
    fontFamily: "'Bricolage Grotesque', 'DM Sans', sans-serif",
    background: '#faf8ff',
    color: '#1a0a2e',
    minHeight: '100vh',
    overflowX: 'hidden',
  },

  /* NAV */
  nav: (scrolled) => ({
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '0 64px', height: 76,
    background: scrolled ? 'rgba(250,248,255,0.97)' : 'rgba(250,248,255,0.7)',
    backdropFilter: 'blur(20px)',
    position: 'fixed', top: 0, width: '100%', zIndex: 1000,
    borderBottom: scrolled ? '1px solid rgba(123,97,255,0.12)' : '1px solid transparent',
    boxShadow: scrolled ? '0 4px 24px rgba(123,97,255,0.08)' : 'none',
    transition: 'all 0.3s ease',
    boxSizing: 'border-box',
  }),
  logoIcon: {
    width: 38, height: 38,
    background: 'linear-gradient(135deg, #7b61ff, #ff6b9a)',
    borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontWeight: 900, fontSize: 18,
  },
  logoName: { fontSize: 20, fontWeight: 800, color: '#1a0a2e', letterSpacing: '-0.5px' },
  navLinks: { display: 'flex', alignItems: 'center', gap: 36 },
  navLink: { color: '#5b4a7a', fontSize: 14, fontWeight: 600, cursor: 'pointer', transition: '0.2s', textDecoration: 'none' },
  btnLogin: {
    background: 'transparent', border: '2px solid rgba(123,97,255,0.3)',
    color: '#7b61ff', padding: '9px 22px', borderRadius: 12,
    fontSize: 14, fontWeight: 700, cursor: 'pointer', transition: '0.2s', fontFamily: 'inherit',
  },
  btnCta: {
    background: 'linear-gradient(135deg, #7b61ff, #a66cff)',
    color: '#fff', padding: '10px 22px', borderRadius: 12,
    fontSize: 14, fontWeight: 700, cursor: 'pointer', transition: '0.2s',
    fontFamily: 'inherit', border: 'none',
    boxShadow: '0 4px 16px rgba(123,97,255,0.35)',
  },

  /* HERO */
  hero: {
    minHeight: '100vh', padding: '140px 20px 80px',
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    textAlign: 'center', position: 'relative', overflow: 'hidden',
  },
  heroBg: { position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' },
  heroGlow1: {
    position: 'absolute', top: '-10%', left: '50%', transform: 'translateX(-50%)',
    width: 900, height: 600,
    background: 'radial-gradient(ellipse, rgba(123,97,255,0.18) 0%, rgba(166,108,255,0.08) 40%, transparent 70%)',
    borderRadius: '50%',
  },
  heroGlow2: {
    position: 'absolute', top: '20%', right: '-10%',
    width: 500, height: 500,
    background: 'radial-gradient(circle, rgba(255,107,154,0.12) 0%, transparent 70%)',
    borderRadius: '50%',
  },
  heroGlow3: {
    position: 'absolute', bottom: '10%', left: '-5%',
    width: 400, height: 400,
    background: 'radial-gradient(circle, rgba(123,97,255,0.1) 0%, transparent 70%)',
    borderRadius: '50%',
  },
  heroGrid: {
    position: 'absolute', inset: 0,
    backgroundImage: 'radial-gradient(circle, rgba(123,97,255,0.06) 1px, transparent 1px)',
    backgroundSize: '44px 44px',
  },
  heroContent: { position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: 820, width: '100%' },
  heroTag: {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    background: 'rgba(123,97,255,0.1)', border: '1px solid rgba(123,97,255,0.25)',
    color: '#7b61ff', padding: '7px 18px', borderRadius: 100,
    fontSize: 12, fontWeight: 700, marginBottom: 28, letterSpacing: 0.5,
  },
  heroTitle: { fontSize: 68, fontWeight: 900, lineHeight: 1.08, marginBottom: 22, letterSpacing: '-2px', color: '#1a0a2e' },
  heroTitleAccent: { background: 'linear-gradient(135deg, #7b61ff, #ff6b9a)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  heroDesc: { fontSize: 18, color: '#5b4a7a', lineHeight: 1.75, maxWidth: 580, marginBottom: 44 },

  searchBox: {
    display: 'flex', alignItems: 'center', gap: 0,
    background: '#fff', borderRadius: 18, padding: '8px 8px 8px 24px',
    boxShadow: '0 8px 40px rgba(123,97,255,0.18)', border: '1px solid rgba(123,97,255,0.15)',
    width: '100%', maxWidth: 660, marginBottom: 24,
  },
  searchInput: { display: 'flex', alignItems: 'center', gap: 10, flex: 1 },
  searchInputEl: {
    border: 'none', outline: 'none', fontSize: 15, color: '#1a0a2e',
    background: 'transparent', width: '100%', fontFamily: 'inherit',
  },
  searchDivider: { width: 1, height: 28, background: 'rgba(123,97,255,0.15)', margin: '0 16px' },
  btnSearch: {
    background: 'linear-gradient(135deg, #7b61ff, #ff6b9a)',
    color: '#fff', padding: '13px 28px', borderRadius: 12,
    fontSize: 15, fontWeight: 700, cursor: 'pointer', border: 'none',
    fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 8,
    boxShadow: '0 4px 16px rgba(123,97,255,0.4)',
    whiteSpace: 'nowrap',
  },

  popularLabel: { fontSize: 13, color: '#9b8ab4', fontWeight: 600 },
  popularTag: {
    background: 'rgba(123,97,255,0.08)', border: '1px solid rgba(123,97,255,0.2)',
    color: '#7b61ff', padding: '5px 14px', borderRadius: 100,
    fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: '0.2s',
  },

  stats: { display: 'flex', gap: 56, marginTop: 60, justifyContent: 'center' },
  statItem: { textAlign: 'center' },
  statNum: { fontSize: 40, fontWeight: 900, color: '#1a0a2e', letterSpacing: '-1.5px', display: 'block' },
  statNumAccent: { background: 'linear-gradient(135deg, #7b61ff, #ff6b9a)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  statLabel: { fontSize: 13, color: '#9b8ab4', fontWeight: 600, marginTop: 4 },

  /* PARTNERS */
  partners: {
    padding: '32px 0', background: '#fff',
    borderTop: '1px solid rgba(123,97,255,0.08)', borderBottom: '1px solid rgba(123,97,255,0.08)',
  },
  partnersLabel: { textAlign: 'center', fontSize: 11, fontWeight: 700, color: '#c4b5d9', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 20 },
  partnerLogo: {
    padding: '0 40px', fontSize: 14, fontWeight: 800, color: '#c4b5d9',
    display: 'inline-flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap',
  },

  /* SECTION COMMON */
  sectionWrap: (bg) => ({ padding: '100px 24px', background: bg || '#faf8ff' }),
  sectionInner: { maxWidth: 1140, margin: '0 auto' },
  sectionTag: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    background: 'rgba(123,97,255,0.08)', border: '1px solid rgba(123,97,255,0.2)',
    color: '#7b61ff', padding: '5px 14px', borderRadius: 100,
    fontSize: 11, fontWeight: 700, marginBottom: 16, letterSpacing: 0.5, textTransform: 'uppercase',
  },
  sectionTitle: { fontSize: 42, fontWeight: 900, color: '#1a0a2e', letterSpacing: '-1.5px', marginBottom: 14, lineHeight: 1.15 },
  sectionSub: { fontSize: 16, color: '#7a6a9a', lineHeight: 1.7, maxWidth: 520 },

  /* FEAT CARDS */
  featGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, marginTop: 56 },
  featCard: {
    background: '#fff', border: '1.5px solid rgba(123,97,255,0.12)',
    borderRadius: 24, padding: '36px 32px', transition: '0.3s',
  },
  featIcon: {
    width: 56, height: 56, borderRadius: 16,
    background: 'linear-gradient(135deg, rgba(123,97,255,0.15), rgba(255,107,154,0.1))',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    marginBottom: 20, color: '#7b61ff',
    border: '1px solid rgba(123,97,255,0.15)',
  },
  featTitle: { fontSize: 18, fontWeight: 800, color: '#1a0a2e', marginBottom: 10 },
  featDesc: { fontSize: 14, color: '#7a6a9a', lineHeight: 1.7 },

  /* CATEGORIES */
  catGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16, marginTop: 56 },
  catCard: (color) => ({
    background: '#fff', borderRadius: 20,
    border: `1.5px solid rgba(123,97,255,0.1)`,
    padding: '24px 20px', cursor: 'pointer', transition: '0.25s',
    display: 'flex', flexDirection: 'column', gap: 10,
  }),
  catIcon: { fontSize: 32, marginBottom: 4 },
  catName: { fontSize: 15, fontWeight: 800, color: '#1a0a2e' },
  catCount: { fontSize: 12, color: '#9b8ab4', fontWeight: 600 },

  /* JOBS */
  jobsHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40 },
  jobsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 },
  jobCard: {
    background: '#fff', border: '1.5px solid rgba(123,97,255,0.1)',
    borderRadius: 22, padding: 24, cursor: 'pointer', transition: '0.28s',
    display: 'flex', flexDirection: 'column', gap: 16,
  },
  jobLogo: (bg, color) => ({
    width: 46, height: 46, borderRadius: 14, background: bg, color,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 900, fontSize: 18, flexShrink: 0,
  }),
  jobTitle: { fontSize: 15, fontWeight: 800, color: '#1a0a2e', marginBottom: 4, lineHeight: 1.3 },
  jobCompany: { fontSize: 13, color: '#7b61ff', fontWeight: 600 },
  jobLoc: { fontSize: 12, color: '#9b8ab4', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 },
  jobNew: {
    background: 'linear-gradient(135deg, #7b61ff, #ff6b9a)',
    color: '#fff', fontSize: 10, fontWeight: 800, padding: '4px 10px',
    borderRadius: 100, letterSpacing: 0.5, height: 'fit-content', whiteSpace: 'nowrap',
  },
  jobTag: (variant) => ({
    background: variant === 'type' ? 'rgba(123,97,255,0.08)' : 'rgba(255,107,154,0.08)',
    color: variant === 'type' ? '#7b61ff' : '#ff6b9a',
    border: `1px solid ${variant === 'type' ? 'rgba(123,97,255,0.2)' : 'rgba(255,107,154,0.2)'}`,
    padding: '4px 12px', borderRadius: 100, fontSize: 11, fontWeight: 700,
  }),
  jobApply: {
    background: 'linear-gradient(135deg, #7b61ff, #a66cff)',
    color: '#fff', border: 'none', padding: '8px 20px', borderRadius: 10,
    fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
    boxShadow: '0 4px 12px rgba(123,97,255,0.3)',
  },

  /* CTA SECTION */
  ctaSection: {
    position: 'relative', padding: '100px 24px',
    background: 'linear-gradient(135deg, #7b61ff 0%, #a66cff 50%, #ff6b9a 100%)',
    overflow: 'hidden', textAlign: 'center',
  },
  ctaGlow: {
    position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
    width: 800, height: 400, borderRadius: '50%',
    background: 'rgba(255,255,255,0.08)', filter: 'blur(60px)',
    pointerEvents: 'none',
  },
  ctaTitle: { fontSize: 52, fontWeight: 900, color: '#fff', letterSpacing: '-2px', marginBottom: 16, position: 'relative' },
  ctaDesc: { fontSize: 18, color: 'rgba(255,255,255,0.8)', marginBottom: 44, position: 'relative' },
  ctaBtnPrimary: {
    background: '#fff', color: '#7b61ff',
    border: 'none', padding: '16px 36px', borderRadius: 16,
    fontSize: 16, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit',
    display: 'inline-flex', alignItems: 'center', gap: 10, position: 'relative',
    boxShadow: '0 8px 30px rgba(0,0,0,0.2)',
  },
  ctaBtnSecondary: {
    background: 'rgba(255,255,255,0.15)', color: '#fff',
    border: '2px solid rgba(255,255,255,0.4)', padding: '14px 32px', borderRadius: 16,
    fontSize: 16, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
    display: 'inline-flex', alignItems: 'center', gap: 10, position: 'relative',
  },

  /* FOOTER */
  footer: { background: '#0f0720', color: '#fff' },
  footerTop: { maxWidth: 1140, margin: '0 auto', padding: '72px 24px 48px', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 48 },
  footerDesc: { fontSize: 14, color: '#7a6a9a', lineHeight: 1.8, marginTop: 16, maxWidth: 280 },
  footerCol: {},
  footerColTitle: { fontSize: 13, fontWeight: 800, color: '#fff', letterSpacing: 0.5, marginBottom: 20, textTransform: 'uppercase' },
  footerLink: { display: 'block', fontSize: 14, color: '#7a6a9a', marginBottom: 12, cursor: 'pointer', transition: '0.2s', textDecoration: 'none' },
  footerBottom: {
    borderTop: '1px solid rgba(123,97,255,0.1)',
    padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  },
  footerCopy: { fontSize: 13, color: '#5a4a7a' },
};

/* ── Legal Modal ── */
function LegalModal({ type, platformName, onClose }) {
  if (!type) return null;
  const titles = { privacy: 'Politique de confidentialité', terms: "Conditions d'utilisation", cookies: 'Gestion des cookies', help: "Centre d'aide" };
  const icons = { privacy: '🔒', terms: '📋', cookies: '🍪', help: '❓' };
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(26,10,46,0.7)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 24, width: '100%', maxWidth: 680, maxHeight: '85vh', overflowY: 'auto', boxShadow: '0 30px 80px rgba(123,97,255,0.25)' }}>
        <div style={{ position: 'sticky', top: 0, background: '#fff', borderBottom: '1px solid rgba(123,97,255,0.1)', padding: '24px 32px 20px', borderRadius: '24px 24px 0 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 42, height: 42, background: 'linear-gradient(135deg, #7b61ff, #ff6b9a)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{icons[type]}</div>
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: '#1a0a2e', margin: 0 }}>{titles[type]}</h2>
              <p style={{ fontSize: 12, color: '#9b8ab4', margin: '2px 0 0' }}>{platformName} · Mise à jour : Janvier 2026</p>
            </div>
          </div>
          <button onClick={onClose} style={{ width: 36, height: 36, borderRadius: 10, border: '1.5px solid rgba(123,97,255,0.2)', background: '#faf8ff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: '#7b61ff' }}>✕</button>
        </div>
        <div style={{ padding: '28px 32px 32px', fontSize: 14, color: '#5b4a7a', lineHeight: 1.8 }}>
          <p>Contenu de la section {titles[type]}. Pour toute question : <strong>support@{platformName.toLowerCase()}.tn</strong></p>
        </div>
        <div style={{ padding: '0 32px 28px' }}>
          <button onClick={onClose} style={{ width: '100%', padding: 14, borderRadius: 14, background: 'linear-gradient(135deg, #7b61ff, #ff6b9a)', color: '#fff', fontWeight: 800, fontSize: 14, border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
            J'ai compris ✓
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main Component ── */
const LandingPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { platformName } = useApp();
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [legalModal, setLegalModal] = useState(null);
  const [conseils, setConseils] = useState(DEMO_CONSEILS);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [offres, setOffres] = useState([]);
  const [offresLoading, setOffresLoading] = useState(true);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setScrolled(window.scrollY > 24);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const base = window.location.origin.includes('localhost') ? 'http://localhost:8081' : '';
    fetch(`${base}/api/blog/public`)
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (Array.isArray(data) && data.length > 0) setConseils(data.filter(a => a.publie).slice(0, 3)); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const base = window.location.origin.includes('localhost') ? 'http://localhost:8081' : '';
    setOffresLoading(true);
    fetch(`${base}/api/offres/ouvertes`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setOffres(data.slice(0, 6));
        } else {
          setOffres(SAMPLE_JOBS.map(j => ({
            id: j.id, titre: j.title, entrepriseNom: j.company,
            localisation: j.location, typeContrat: j.type,
            salaire: j.salary, createdAt: null,
            _logo: j.logo, _logoBg: j.logoBg, _logoColor: j.logoColor,
          })));
        }
      })
      .catch(() => {
        setOffres(SAMPLE_JOBS.map(j => ({
          id: j.id, titre: j.title, entrepriseNom: j.company,
          localisation: j.location, typeContrat: j.type,
          salaire: j.salary, createdAt: null,
          _logo: j.logo, _logoBg: j.logoBg, _logoColor: j.logoColor,
        })));
      })
      .finally(() => setOffresLoading(false));
  }, []);

  const go = (path) => navigate(path);
  const handleSearch = () => navigate('/login');
  const handleKD = (e) => { if (e.key === 'Enter') handleSearch(); };
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <>
      <style>{`
        @keyframes lp2-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-12px)} }
        @keyframes lp2-scroll { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
        @keyframes lp2-pulse { 0%,100%{opacity:.4;transform:scale(1)} 50%{opacity:.8;transform:scale(1.05)} }
        .lp2-feat-card:hover { transform: translateY(-6px); box-shadow: 0 20px 50px rgba(123,97,255,0.12) !important; border-color: rgba(123,97,255,0.3) !important; }
        .lp2-cat-card:hover { transform: translateY(-5px); box-shadow: 0 16px 40px rgba(123,97,255,0.12) !important; border-color: rgba(123,97,255,0.25) !important; }
        .lp2-job-card:hover { transform: translateY(-5px); box-shadow: 0 16px 40px rgba(123,97,255,0.12) !important; border-color: rgba(123,97,255,0.25) !important; }
        .lp2-nav-link:hover { color: #7b61ff !important; }
        .lp2-popular-tag:hover { background: rgba(123,97,255,0.15) !important; }
        .lp2-footer-link:hover { color: #a66cff !important; }
        .lp2-cta-secondary:hover { background: rgba(255,255,255,0.25) !important; }
        .lp2-btn-login:hover { background: rgba(123,97,255,0.08) !important; border-color: #7b61ff !important; }
        .lp2-btn-cta:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(123,97,255,0.5) !important; }
        .lp2-search-btn:hover { transform: translateY(-1px); box-shadow: 0 8px 24px rgba(123,97,255,0.55) !important; }
        .lp2-cta-primary:hover { transform: translateY(-2px); box-shadow: 0 12px 36px rgba(0,0,0,0.3) !important; }
        @media (max-width: 900px) {
          .lp2-nav-links { display: none !important; }
          .lp2-nav-right { display: none !important; }
          .lp2-hero-title { font-size: 42px !important; }
          .lp2-footer-top { grid-template-columns: 1fr !important; }
          .lp2-about-grid { grid-template-columns: 1fr !important; }
          .lp2-nav-mobile-btn { display: flex !important; }
          .lp2-stats { gap: 28px !important; }
          .lp2-stat-num { font-size: 30px !important; }
          .lp2-search-box { flex-direction: column; padding: 16px !important; }
          .lp2-search-divider { width: 100% !important; height: 1px !important; margin: 8px 0 !important; }
          .lp2-search-input-wrap { width: 100% !important; }
          .lp2-cta-title { font-size: 34px !important; }
          .lp2-section-title { font-size: 30px !important; }
        }
        ::placeholder { color: #c4b5d9 !important; }
      `}</style>

      <div style={S.wrap}>

        {/* ── NAV ── */}
        <nav style={S.nav(scrolled)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div style={S.logoIcon}>{platformName.charAt(0).toUpperCase()}</div>
            <span style={S.logoName}>{platformName}</span>
          </div>

          <div className="lp2-nav-links" style={S.navLinks}>
            {[['Accueil', () => window.scrollTo({ top: 0, behavior: 'smooth' })], [t('nav.offers'), () => scrollTo('offres-section')], ['Conseils', () => scrollTo('conseils-section')], ['À propos', () => scrollTo('about-section')]].map(([label, action]) => (
              <span key={label} className="lp2-nav-link" style={S.navLink} onClick={action}>{label}</span>
            ))}
          </div>

          <div className="lp2-nav-right" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="lp2-btn-login" style={S.btnLogin} onClick={() => go('/login')}>{t('nav.login')}</button>
            <button className="lp2-btn-cta" style={S.btnCta} onClick={() => go('/register')}>{t('nav.register')}</button>
            <LanguageSwitcher variant="light" />
          </div>

          <button className="lp2-nav-mobile-btn" style={{ display: 'none', background: 'none', border: 'none', cursor: 'pointer', color: '#7b61ff' }} onClick={() => setMobileOpen(v => !v)}>
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </nav>

        {/* Mobile menu */}
        {mobileOpen && (
          <div style={{ position: 'fixed', top: 76, left: 0, right: 0, background: '#fff', borderBottom: '1px solid rgba(123,97,255,0.15)', zIndex: 999, padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[['Accueil', () => { window.scrollTo({ top: 0, behavior: 'smooth' }); setMobileOpen(false); }], [t('nav.offers'), () => { scrollTo('offres-section'); setMobileOpen(false); }]].map(([label, action]) => (
              <span key={label} onClick={action} style={{ fontSize: 16, fontWeight: 700, color: '#1a0a2e', cursor: 'pointer', padding: '8px 0' }}>{label}</span>
            ))}
            <button style={{ ...S.btnCta, width: '100%', justifyContent: 'center', padding: '14px' }} onClick={() => go('/register')}>{t('nav.register')}</button>
          </div>
        )}

        {/* ── HERO ── */}
        <header style={S.hero}>
          <div style={S.heroBg}>
            <div style={S.heroGlow1} />
            <div style={S.heroGlow2} />
            <div style={S.heroGlow3} />
            <div style={S.heroGrid} />
            {/* Floating dots */}
            {[
              { s:8,  t:'18%', l:'8%',  d:7,  dl:0   },
              { s:5,  t:'28%', l:'88%', d:9,  dl:1.5 },
              { s:10, t:'62%', l:'4%',  d:8,  dl:0.8 },
              { s:6,  t:'78%', l:'92%', d:10, dl:2.2 },
              { s:4,  t:'22%', l:'62%', d:6,  dl:1   },
              { s:7,  t:'55%', l:'78%', d:11, dl:3   },
              { s:5,  t:'88%', l:'28%', d:8,  dl:0.5 },
              { s:6,  t:'12%', l:'48%', d:9,  dl:2   },
            ].map((p, i) => (
              <div key={i} style={{
                position: 'absolute', top: p.t, left: p.l,
                width: p.s, height: p.s, borderRadius: '50%',
                background: i % 2 === 0 ? 'rgba(123,97,255,0.4)' : 'rgba(255,107,154,0.35)',
                animation: `lp2-float ${p.d}s ease-in-out ${p.dl}s infinite`,
                pointerEvents: 'none',
                willChange: 'transform',
              }} />
            ))}
          </div>

          <div style={S.heroContent}>
            <Reveal delay={0}>
              <div style={S.heroTag}>
                <Sparkles size={12} />
                {t('landing.tag')}
              </div>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="lp2-hero-title" style={S.heroTitle}>
                {t('landing.heroTitle1')}{' '}
                <span style={S.heroTitleAccent}>{t('landing.heroTitle2')}</span>
              </h1>
            </Reveal>

            <Reveal delay={160}>
              <p style={S.heroDesc}>{t('landing.heroDesc')}</p>
            </Reveal>

            <Reveal delay={240}>
              <div className="lp2-search-box" style={S.searchBox}>
                <div className="lp2-search-input-wrap" style={{ ...S.searchInput, minWidth: 0 }}>
                  <Search size={20} color="#7b61ff" />
                  <input style={S.searchInputEl} placeholder={t('landing.searchJob')} value={keyword} onChange={e => setKeyword(e.target.value)} onKeyDown={handleKD} />
                </div>
                <div className="lp2-search-divider" style={S.searchDivider} />
                <div className="lp2-search-input-wrap" style={{ ...S.searchInput, minWidth: 0 }}>
                  <MapPin size={20} color="#c4b5d9" />
                  <input style={S.searchInputEl} placeholder={t('landing.searchLoc')} value={location} onChange={e => setLocation(e.target.value)} onKeyDown={handleKD} />
                </div>
                <button className="lp2-search-btn" style={S.btnSearch} onClick={handleSearch}>
                  {t('landing.searchBtn')} <ArrowRight size={16} />
                </button>
              </div>
            </Reveal>

            <Reveal delay={300}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <span style={S.popularLabel}>Populaire :</span>
                {['React Developer', 'DevOps', 'Data Analyst', 'UX Designer'].map(tag => (
                  <span key={tag} className="lp2-popular-tag" style={S.popularTag} onClick={handleSearch}>{tag}</span>
                ))}
              </div>
            </Reveal>

            <Reveal delay={380}>
              <div className="lp2-stats" style={S.stats}>
                {[['12k+', t('landing.statJobs')], ['500+', t('landing.statCompanies')], ['25k+', t('landing.statCandidats')]].map(([num, label]) => (
                  <div key={label} style={S.statItem}>
                    <span className="lp2-stat-num" style={{ ...S.statNum }}>
                      <span style={S.statNumAccent}>{num}</span>
                    </span>
                    <p style={S.statLabel}>{label}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </header>

        {/* ── PARTNERS ── */}
        <div style={S.partners}>
          <p style={S.partnersLabel}>Ils nous font confiance</p>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ display: 'flex', width: 'max-content', animation: 'lp2-scroll 24s linear infinite' }}>
              {['Orange', 'Sopra', 'Telnet', 'Axian', 'Vermeg', 'BFI Group', 'Ooredoo', 'Orange', 'Sopra', 'Telnet', 'Axian', 'Vermeg', 'BFI Group', 'Ooredoo'].map((p, i) => (
                <span key={i} style={S.partnerLogo}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: i % 2 === 0 ? '#7b61ff' : '#ff6b9a', display: 'inline-block' }} />
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ── FEATURES ── */}
        <section style={S.sectionWrap('#fff')}>
          <div style={S.sectionInner}>
            <Reveal>
              <div style={{ textAlign: 'center' }}>
                <div style={S.sectionTag}><Award size={11} /> Pourquoi nous choisir</div>
                <h2 className="lp2-section-title" style={S.sectionTitle}>{t('landing.whyTitle', { name: platformName })}</h2>
                <p style={{ ...S.sectionSub, margin: '0 auto' }}>{t('landing.whyDesc')}</p>
              </div>
            </Reveal>
            <div style={S.featGrid}>
              {[
                { icon: <Zap size={26} />, title: t('landing.feat1Title'), desc: t('landing.feat1Desc') },
                { icon: <ShieldCheck size={26} />, title: t('landing.feat2Title'), desc: t('landing.feat2Desc') },
                { icon: <Globe size={26} />, title: t('landing.feat3Title'), desc: t('landing.feat3Desc') },
                { icon: <Brain size={26} />, title: 'Matching par IA', desc: 'Notre algorithme analyse votre profil et vous propose les offres les plus compatibles avec vos compétences.' },
                { icon: <Rocket size={26} />, title: 'Carrière accélérée', desc: 'Des conseils personnalisés, des formations certifiantes et un accompagnement de A à Z.' },
                { icon: <Users size={26} />, title: 'Réseau de qualité', desc: 'Rejoignez 25 000+ professionnels tunisiens sur la plateforme la plus active du pays.' },
              ].map((f, i) => (
                <Reveal key={i} delay={i * 80} from="bottom">
                  <div className="lp2-feat-card" style={S.featCard}>
                    <div style={S.featIcon}>{f.icon}</div>
                    <h4 style={S.featTitle}>{f.title}</h4>
                    <p style={S.featDesc}>{f.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── CATEGORIES ── */}
        <section style={S.sectionWrap('#faf8ff')}>
          <div style={S.sectionInner}>
            <Reveal>
              <div style={{ textAlign: 'center' }}>
                <div style={S.sectionTag}><TrendingUp size={11} /> Explorez par domaine</div>
                <h2 className="lp2-section-title" style={S.sectionTitle}>Trouvez votre secteur</h2>
                <p style={{ ...S.sectionSub, margin: '0 auto' }}>Des milliers d'opportunités dans tous les domaines tech et business.</p>
              </div>
            </Reveal>
            <div style={S.catGrid}>
              {CATEGORIES.map((cat, i) => (
                <Reveal key={cat.name} delay={i * 55} from="bottom">
                  <div className="lp2-cat-card" style={S.catCard(cat.color)} onClick={handleSearch}>
                    <div style={S.catIcon}>{cat.icon}</div>
                    <div style={S.catName}>{cat.name}</div>
                    <div style={S.catCount}>{cat.count}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: cat.color, fontSize: 12, fontWeight: 700, marginTop: 4 }}>
                      Voir les offres <ChevronRight size={12} />
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── JOBS ── */}
        <section style={S.sectionWrap('#fff')} id="offres-section">
          <div style={S.sectionInner}>
            <Reveal>
              <div style={S.jobsHeader}>
                <div>
                  <div style={{ ...S.sectionTag, marginBottom: 10 }}><Zap size={11} /> Offres récentes</div>
                  <h2 className="lp2-section-title" style={{ ...S.sectionTitle, marginBottom: 0 }}>Offres du moment {!offresLoading && offres.length > 0 && <span style={{ fontSize: 15, fontWeight: 600, color: '#9b8ab4' }}>({offres.length})</span>}</h2>
                </div>
                <button onClick={() => go('/login')} style={{ background: 'none', border: '1.5px solid rgba(123,97,255,0.25)', color: '#7b61ff', padding: '10px 22px', borderRadius: 12, cursor: 'pointer', fontSize: 14, fontWeight: 700, fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 8, transition: '0.2s', whiteSpace: 'nowrap' }}>
                  Voir tout <ChevronRight size={16} />
                </button>
              </div>
            </Reveal>
            {offresLoading ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
                {[1,2,3,4].map(i => (
                  <div key={i} style={{ ...S.jobCard, background: '#f8f5ff', border: '1.5px solid rgba(123,97,255,0.08)', animation: 'pulse 1.5s ease-in-out infinite' }}>
                    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 16 }}>
                      <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(123,97,255,0.1)', flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ height: 14, background: 'rgba(123,97,255,0.08)', borderRadius: 6, marginBottom: 8, width: '80%' }} />
                        <div style={{ height: 11, background: 'rgba(123,97,255,0.06)', borderRadius: 5, width: '50%' }} />
                      </div>
                    </div>
                    <div style={{ height: 10, background: 'rgba(123,97,255,0.06)', borderRadius: 5, marginBottom: 8, width: '40%' }} />
                  </div>
                ))}
              </div>
            ) : (
              <div style={S.jobsGrid}>
                {offres.map((offre, i) => {
                  const COLORS = ['#7b61ff','#ff6b9a','#a66cff','#26c1c9','#f59e0b','#10b981'];
                  const BGS    = ['rgba(123,97,255,0.15)','rgba(255,107,154,0.15)','rgba(166,108,255,0.15)','rgba(38,193,201,0.15)','rgba(245,158,11,0.15)','rgba(16,185,129,0.15)'];
                  const logoColor = offre._logoColor || COLORS[i % COLORS.length];
                  const logoBg   = offre._logoBg   || BGS[i % BGS.length];
                  const logoLetter = offre._logo || (offre.entrepriseNom?.[0] || offre.titre?.[0] || '?').toUpperCase();
                  const isNew = offre.createdAt
                    ? (Date.now() - new Date(offre.createdAt).getTime()) < 7 * 24 * 3600 * 1000
                    : false;
                  return (
                    <Reveal key={offre.id} delay={i * 80} from="bottom">
                      <div className="lp2-job-card" style={S.jobCard} onClick={handleSearch}>
                        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                          <div style={S.jobLogo(logoBg, logoColor)}>{logoLetter}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ ...S.jobTitle, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{offre.titre}</div>
                            <div style={S.jobCompany}>{offre.entrepriseNom || '—'}</div>
                            <div style={S.jobLoc}><MapPin size={11} /> {offre.localisation || '—'}</div>
                          </div>
                          {isNew && <span style={S.jobNew}>Nouveau</span>}
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {offre.typeContrat && <span style={S.jobTag('type')}>{offre.typeContrat}</span>}
                          {offre.salaire && <span style={S.jobTag('sal')}>💰 {offre.salaire}</span>}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid rgba(123,97,255,0.08)' }}>
                          <span style={{ fontSize: 12, color: '#9b8ab4' }}>Voir détails →</span>
                          <button style={S.jobApply} onClick={e => { e.stopPropagation(); go('/login'); }}>Postuler</button>
                        </div>
                      </div>
                    </Reveal>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ── ABOUT ── */}
        <section style={S.sectionWrap('#faf8ff')} id="about-section">
          <div style={S.sectionInner}>
            <div className="lp2-about-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 80, alignItems: 'center' }}>
              <Reveal from="left">
                <div>
                  <div style={{ ...S.sectionTag, marginBottom: 16 }}><Award size={11} /> À propos</div>
                  <h2 className="lp2-section-title" style={{ ...S.sectionTitle, textAlign: 'left' }}>La plateforme pensée pour le marché tunisien</h2>
                  <p style={{ ...S.sectionSub, marginBottom: 36, maxWidth: '100%' }}>
                    {platformName} connecte les talents tunisiens aux entreprises locales et internationales. IA de matching, gestion des visas, formations — tout en un seul endroit.
                  </p>
                  {[
                    { icon: '🎯', color: '#7b61ff', title: 'Matching IA', desc: 'Score de compatibilité CV/offre calculé en temps réel par notre IA.' },
                    { icon: '✈️', color: '#ff6b9a', title: 'Gestion des visas', desc: 'Suivi complet des demandes de visa depuis votre dashboard.' },
                    { icon: '📊', color: '#a66cff', title: 'Analyse ATS', desc: 'Optimisez votre CV pour les systèmes de filtrage automatique.' },
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', gap: 16, marginBottom: 22, alignItems: 'flex-start' }}>
                      <div style={{ width: 46, height: 46, background: `${item.color}15`, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0, border: `1.5px solid ${item.color}25` }}>{item.icon}</div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 4, color: '#1a0a2e' }}>{item.title}</div>
                        <div style={{ color: '#7a6a9a', fontSize: 13, lineHeight: 1.6 }}>{item.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </Reveal>
              <Reveal from="right">
                <div style={{ background: '#fff', border: '1.5px solid rgba(123,97,255,0.12)', borderRadius: 28, padding: 36, boxShadow: '0 16px 50px rgba(123,97,255,0.08)' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#c4b5d9', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 28 }}>Comment ça marche</div>
                  {[
                    { num: '01', title: 'Inscrivez-vous gratuitement', desc: 'Compte candidat ou entreprise en moins de 2 minutes.' },
                    { num: '02', title: 'Complétez votre profil', desc: 'CV, compétences, photo — notre IA calcule votre score ATS.' },
                    { num: '03', title: 'Postulez ou publiez', desc: 'En un clic : candidats postulent, entreprises reçoivent des profils qualifiés.' },
                    { num: '04', title: 'Suivez en temps réel', desc: 'Notifications email, statuts candidatures, gestion des visas.' },
                  ].map((step, i) => (
                    <div key={i} style={{ display: 'flex', gap: 16, paddingBottom: i < 3 ? 22 : 0, marginBottom: i < 3 ? 22 : 0, borderBottom: i < 3 ? '1px solid rgba(123,97,255,0.08)' : 'none' }}>
                      <div style={{ width: 34, height: 34, background: 'linear-gradient(135deg, rgba(123,97,255,0.12), rgba(255,107,154,0.08))', border: '1.5px solid rgba(123,97,255,0.2)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900, color: '#7b61ff', flexShrink: 0 }}>{step.num}</div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 4, color: '#1a0a2e' }}>{step.title}</div>
                        <div style={{ color: '#9b8ab4', fontSize: 13, lineHeight: 1.55 }}>{step.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ── BLOG ── */}
        <section style={S.sectionWrap('#fff')} id="conseils-section">
          <div style={S.sectionInner}>
            <Reveal>
              <div style={{ textAlign: 'center', marginBottom: 56 }}>
                <div style={S.sectionTag}><BookOpen size={11} /> Conseils carrière</div>
                <h2 className="lp2-section-title" style={S.sectionTitle}>Nos derniers articles</h2>
                <p style={{ ...S.sectionSub, margin: '0 auto' }}>Des conseils pratiques pour booster votre carrière.</p>
              </div>
            </Reveal>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
              {conseils.map((a, i) => {
                const c = CAT_COLORS_BLOG[a.categorie] || { bg: 'rgba(123,97,255,0.08)', color: '#7b61ff' };
                return (
                  <Reveal key={a.id} delay={i * 100} from="bottom">
                    <div
                      onClick={() => go('/login')}
                      style={{ background: '#faf8ff', border: '1.5px solid rgba(123,97,255,0.1)', borderRadius: 22, padding: 28, cursor: 'pointer', transition: '0.25s', height: '100%', display: 'flex', flexDirection: 'column' }}
                      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-6px)'; e.currentTarget.style.boxShadow = '0 16px 40px rgba(123,97,255,0.12)'; e.currentTarget.style.borderColor = 'rgba(123,97,255,0.25)'; }}
                      onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'rgba(123,97,255,0.1)'; }}
                    >
                      <span style={{ background: c.bg, color: c.color, fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 100, display: 'inline-flex', alignItems: 'center', gap: 4, width: 'fit-content', marginBottom: 18 }}>
                        <Tag size={9} /> {a.categorie}
                      </span>
                      <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 12px', color: '#1a0a2e', lineHeight: 1.45, flex: 1 }}>{a.titre}</h3>
                      <p style={{ color: '#7a6a9a', fontSize: 13, lineHeight: 1.7, margin: '0 0 20px' }}>{a.resume}</p>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#c4b5d9', fontSize: 12 }}>
                          <Clock size={12} /> {a.tempsLecture} min
                        </div>
                        <span style={{ color: '#7b61ff', fontSize: 13, fontWeight: 700 }}>Lire →</span>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
            <Reveal delay={300}>
              <div style={{ textAlign: 'center', marginTop: 48 }}>
                <button style={S.btnCta} className="lp2-btn-cta" onClick={() => go('/login')}>
                  Voir tous les articles <ArrowRight size={16} />
                </button>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── TESTIMONIALS ── */}
        <section style={S.sectionWrap('#faf8ff')}>
          <div style={S.sectionInner}>
            <Reveal>
              <div style={{ textAlign: 'center', marginBottom: 56 }}>
                <div style={S.sectionTag}><Star size={11} /> Témoignages</div>
                <h2 className="lp2-section-title" style={S.sectionTitle}>Ce que disent nos utilisateurs</h2>
              </div>
            </Reveal>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 24 }}>
              {TESTIMONIALS.map((t2, i) => (
                <Reveal key={i} delay={i * 110} from="bottom">
                  <div style={{ background: '#fff', border: '1.5px solid rgba(123,97,255,0.1)', borderRadius: 22, padding: 32, display: 'flex', flexDirection: 'column', gap: 18, boxShadow: '0 4px 20px rgba(123,97,255,0.05)' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {[1,2,3,4,5].map(s => <Star key={s} size={14} fill="#f59e0b" color="#f59e0b" />)}
                    </div>
                    <p style={{ color: '#5b4a7a', fontSize: 14, lineHeight: 1.78, margin: 0, fontStyle: 'italic' }}>"{t2.text}"</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 'auto' }}>
                      <div style={{ width: 44, height: 44, borderRadius: 14, background: t2.bg, color: t2.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 15, flexShrink: 0 }}>{t2.initials}</div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 14, color: '#1a0a2e' }}>{t2.name}</div>
                        <div style={{ fontSize: 12, color: '#9b8ab4' }}>{t2.role}</div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section style={S.ctaSection}>
          <div style={S.ctaGlow} />
          {/* Decorative circles */}
          <div style={{ position: 'absolute', top: '10%', left: '5%', width: 120, height: 120, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.15)', animation: 'lp2-pulse 4s ease-in-out infinite', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', bottom: '10%', right: '5%', width: 80, height: 80, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.12)', animation: 'lp2-pulse 5s ease-in-out 1s infinite', pointerEvents: 'none' }} />
          <Reveal>
            <div style={{ position: 'relative', maxWidth: 680, margin: '0 auto' }}>
              <h2 className="lp2-cta-title" style={S.ctaTitle}>{t('landing.ctaTitle')}</h2>
              <p style={S.ctaDesc}>{t('landing.ctaDesc', { name: platformName })}</p>
              <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button className="lp2-cta-primary" style={S.ctaBtnPrimary} onClick={() => go('/register')}>
                  {t('landing.ctaBtn')} <ArrowRight size={18} />
                </button>
                <button className="lp2-cta-secondary" style={S.ctaBtnSecondary} onClick={() => scrollTo('offres-section')}>
                  <Play size={16} /> Voir les offres
                </button>
              </div>
            </div>
          </Reveal>
        </section>

        {/* ── FOOTER ── */}
        <footer style={S.footer}>
          <div className="lp2-footer-top" style={S.footerTop}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', marginBottom: 16 }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                <div style={{ ...S.logoIcon, width: 36, height: 36, fontSize: 16 }}>{platformName.charAt(0).toUpperCase()}</div>
                <span style={{ ...S.logoName, color: '#fff' }}>{platformName}</span>
              </div>
              <p style={S.footerDesc}>La plateforme de recrutement n°1 en Tunisie. Connectez talents et entreprises en toute simplicité.</p>
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                {[{ icon: '💼', href: 'https://linkedin.com' }, { icon: '🐦', href: 'https://twitter.com' }, { icon: '📘', href: 'https://facebook.com' }].map((s, i) => (
                  <a key={i} href={s.href} target="_blank" rel="noreferrer"
                    style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(123,97,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, transition: '0.2s', textDecoration: 'none' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(123,97,255,0.2)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}>
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>
            {[
              { title: 'Candidats', links: [['Parcourir les offres', () => scrollTo('offres-section')], ['Créer un compte', () => go('/register')], ['Se connecter', () => go('/login')], ['Mon profil', () => go('/login')]] },
              { title: 'Entreprises', links: [['Publier une offre', () => go('/register')], ['Compte RH', () => go('/register')], ['Tableau de bord', () => go('/login')], ['Gérer les candidatures', () => go('/login')]] },
              { title: 'Légal', links: [['Confidentialité', () => setLegalModal('privacy')], ["Conditions d'utilisation", () => setLegalModal('terms')], ['Cookies', () => setLegalModal('cookies')], ["Centre d'aide", () => setLegalModal('help')]] },
            ].map(col => (
              <div key={col.title} style={S.footerCol}>
                <h5 style={S.footerColTitle}>{col.title}</h5>
                {col.links.map(([label, action]) => (
                  <span key={label} className="lp2-footer-link" style={S.footerLink} onClick={action}>{label}</span>
                ))}
              </div>
            ))}
          </div>
          <div style={{ ...S.footerBottom, maxWidth: 1140, margin: '0 auto' }}>
            <span style={S.footerCopy}>© 2026 {platformName}. All rights reserved.</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <span className="lp2-footer-link" style={{ ...S.footerLink, marginBottom: 0 }} onClick={() => setLegalModal('privacy')}>Privacy</span>
              <span className="lp2-footer-link" style={{ ...S.footerLink, marginBottom: 0 }} onClick={() => setLegalModal('terms')}>Terms</span>
              <LanguageSwitcher variant="dark" />
            </div>
          </div>
        </footer>

      </div>

      <LegalModal type={legalModal} platformName={platformName} onClose={() => setLegalModal(null)} />
    </>
  );
};

export default LandingPage;