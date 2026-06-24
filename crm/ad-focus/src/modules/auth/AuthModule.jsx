import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../shared/services/api';
import { FaUser, FaLock, FaArrowRight } from 'react-icons/fa';
import ENV_CONFIG from '../../config/env';
import { useI18n } from '../../i18n/LanguageContext';
import './Auth.css';

function AuthModule({ setIsAuthenticated, setUser }) {
  const navigate = useNavigate();
  const { tr, language, setLanguage } = useI18n();
  const appName = useMemo(() => {
    const raw = String(ENV_CONFIG?.APP?.NAME || 'Reservity').trim();
    return raw.replace(/\s+CRM$/i, '').trim() || 'Reservity';
  }, []);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const inferLanguageFromBrowser = () => {
      const browserLangs = [
        ...(Array.isArray(navigator.languages) ? navigator.languages : []),
        navigator.language || '',
        navigator.userLanguage || '',
      ]
        .map((value) => String(value).toLowerCase())
        .filter(Boolean);

      return browserLangs.some((value) => value.startsWith('es')) ? 'es' : 'en';
    };

    const detectLanguageForLogin = async () => {
      const spanishCountries = new Set([
        'AR', 'BO', 'CL', 'CO', 'CR', 'CU', 'DO', 'EC', 'SV', 'GQ', 'GT',
        'HN', 'MX', 'NI', 'PA', 'PY', 'PE', 'PR', 'ES', 'UY', 'VE',
      ]);

      let nextLanguage = inferLanguageFromBrowser();

      try {
        const response = await fetch('https://ipapi.co/json/', {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });

        if (response.ok) {
          const geo = await response.json();
          const countryCode = String(geo?.country_code || '').toUpperCase();
          if (countryCode) {
            nextLanguage = spanishCountries.has(countryCode) ? 'es' : 'en';
          }
        }
      } catch (_) {
        // Ignore geo failures and keep browser-language fallback.
      }

      if (!cancelled && nextLanguage !== language) {
        setLanguage(nextLanguage);
      }
    };

    detectLanguageForLogin();

    return () => {
      cancelled = true;
    };
  }, [language, setLanguage]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);


    try {
      const response = await authService.login(username, password);
      const loggedUser = response.user || response;


      console.log('✅ Login exitoso:', response);
      if (setIsAuthenticated) setIsAuthenticated(true);
      if (setUser) setUser(loggedUser);
      setTimeout(() => {
        navigate('/panel');
      }, 500);
    } catch (err) {
      console.error('❌ Error de login:', err);
      const rawError = err.response?.data?.detail || err.message || 'Error al iniciar sesión';
      setError(tr(rawError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      {/* Elementos decorativos animados */}
      <div className="auth-orbs">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>
        <div className="orb orb-4"></div>
      </div>

      <div className="auth-layout">
        {/* Panel izquierdo — Hero visual */}
        <div className="auth-hero">
          <div className="hero-content">
            <h1 className="hero-title">
              <span className="hero-accent">{appName}</span>
            </h1>
            <p className="hero-subtitle">
              {tr('Gestión inteligente de reservas, conversaciones y clientes en un solo lugar.')}
            </p>
            <div className="hero-features">
              <div className="hero-feature">
                <span className="feature-dot"></span>
                <span>{tr('Automatiza reservas sin esfuerzo')}</span>
              </div>
              <div className="hero-feature">
                <span className="feature-dot"></span>
                <span>{tr('IA que anticipa las necesidades de tus clientes')}</span>
              </div>
              <div className="hero-feature">
                <span className="feature-dot"></span>
                <span>{tr('Conecta y gestiona desde cualquier canal')}</span>
              </div>
            </div>
            <div className="hero-badge">
              <span className="badge-title">Reservity</span>
            </div>
          </div>
          <div className="hero-decoration">
            <div className="deco-ring ring-1"></div>
            <div className="deco-ring ring-2"></div>
            <div className="deco-ring ring-3"></div>
          </div>
        </div>

        {/* Panel derecho — Formulario de login */}
        <div className="auth-form-panel">
          <div className="auth-card">
            <div className="card-header">
              <h2>{tr('Bienvenido')}</h2>
              <p>{tr('Ingresa tus credenciales para acceder al panel')}</p>
            </div>

            <form onSubmit={handleLogin} className="auth-form">
              <div className={`input-group ${focusedField === 'username' ? 'focused' : ''} ${username ? 'has-value' : ''}`}>
                <div className="input-icon">
                  <FaUser size={14} />
                </div>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onFocus={() => setFocusedField('username')}
                  onBlur={() => setFocusedField(null)}
                  placeholder={tr('Usuario')}
                  disabled={loading}
                  autoComplete="username"
                />
                <div className="input-line"></div>
              </div>

              <div className={`input-group ${focusedField === 'password' ? 'focused' : ''} ${password ? 'has-value' : ''}`}>
                <div className="input-icon">
                  <FaLock size={14} />
                </div>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  placeholder={tr('Contraseña')}
                  disabled={loading}
                  autoComplete="current-password"
                />
                <div className="input-line"></div>
              </div>

              {error && (
                <div className="error-message">
                  <span className="error-icon">⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" disabled={loading} className="login-btn">
                <span className="btn-text">
                  {loading ? tr('Verificando...') : tr('Acceder al Panel')}
                </span>
                {!loading && <FaArrowRight className="btn-arrow" size={14} />}
                {loading && <div className="btn-spinner"></div>}
              </button>
            </form>

            <div className="card-footer">
              <span>{tr('Sistema exclusivo para administradores')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthModule;
