import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FaCheckCircle, FaFacebookF, FaInstagram, FaWhatsapp } from 'react-icons/fa';
import Navbar from '../../shared/components/Navbar';
import Sidebar from '../../shared/components/Sidebar';
import { useI18n } from '../../i18n/LanguageContext';
import ENV_CONFIG from '../../config/env';
import './Admin.css';
import ChannelBotSwitches from '../../components/ChannelBotSwitches';

function AdminModule({ user, darkMode, setDarkMode, setUser }) {
  const { tr, language, setLanguage } = useI18n();
  const toggleDarkMode = () => setDarkMode(!darkMode);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectingChannel, setConnectingChannel] = useState(null);
  const tenantId = String(ENV_CONFIG?.TENANT_ID || '').trim();
  const [connectedChannels, setConnectedChannels] = useState({
    facebook: false,
    messenger: false,
    instagram: false,
    whatsapp: false,
  });

  const hasAnyConnected = useMemo(
    () => Object.values(connectedChannels).some(Boolean),
    [connectedChannels]
  );

  const connectedLabels = useMemo(() => {
    const labels = [];
    if (connectedChannels.facebook || connectedChannels.messenger) labels.push(tr('Facebook/Messenger'));
    if (connectedChannels.instagram) labels.push(tr('Instagram'));
    if (connectedChannels.whatsapp) labels.push(tr('WhatsApp'));
    return labels;
  }, [connectedChannels, tr]);

  const isFacebookConnected = connectedChannels.facebook || connectedChannels.messenger;
  const isInstagramConnected = connectedChannels.instagram;
  const isWhatsappConnected = connectedChannels.whatsapp;

  const crmUserId = useMemo(() => {
    return String(
      user?.id ||
      user?.user_id ||
      user?.usuario_id ||
      user?.username ||
      user?.email ||
      'admin'
    );
  }, [user]);

  const integrationCacheKey = useMemo(
    () => `meta_integration_connected_${crmUserId}`,
    [crmUserId]
  );

  const [integrationStatus, setIntegrationStatus] = useState(() => {
    try {
      return localStorage.getItem(integrationCacheKey) === '1' ? 'connected' : 'checking';
    } catch (_) {
      return 'checking';
    }
  });

  const getMetaAuthBaseCandidates = useCallback(() => {
    const candidates = [];
    const custom = (window.RESERVITY_META_AUTH_BASE || import.meta.env.VITE_META_AUTH_BASE || '').trim();
    if (custom) candidates.push(custom.replace(/\/$/, ''));

    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      candidates.push('http://127.0.0.1:8000');
      candidates.push('http://localhost:8000');
    }

    candidates.push(window.location.origin.replace(/\/$/, ''));
    return [...new Set(candidates)];
  }, []);

  const resolveMetaOauthUrl = useCallback(async (channel) => {
    const bases = getMetaAuthBaseCandidates();
    const routes = [
      '/api/auth/meta/login',
      '/auth/meta/login',
      '/crm/auth/meta/login',
    ];

    const channelQuery = channel ? `&channel=${encodeURIComponent(channel)}` : '';
    const tenantQuery = tenantId ? `&tenant=${encodeURIComponent(tenantId)}` : '';


    for (const base of bases) {
      for (const route of routes) {
        const endpoint = `${base}${route}?mode=json&user_id=${encodeURIComponent(crmUserId)}&ngrok-skip-browser-warning=true${channelQuery}${tenantQuery}`;
        try {
          const response = await fetch(endpoint, {
            method: 'GET',
            mode: 'cors',
            credentials: 'omit',
            headers: {
              Accept: 'application/json',
              'ngrok-skip-browser-warning': 'true',
              ...(tenantId ? { 'X-CRM-Tenant': tenantId } : {}),
            },
          });
          if (!response.ok) continue;
          const payload = await response.json();
          if (payload?.oauth_url) return payload.oauth_url;
        } catch (_) {
          // Try next candidate.
        }
      }
    }

    throw new Error(tr('No fue posible obtener el enlace OAuth de Meta.'));
  }, [crmUserId, getMetaAuthBaseCandidates, tenantId]);

  const parseConnectedChannels = useCallback((integration) => {
    const channels = integration?.channels || {};
    return {
      facebook: Boolean(channels.facebook_page_connected || integration?.facebook_page_id),
      messenger: Boolean(channels.messenger_connected || integration?.messenger_page_id),
      instagram: Boolean(channels.instagram_connected || integration?.instagram_business_id),
      whatsapp: Boolean(
        channels.whatsapp_connected ||
        integration?.whatsapp_business_id ||
        integration?.whatsapp_business_account_id ||
        integration?.whatsapp_phone_number_id
      ),
    };
  }, []);

  const isChannelConnected = useCallback((channel, flags) => {
    if (!flags) return false;
    if (channel === 'facebook') return flags.facebook || flags.messenger;
    if (channel === 'instagram') return flags.instagram;
    if (channel === 'whatsapp') return flags.whatsapp;
    return Object.values(flags).some(Boolean);
  }, []);

  const fetchIntegrationStatus = useCallback(async (silent = false) => {
    if (!silent) setIntegrationStatus('checking');
    const tenantQuery = tenantId ? `&tenant=${encodeURIComponent(tenantId)}` : '';
    const endpoint = `/api/auth/meta/integrations?user_id=${encodeURIComponent(crmUserId)}&ngrok-skip-browser-warning=true${tenantQuery}`;
    const emptyChannels = {
      facebook: false,
      messenger: false,
      instagram: false,
      whatsapp: false,
    };

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        credentials: 'omit',
        headers: {
          Accept: 'application/json',
          'ngrok-skip-browser-warning': 'true',
          ...(tenantId ? { 'X-CRM-Tenant': tenantId } : {}),
        },
      });

      if (!response.ok) {
        setIntegrationStatus('error');
        setConnectedChannels(emptyChannels);
        try { localStorage.removeItem(integrationCacheKey); } catch (_) {}
        return null;
      }

      const payload = await response.json();
      const integrations = Array.isArray(payload?.integrations) ? payload.integrations : [];
      const flags = integrations.reduce((acc, integration) => {
        const parsed = parseConnectedChannels(integration);
        return {
          facebook: acc.facebook || parsed.facebook,
          messenger: acc.messenger || parsed.messenger,
          instagram: acc.instagram || parsed.instagram,
          whatsapp: acc.whatsapp || parsed.whatsapp,
        };
      }, emptyChannels);

      const connected = Object.values(flags).some(Boolean);
      setConnectedChannels(flags);

      if (connected) {
        setIntegrationStatus('connected');
        try { localStorage.setItem(integrationCacheKey, '1'); } catch (_) {}
        return flags;
      }

      setIntegrationStatus('not_connected');
      try { localStorage.removeItem(integrationCacheKey); } catch (_) {}
      return flags;
    } catch (_) {
      setIntegrationStatus('error');
      setConnectedChannels(emptyChannels);
      try { localStorage.removeItem(integrationCacheKey); } catch (_) {}
      return null;
    }
  }, [crmUserId, integrationCacheKey, parseConnectedChannels, tenantId]);

  const handleMetaConnect = async (channel) => {
    setIsConnecting(true);
    setConnectingChannel(channel);
    let popup = null;

    try {
      const authUrl = await resolveMetaOauthUrl(channel);
      popup = window.open(authUrl, 'metaAuth', 'width=720,height=800,resizable=yes,scrollbars=yes');
      if (!popup) {
        throw new Error(tr('No se pudo abrir la ventana de autorización.'));
      }
    } catch (err) {
      console.error('Meta Connect Error:', err);
      setIsConnecting(false);
      setConnectingChannel(null);
      setIntegrationStatus('error');
      return;
    }

    const startedAt = Date.now();
    const timeoutMs = 180000;
    const intervalMs = 4000;

    const poll = async () => {
      const flags = await fetchIntegrationStatus(true);
      if (isChannelConnected(channel, flags)) {
        setIsConnecting(false);
        setConnectingChannel(null);
        if (popup && !popup.closed) popup.close();
        return;
      }

      if (Date.now() - startedAt > timeoutMs || (popup && popup.closed)) {
        setIsConnecting(false);
        setConnectingChannel(null);
        await fetchIntegrationStatus(true);
        return;
      }

      setTimeout(poll, intervalMs);
    };

    setTimeout(poll, 1500);
  };

  useEffect(() => {
    // Single check on mount/user change: read DB-backed integration state once.
    const hasCachedConnected = (() => {
      try {
        return localStorage.getItem(integrationCacheKey) === '1';
      } catch (_) {
        return false;
      }
    })();

    fetchIntegrationStatus(hasCachedConnected);
  }, [fetchIntegrationStatus, integrationCacheKey]);

  return (
    <div className={`app ${darkMode ? 'dark' : 'light'}`}>
      <Navbar 
        user={user} 
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        connectionStatus="connected"
        onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      />
      <div className="app-container">
        <Sidebar 
          user={user}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          onUserUpdate={setUser}
        />
        <div className="main-content">
          <div className="admin-container">
            <h1>{tr('Administración')}</h1>
            <div className="admin-language-card" role="group" aria-label={tr('Idioma de la plataforma')}>
              <div className="admin-language-head">
                <h2>{tr('Idioma de la plataforma')}</h2>
                <p>{tr('Selecciona el idioma para todo el CRM.')}</p>
              </div>
              <div className="admin-language-actions">
                <select
                  id="admin-language-select"
                  className="admin-language-select"
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                  aria-label={tr('Idioma de la plataforma')}
                >
                  <option value="es">Español</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>
            {integrationStatus === 'checking' ? (
              <div className="admin-loading-card" role="status" aria-live="polite">
                <div className="admin-loading-spinner" aria-hidden="true" />
                <p>{tr('Verificando estado de integraciones Meta...')}</p>
              </div>
            ) : (
              <div className="admin-connect-card">
                <div className="admin-connect-head">
                                  <div className="admin-connect-icon-stack admin-connect-icon-stack-3" aria-hidden="true">
                  <div className="admin-connect-icon-card admin-connect-icon-card-facebook">
                    <FaFacebookF />
                  </div>
                  <div className="admin-connect-icon-card admin-connect-icon-card-instagram">
                    <FaInstagram />
                  </div>
                  <div className="admin-connect-icon-card admin-connect-icon-card-whatsapp">
                    <FaWhatsapp />
                  </div>
                </div>
                <h2>{tr('Integración Meta - Conecta tus canales')}</h2>
              </div>
              <p className="admin-connect-description">
                {tr('Conecta tu CRM para activar permisos de mensajería por canal.')}
              </p>
              <div className="admin-meta-connect-actions">
                <button
                  type="button"
                  className="admin-meta-connect-btn admin-meta-connect-btn-facebook"
                  onClick={() => handleMetaConnect('facebook')}
                  title={tr('Conectar Facebook')}
                  disabled={isConnecting || integrationStatus === 'checking' || isFacebookConnected}
                >
                  {isConnecting && connectingChannel === 'facebook'
                    ? tr('Conectando...')
                    : (isFacebookConnected ? tr('Conectado') : tr('Conectar Facebook'))}
                </button>
                <button
                  type="button"
                  className="admin-meta-connect-btn admin-meta-connect-btn-instagram"
                  onClick={() => handleMetaConnect('instagram')}
                  title={tr('Conectar Instagram')}
                  disabled={isConnecting || integrationStatus === 'checking' || isInstagramConnected}
                >
                  {isConnecting && connectingChannel === 'instagram'
                    ? tr('Conectando...')
                    : (isInstagramConnected ? tr('Conectado') : tr('Conectar Instagram'))}
                </button>
                <button
                  type="button"
                  className="admin-meta-connect-btn admin-meta-connect-btn-whatsapp"
                  onClick={() => handleMetaConnect('whatsapp')}
                  title={tr('Conectar WhatsApp')}
                  disabled={isConnecting || integrationStatus === 'checking' || isWhatsappConnected}
                >
                  {isConnecting && connectingChannel === 'whatsapp'
                    ? tr('Conectando...')
                    : (isWhatsappConnected ? tr('Conectado') : tr('Conectar WhatsApp'))}
                </button>
              </div>
              </div>
            )}

            <ChannelBotSwitches />
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminModule;
