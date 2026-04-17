import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './styles/global.css';
import './styles/landing.css';
import { LanguageProvider } from './context/LanguageContext';
import { AppProvider } from './context/AppContext';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AppProvider>
      <LanguageProvider>
        <App />
        <ToastContainer position="top-right" autoClose={3000} />
      </LanguageProvider>
    </AppProvider>
  </React.StrictMode>
);