// src/App.js
import React from "react";
import { BrowserRouter as Router, Routes, Route, useNavigate, Navigate } from "react-router-dom";

import LandingPage       from "./components/LandingPage";
import Login             from "./components/Login";
import Register          from "./components/Register";
import ForgotPassword    from "./components/ForgotPassword";
import ResetPassword     from "./components/ResetPassword"
import AdminDashboard    from "./components/admin/AdminDashboard";
import VerifyEmail       from "./components/VerifyEmail";
import DashboardCandidat from "./components/candidat/DashboardCandidat";
import GestionOffres from "./components/gestion/GestionOffres";

// ── Utilitaire : récupérer le rôle stocké ──
const getRole = () => localStorage.getItem("role");

// ── Route protégée — redirige vers /login si pas de rôle ──
function ProtectedRoute({ children, allowedRoles }) {
  const role = getRole();
  if (!role) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(role)) return <Navigate to="/" replace />;
  return children;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/"                element={<LandingPage />} />
        <Route path="/login"           element={<LoginWrapper />} />
        <Route path="/register"        element={<RegisterWrapper />} />
        <Route path="/forgot-password" element={<ForgotPasswordWrapper />} />
        <Route path="/reset-password"  element={<ResetPasswordWrapper />} />
        <Route path="/verify-email"    element={<VerifyEmail />} />

        {/* Routes protégées */}
        <Route path="/dashboard" element={
          <ProtectedRoute allowedRoles={["CANDIDAT", "ENTREPRISE"]}>
            <DashboardWrapper />
          </ProtectedRoute>
        } />
        <Route path="/admin" element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminWrapper />
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

// ── Wrappers avec navigation ──

const LoginWrapper = () => {
  const navigate = useNavigate();
  return (
    <Login
      goRegister={() => navigate("/register")}
      goForgot={() => navigate("/forgot-password")}
      onLoginSuccess={(role) => {
        localStorage.setItem("role", role);
        if (role === "ADMIN") navigate("/admin");
        else navigate("/dashboard");
      }}
    />
  );
};

const DashboardWrapper = () => {
  const navigate = useNavigate();
  const role = getRole();
  const handleLogout = () => { localStorage.clear(); navigate("/login"); };
  if (role === "ENTREPRISE") return <GestionOffres     onLogout={handleLogout} />;
  if (role === "CANDIDAT")   return <DashboardCandidat onLogout={handleLogout} />;
  return <Navigate to="/login" replace />;
};

const RegisterWrapper       = () => { const nav = useNavigate(); return <Register       goLogin={() => nav("/login")} />; };
const ForgotPasswordWrapper = () => { const nav = useNavigate(); return <ForgotPassword goLogin={() => nav("/login")} />; };
const ResetPasswordWrapper  = () => { const nav = useNavigate(); return <ResetPassword  goLogin={() => nav("/login")} />; };
const AdminWrapper          = () => {
  const nav = useNavigate();
  return <AdminDashboard onLogout={() => { localStorage.clear(); nav("/login"); }} />;
};

export default App;
