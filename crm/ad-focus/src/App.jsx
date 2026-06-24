import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import eventEmitter from './shared/services/eventEmitter';
import { authService } from './shared/services/api';
import { useI18n } from './i18n/LanguageContext';
import './App.css';

// Módulos
import AuthModule from './modules/auth/AuthModule';
import PanelModule from './modules/panel/PanelModule';
import ChatsModule from './modules/chats/ChatsModule';
import ReservationsModule from './modules/reservations/ReservationsModule';
import CustomersModule from './modules/customers/CustomersModule';
import AdminModule from './modules/admin/AdminModule';

const THEME_STORAGE_KEY = 'crm_theme_mode';

function parseJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const normalized = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(normalized));
  } catch {
    return null;
  }
}

function isTokenUsable(token) {
  if (!token || typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (!trimmed) return false;

  const payload = parseJwtPayload(trimmed);
  if (!payload) return false;

  if (payload.exp) {
    const nowInSeconds = Math.floor(Date.now() / 1000);
    if (payload.exp <= nowInSeconds) return false;
  }

  return true;
}

function getInitialDarkMode() {
  const savedMode = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedMode === 'light') return false;
  if (savedMode === 'dark') return true;
  return true;
}

// Estados globales del CRM
function App() {
  const { tr } = useI18n();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [darkMode, setDarkMode] = useState(getInitialDarkMode);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    // Verificar autenticación al cargar
    const checkAuth = async () => {
      const pathname = window.location.pathname;
      const isLoginPath = pathname.endsWith('/login') || pathname.includes('/login/');

      try {
        // En login evitamos verify para no generar 401 esperados por tokens viejos/revocados.
        if (isLoginPath) {
          authService.logout();
          setIsAuthenticated(false);
          setUser(null);
          setLoading(false);
          return;
        }

        const token = authService.getToken();
        if (!isTokenUsable(token)) {
          authService.logout();
          setIsAuthenticated(false);
          setUser(null);
          setLoading(false);
          return;
        }

        // Render optimista: muestra la UI inmediatamente usando el usuario cacheado.
        const cachedUser = authService.getCachedUser();
        setIsAuthenticated(true);
        if (cachedUser) {
          setUser(cachedUser);
        }
        setLoading(false);

        const verifyTimeout = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('AUTH_VERIFY_TIMEOUT')), 7000)
        );

        const response = await Promise.race([authService.verify(), verifyTimeout]);
        const verifiedUser = response.user || response;

        setIsAuthenticated(true);
        setUser(verifiedUser || cachedUser || null);
      } catch (error) {
        if (error?.response?.status === 401) {
          authService.logout();
          setIsAuthenticated(false);
          setUser(null);
        } else {
          console.warn('[App] Error verificando sesión:', error?.message || error);
          // Mantenemos la sesión optimista para evitar bloquear la UI por latencia de red.
        }
      }
    };

    checkAuth();
  }, []);

  // ============================================================
  // INICIAR POLLING GLOBAL DE WEBHOOKS
  // ============================================================
  useEffect(() => {
    if (isAuthenticated) {
      console.log('[App] 🚀 Iniciando polling global de webhooks...');
      eventEmitter.startPolling();
      
      // Limpiar al desmontar (pero no detener, para que continúe en otras rutas)
      return () => {
        // No detenemos el polling aquí - debe ser global
      };
    }
  }, [isAuthenticated]);

  if (loading) {
    return <div className="app-loading">{tr('Cargando...')}</div>;
  }

  const pathSegments = window.location.pathname.split('/').filter(Boolean);
  const baseSegments = pathSegments[0] === 'crm' ? pathSegments.slice(0, 2) : pathSegments.slice(0, 1);
  const routerBasename = baseSegments.length ? `/${baseSegments.join('/')}` : '/';

  return (
    <BrowserRouter basename={routerBasename}>
      <Routes>
        {/* Ruta de autenticación */}
        <Route path="/login/*" element={<AuthModule setIsAuthenticated={setIsAuthenticated} setUser={setUser} />} />

        {/* Rutas protegidas del CRM */}
        {isAuthenticated ? (
          <>
            <Route path="/panel/*" element={<PanelModule user={user} darkMode={darkMode} setDarkMode={setDarkMode} setUser={setUser} />} />
            <Route path="/chats/*" element={<ChatsModule user={user} darkMode={darkMode} setDarkMode={setDarkMode} setUser={setUser} />} />
            <Route path="/reservations/*" element={<ReservationsModule user={user} darkMode={darkMode} setDarkMode={setDarkMode} setUser={setUser} />} />
            <Route path="/clientes/*" element={<CustomersModule user={user} darkMode={darkMode} setDarkMode={setDarkMode} setUser={setUser} />} />
            <Route path="/admin/*" element={<AdminModule user={user} darkMode={darkMode} setDarkMode={setDarkMode} setUser={setUser} />} />
            {/* Redireccionar a panel por defecto */}
            <Route path="/" element={<Navigate to="/panel" replace />} />
          </>
        ) : (
          <Route path="*" element={<Navigate to="/login" replace />} />
        )}
      </Routes>
    </BrowserRouter>
  );
}

export default App;