import React, { useState, useRef, useEffect, useMemo } from 'react';
import { FaBell, FaSignOutAlt, FaTimes, FaBars, FaSearch, FaMoon, FaSun } from 'react-icons/fa';
import { authService, crmService } from '../services/api';
import { useNavigate, useLocation } from 'react-router-dom';
import eventEmitter from '../services/eventEmitter';
import ENV_CONFIG from '../../config/env';
import { useI18n } from '../../i18n/LanguageContext';
import './Navbar.css';

function Navbar({ darkMode, toggleDarkMode, notificationCount, connectionStatus, urgentCount = 0, notifications = [], onUrgentClick, onMarkAsRead, onToggleMobileMenu }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { tr, locale } = useI18n();
  const [showNotificationsPanel, setShowNotificationsPanel] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState({ conversations: [], customers: [], reservations: [] });
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchHasSearched, setSearchHasSearched] = useState(false);
  const searchTimer = useRef(null);
  const searchInputRef = useRef(null);
  const appName = useMemo(() => {
    const raw = String(ENV_CONFIG?.APP?.NAME || 'Reservity').trim();
    return raw.replace(/\s+CRM$/i, '').trim() || 'Reservity';
  }, []);

  const handleLogout = () => {
    import('../services/eventEmitter').then(m => m.default.stopPolling());
    authService.logout();
    window.location.assign(`/${window.location.pathname.split("/").filter(Boolean)[0] || ""}/login`);
  };

  useEffect(() => {
    if (showSearch && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [showSearch]);

  const handleBellClick = () => {
    setShowNotificationsPanel(!showNotificationsPanel);
  };

  const handleNotificationClick = (notification) => {
    if (onMarkAsRead) {
      onMarkAsRead(notification.id);
    }
    if (notification?.usuario_id) {
      const params = new URLSearchParams();
      params.set('urgent_user_id', String(notification.usuario_id));
      params.set('urgent_ts', String(notification.timestamp || Date.now()));
      navigate(`/chats?${params.toString()}`);
    } else if (onUrgentClick) {
      onUrgentClick();
    }
    setShowNotificationsPanel(false);
  };

  useEffect(() => {
    const onUrgentSupport = (data) => {
      const urgentUserId = data?.usuario_id;
      if (!urgentUserId) return;

      const alreadyInChats = location.pathname.startsWith('/chats');
      if (alreadyInChats) return;

      const params = new URLSearchParams();
      params.set('urgent_user_id', String(urgentUserId));
      params.set('urgent_ts', String(data?.timestamp || Date.now()));
      navigate(`/chats?${params.toString()}`);
    };

    eventEmitter.on('soporte_urgente', onUrgentSupport);
    return () => {
      eventEmitter.off('soporte_urgente', onUrgentSupport);
    };
  }, [location.pathname, navigate]);

  return (
    <nav className="navbar">
      {/* Mobile menu button */}
      <button className="mobile-menu-btn" onClick={onToggleMobileMenu}>
        <FaBars size={20} />
      </button>

      {/* Logo y título */}
      <div className="navbar-brand">
        <span className="brand-icon"></span>
        <div className="brand-text">
          <h1 className="brand-name">{appName}</h1>
          <span className="page-title">Reservity</span>
        </div>
      </div>

      {/* Barra de búsqueda (desktop) */}
      <div className={`navbar-search ${showSearch ? 'active' : ''}`}>
        <FaSearch className="search-icon" />
        <input 
          ref={searchInputRef}
          type="text" 
          placeholder={tr('Buscar conversaciones, clientes, reservas...')} 
          className="search-input"
          value={searchQuery}
          onChange={(e) => {
            const v = e.target.value;
            setSearchQuery(v);
            if (searchTimer.current) clearTimeout(searchTimer.current);
            if (!v || v.trim().length < 2) {
              setSearchResults({ conversations: [], customers: [], reservations: [] });
              setSearchLoading(false);
              setSearchHasSearched(false);
              return;
            }
            setSearchLoading(true);
            setSearchHasSearched(true);
            searchTimer.current = setTimeout(async () => {
              try {
                const res = await crmService.search(v, 50);
                setSearchResults(res || { conversations: [], customers: [], reservations: [] });
              } catch (err) {
                console.error('Error buscando:', err);
                setSearchResults({ conversations: [], customers: [], reservations: [] });
              } finally {
                setSearchLoading(false);
              }
            }, 250);
          }}
        />
        <button className="search-close" onClick={() => { setShowSearch(false); setSearchQuery(''); setSearchResults({ conversations: [], customers: [], reservations: [] }); setSearchHasSearched(false); }}>
          <FaTimes size={14} />
        </button>

        {/* Search dropdown */}
        {(searchQuery.trim().length >= 2) && (searchLoading || searchHasSearched) && (
          <div className="navbar-search-dropdown">
            {searchLoading && <div className="search-loading">{tr('Buscando...')}</div>}
            {!searchLoading && !searchResults.conversations.length && !searchResults.customers.length && !searchResults.reservations.length && (
              <div className="search-loading">{tr('Sin resultados')}</div>
            )}
            {searchResults.customers.length > 0 && (
              <div className="search-section">
                <div className="search-section-title">{tr('Clientes')}</div>
                {searchResults.customers.slice(0,6).map(c => (
                  <div key={c.id} className="search-item" onClick={() => { setShowSearch(false); navigate(`/clientes?q=${encodeURIComponent(searchQuery)}`); }}>
                    <div className="search-item-title">{c.nombre || c.id}</div>
                    <div className="search-item-sub">{c.telefono}</div>
                  </div>
                ))}
              </div>
            )}
            {searchResults.reservations.length > 0 && (
              <div className="search-section">
                <div className="search-section-title">{tr('Reservas')}</div>
                {searchResults.reservations.slice(0,6).map(r => (
                  <div
                    key={r.id || r.timestamp}
                    className="search-item"
                    onClick={() => {
                      const rawDate = (r?.fecha_hora || '').split(' ')[0] || '';
                      const parts = rawDate.split('/');
                      const isoDate = parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : '';
                      const params = new URLSearchParams();
                      if (searchQuery) params.set('q', searchQuery);
                      if (r?.id) params.set('rid', r.id);
                      if (isoDate) params.set('date', isoDate);
                      setShowSearch(false);
                      navigate(`/reservations?${params.toString()}`);
                    }}
                  >
                    <div className="search-item-title">{r.nombre || r.id}</div>
                    <div className="search-item-sub">{r.fecha_hora || r.telefono}</div>
                  </div>
                ))}
              </div>
            )}
            {searchResults.conversations.length > 0 && (
              <div className="search-section">
                <div className="search-section-title">{tr('Conversaciones')}</div>
                {searchResults.conversations.slice(0,6).map(conv => (
                  <div key={conv.id || conv.user_id} className="search-item" onClick={() => { setShowSearch(false); navigate(`/chats?q=${encodeURIComponent(conv.user_id || '')}`); }}>
                    <div className="search-item-title">{conv.usuario_nombre || conv.user_id}</div>
                    <div className="search-item-sub">{conv.channel || ''}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Acciones */}
      <div className="navbar-actions">
        {/* Búsqueda mobile */}
        <button className="action-btn search-toggle" onClick={() => setShowSearch(!showSearch)}>
          <FaSearch size={18} />
        </button>

        {/* Estado de conexión */}
        <div className="connection-pill">
          <span className={`connection-dot ${connectionStatus}`}></span>
          <span className="connection-label">{connectionStatus === 'connected' ? tr('Agente IA en línea') : tr('Sin conexión')}</span>
        </div>

        {/* Theme toggle */}
        {toggleDarkMode && (
          <button className="theme-toggle" onClick={toggleDarkMode} title={darkMode ? tr('Modo claro') : tr('Modo oscuro')}>
            <span className={`theme-toggle-track ${darkMode ? 'dark' : 'light'}`}>
              <span className="theme-toggle-thumb">
                {darkMode ? <FaMoon className="theme-icon moon" /> : <FaSun className="theme-icon sun" />}
              </span>
              <span className="theme-toggle-stars">
                <span className="star s1"></span>
                <span className="star s2"></span>
                <span className="star s3"></span>
              </span>
            </span>
          </button>
        )}

        {/* Notificaciones */}
        <div className="notifications-wrapper">
          <button className="action-btn notifications-btn" onClick={handleBellClick}>
            <FaBell size={20} />
            {urgentCount > 0 && (
              <span className="notification-count">{urgentCount > 9 ? '9+' : urgentCount}</span>
            )}
          </button>
          
          {showNotificationsPanel && (
            <>
              <div className="notifications-backdrop" onClick={() => setShowNotificationsPanel(false)}></div>
              <div className="notifications-dropdown">
                <div className="dropdown-header">
                  <h4>{tr('Notificaciones')}</h4>
                  <span className="notif-count">{tr('{count} nuevas', { count: notifications.filter(n => !n.leida).length })}</span>
                </div>
                
                <div className="dropdown-body">
                  {notifications.length === 0 ? (
                    <div className="empty-state">
                      <FaBell size={32} />
                      <p>{tr('Sin notificaciones')}</p>
                    </div>
                  ) : (
                    notifications.slice(0, 6).map((notif, idx) => (
                      <div 
                        key={notif.id || idx}
                        className={`notif-item ${notif.leida ? 'read' : 'unread'}`}
                        onClick={() => handleNotificationClick(notif)}
                      >
                        <div className="notif-indicator"></div>
                        <div className="notif-body">
                          <p className="notif-title">{notif.usuario_nombre || tr('Usuario Web')}</p>
                          <p className="notif-text">{notif.motivo}</p>
                          <span className="notif-time">
                            {new Date(notif.timestamp).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {notifications.length > 6 && (
                  <div className="dropdown-footer">
                    <button className="view-all-btn">{tr('Ver todas ({count})', { count: notifications.length })}</button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Separador */}
        <div className="action-divider"></div>

        {/* Perfil / Logout */}
        <button className="action-btn logout-btn" onClick={handleLogout} title={tr('Cerrar sesión')}>
          <FaSignOutAlt size={18} />
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
