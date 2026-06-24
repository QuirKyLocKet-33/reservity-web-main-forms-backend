// Componente para manejar error de carga de imagen de avatar
function AvatarImage({ url, size = 40, selected, reloadKey, loadErrorText = 'No se pudo cargar' }) {
  const [error, setError] = React.useState(false);
  React.useEffect(() => { setError(false); }, [reloadKey, url]);
  return error ? (
    <div style={{ width: size, height: size, borderRadius: '50%', background: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.6, color: '#bbb', border: selected ? '2px solid #007bff' : 'none' }} title={loadErrorText}>
      <span role="img" aria-label="error">⚠️</span>
    </div>
  ) : (
    <img
      src={url}
      alt="avatar"
      style={{ width: size, height: size, borderRadius: '50%', border: selected ? '2px solid #007bff' : 'none' }}
      onError={() => setError(true)}
    />
  );
}
import React, { useState } from 'react';
import { 
  FaHome, 
  FaComments, 
  FaCalendar, 
  FaCog,
  FaTimes,
  FaPen,
  FaCheck,
  FaUserAstronaut,
  FaUserNinja,
  FaUserSecret,
  FaUserTie,
  FaUserMd,
  FaUserGraduate,
  FaUserShield,
  FaUser,
  FaUserCog,
  FaUsers,
  FaRobot,
  FaCrown,
  FaGem
} from 'react-icons/fa';
import { Link, useLocation } from 'react-router-dom';
import { authService } from '../services/api';
import { useI18n } from '../../i18n/LanguageContext';
import './Sidebar.css';

const AVATAR_BASE = `${import.meta.env.BASE_URL}avatars`;

function normalizeAvatarUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/avatars/')) {
    return `${import.meta.env.BASE_URL}avatars/${trimmed.replace('/avatars/', '')}`;
  }
  return trimmed;
}


// Galería de avatares visuales (DiceBear Avatars)

// Galería de avatares agrupados por temática
const AVATAR_GROUPS = [
  {
    key: 'robots',
    label: 'Robots',
    avatars: Array.from({ length: 24 }, (_, i) => `${AVATAR_BASE}/robot${i+1}.png`)
  },
  {
    key: 'people',
    label: 'Personas',
    avatars: Array.from({ length: 24 }, (_, i) => `${AVATAR_BASE}/persona${i+1}.png`)
  },
  {
    key: 'pixel',
    label: 'Pixel Art',
    avatars: Array.from({ length: 24 }, (_, i) => `${AVATAR_BASE}/pixel${i+1}.png`)
  },
  {
    key: 'abstract',
    label: 'Abstractos',
    avatars: Array.from({ length: 24 }, (_, i) => `${AVATAR_BASE}/abstract${i+1}.png`)
  },
  {
    key: 'shapes',
    label: 'Formas',
    avatars: Array.from({ length: 24 }, (_, i) => `${AVATAR_BASE}/forma${i+1}.png`)
  },
];

function Sidebar({ user, notificationCount, isMobileOpen, onCloseMobile, onUserUpdate }) {
  const { tr } = useI18n();
  // Estado para paginación de avatares por grupo
  const [avatarPages, setAvatarPages] = React.useState({});
  const location = useLocation();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [avatarReloadKey, setAvatarReloadKey] = useState(0);
  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('');
  const [saving, setSaving] = useState(false);
  
  const menuItems = [
                { id: 'panel', label: tr('Panel'), path: '/panel', icon: FaHome, badge: null },
    { id: 'chats', label: tr('Chats'), path: '/chats', icon: FaComments, badge: notificationCount > 0 ? notificationCount : null },
    { id: 'reservations', label: tr('Reservas'), path: '/reservations', icon: FaCalendar, badge: null },
    { id: 'clientes', label: tr('Clientes'), path: '/clientes', icon: FaUsers, badge: null },
  ];

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const handleLinkClick = () => {
    if (isMobileOpen && onCloseMobile) {
      onCloseMobile();
    }
  };

  const displayName = user?.display_name || user?.username || 'Admin';

  const avatarUrl = normalizeAvatarUrl(user?.avatar_icon) || null;

  const openProfileModal = () => {
    setTempName(displayName);
    setSelectedAvatar(avatarUrl || '');
    setAvatarReloadKey(k => k + 1); // fuerza recarga de imágenes
    setShowProfileModal(true);
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const response = await authService.updateProfile({
        display_name: tempName || null,
        avatar_icon: selectedAvatar || null // ahora es la URL de la imagen
      });
      if (response.user && onUserUpdate) {
        onUserUpdate(response.user);
      }
      setShowProfileModal(false);
      setEditingName(false);
    } catch (err) {
      console.error('Error actualizando perfil:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleStartEditName = () => {
    setTempName(displayName);
    setEditingName(true);
  };

  return (
    <>
      {/* Mobile overlay */}
      {isMobileOpen && (
        <div className="sidebar-overlay" onClick={onCloseMobile} />
      )}
      
      <aside className={`sidebar ${isMobileOpen ? 'mobile-open' : ''}`}>
        {/* Mobile header */}
        <div className="sidebar-mobile-header">
          <span className="sidebar-title">{tr('Menú')}</span>
          <button className="sidebar-close-btn" onClick={onCloseMobile}>
            <FaTimes />
          </button>
        </div>

        {/* User card */}
        {user && (
          <div className="sidebar-user">
            <div className="user-avatar-wrapper" onClick={openProfileModal} title={tr('Cambiar avatar de perfil')}>
              <div className="user-avatar">
                {avatarUrl ? (
                  <AvatarImage url={avatarUrl} size={44} reloadKey={avatarReloadKey} loadErrorText={tr('No se pudo cargar')} />
                ) : (
                  <span>{displayName.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="avatar-edit-badge">
                <FaPen size={8} />
              </div>
            </div>
            <div className="user-info">
              <div className="user-name-row">
                <span className="user-name">{displayName}</span>
                <button className="edit-name-btn" onClick={openProfileModal} title={tr('Editar nombre')}>
                  <FaPen size={10} />
                </button>
              </div>
              <span className="user-role">{tr('Administrador')}</span>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="sidebar-nav">
          <span className="nav-label">{tr('NAVEGACIÓN')}</span>
          <div className="menu">
            {menuItems.map(item => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  className={`menu-item ${active ? 'active' : ''}`}
                  title={item.label}
                  onClick={handleLinkClick}
                >
                  <div className="menu-item-icon">
                    <Icon />
                  </div>
                  <span className="menu-label">{item.label}</span>
                  {item.badge && (
                    <span className="badge">{item.badge > 99 ? '99+' : item.badge}</span>
                  )}
                  {active && <div className="active-indicator" />}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <Link to="/admin" className="settings-link" onClick={handleLinkClick}>
            <FaCog />
            <span>{tr('Configuración')}</span>
          </Link>
        </div>
      </aside>

      {/* Profile Edit Modal */}
      {showProfileModal && (
        <>
          <div className="profile-modal-overlay" onClick={() => setShowProfileModal(false)} />
          <div className="profile-modal">
            <div className="profile-modal-header">
              <h3>{tr('Editar Perfil')}</h3>
              <button className="profile-modal-close" onClick={() => setShowProfileModal(false)}>
                <FaTimes size={14} />
              </button>
            </div>

            <div className="profile-modal-body">
              {/* Name editing */}
              <div className="profile-section">
                <label className="profile-label">{tr('Nombre')}</label>
                <div className="profile-name-edit">
                  <input
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    className="profile-name-input"
                    placeholder={tr('Tu nombre...')}
                    maxLength={30}
                  />
                </div>
              </div>

              {/* Avatar selection visual, agrupado por temática */}
              <div className="profile-section">
                <label className="profile-label">{tr('Avatar visual')}</label>
                {AVATAR_GROUPS.map(group => {
                  const page = avatarPages[group.key] || 1;
                  const showCount = page * 12;
                  const hasMore = group.avatars.length > showCount;
                  return (
                    <div key={group.key} style={{ marginBottom: 12 }}>
                      <div style={{ fontWeight: 600, marginBottom: 4, fontSize: 13 }}>{tr(group.label)}</div>
                      <div className="avatar-grid">
                        {group.avatars.slice(0, showCount).map(url => (
                          <button
                            key={url}
                            className={`avatar-option ${selectedAvatar === url ? 'selected' : ''}`}
                            onClick={() => setSelectedAvatar(url)}
                            title={tr('Seleccionar avatar de {label}', { label: tr(group.label) })}
                          >
                            <AvatarImage url={url} selected={selectedAvatar === url} reloadKey={avatarReloadKey} loadErrorText={tr('No se pudo cargar')} />
                            {selectedAvatar === url && (
                              <span className="avatar-check"><FaCheck size={12} /></span>
                            )}
                          </button>
                        ))}
                      </div>
                      {hasMore && (
                        <div style={{ textAlign: 'center', marginTop: 6 }}>
                          <button
                            className="avatar-see-more-btn"
                            onClick={() => setAvatarPages(p => ({ ...p, [group.key]: (p[group.key] || 1) + 1 }))}
                          >
                            {tr('Ver más')}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="profile-modal-footer">
              <button className="profile-cancel-btn" onClick={() => setShowProfileModal(false)}>
                {tr('Cancelar')}
              </button>
              <button className="profile-save-btn" onClick={handleSaveProfile} disabled={saving}>
                {saving ? tr('Guardando...') : tr('Guardar')}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

export default Sidebar;
