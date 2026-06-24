import React, { useState, useMemo, useEffect } from 'react';
import { FaComments, FaSearch, FaFilter, FaTimes, FaPhone, FaMapMarkerAlt } from 'react-icons/fa';
import ChatDetail from './ChatDetail';
import eventEmitter from '../../../shared/services/eventEmitter';
import './ChatsPanel.css';

const WEB_AVATAR_COUNT = 24;
const AVATAR_BASE = `${import.meta.env.BASE_URL}avatars`;

function hashString(value = '') {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = ((hash << 5) - hash) + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function getStockAvatar(userId = '') {
  const idx = (hashString(String(userId)) % WEB_AVATAR_COUNT) + 1;
  return `${AVATAR_BASE}/persona${idx}.png`;
}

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

function getConversationAvatar(conv = {}) {
  const channel = String(conv.channel || 'web').toLowerCase();
  const directUrl = [
    conv.profile_pic,
    conv.profile_picture,
    conv.profile_image,
    conv.avatar,
    conv.avatar_url,
    conv.foto_perfil,
    conv.image_url,
  ].find((value) => typeof value === 'string' && value.trim());

  if (directUrl) return normalizeAvatarUrl(directUrl);

  if (channel === 'web' || channel === 'widget') {
    return getStockAvatar(conv.user_id || conv.id || 'web');
  }

  // Si no llegó imagen de canal, fallback visual estable por usuario
  return getStockAvatar(conv.user_id || conv.id || channel);
}

function ChatsPanel({ conversations, selectedConversation, onSelectConversation, setNotificationCount, onConversationsUpdate }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterActive, setFilterActive] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  // Escuchar evento de conversación inactiva
  useEffect(() => {
    const handleConversationInactive = (data) => {
      console.log('🔴 [ChatsPanel] Conversación marcada como inactiva:', data);
      // Recargar conversaciones cuando una se marca como inactiva
      if (onConversationsUpdate) {
        onConversationsUpdate();
      }
    };

    eventEmitter.on('conversacion_inactiva', handleConversationInactive);

    return () => {
      eventEmitter.off('conversacion_inactiva', handleConversationInactive);
    };
  }, [onConversationsUpdate]);

  const allConversations = useMemo(() => {
    let convs = [];
    Object.keys(conversations).forEach(date => {
      conversations[date].forEach(conv => {
        convs.push({ ...conv, date });
      });
    });

    if (filterActive) {
      convs = convs.filter(conv => conv.is_active);
    }

    if (searchTerm) {
      convs = convs.filter(conv =>
        conv.user_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (conv.messages && conv.messages.some(msg => msg.content.toLowerCase().includes(searchTerm.toLowerCase())))
      );
    }

    return convs.sort((a, b) => {
      if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
      return 0;
    });
  }, [conversations, searchTerm, filterActive]);

  const handleSelectConversation = (conv) => {
    onSelectConversation(conv);
    setShowDetail(true);
    if (conv.is_active) {
      setNotificationCount(prev => Math.max(0, prev - 1));
    }
  };

  if (showDetail && selectedConversation) {
    return (
      <div className="chats-panel">
        <div className="chats-header">
          <button className="back-btn" onClick={() => setShowDetail(false)}>
            ← Volver a Conversaciones
          </button>
        </div>
        <ChatDetail conversation={selectedConversation} />
      </div>
    );
  }

  return (
    <div className="chats-panel">
      <div className="chats-header">
        <h2><FaComments style={{ marginRight: '10px' }} />Conversaciones</h2>
      </div>

      <div className="chats-search">
        <div className="search-box">
          <FaSearch />
          <input
            type="text"
            placeholder="Buscar por cliente..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button
          className={`filter-toggle ${filterActive ? 'active' : ''}`}
          onClick={() => setFilterActive(!filterActive)}
          title="Mostrar solo activas"
        >
          <FaFilter /> Solo Activas
        </button>
      </div>

      <div className="conversations-list">
        {allConversations.length === 0 ? (
          <div className="empty-state">
            <FaComments size={48} />
            <p>No hay conversaciones</p>
          </div>
        ) : (
          allConversations.map(conv => (
            <div
              key={conv.id}
              className={`conversation-card ${selectedConversation && selectedConversation.id === conv.id ? 'selected' : ''} ${conv.is_active ? 'active' : ''}`}
              onClick={() => handleSelectConversation(conv)}
            >
              <div className="conv-header">
                <div className="conv-title">
                  <img
                    className="conv-avatar"
                    src={getConversationAvatar(conv)}
                    alt={`Foto de ${conv.usuario_nombre || conv.user_id}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const fallback = getStockAvatar(conv.user_id || conv.id || 'fallback');
                      if (e.currentTarget.src.endsWith(fallback)) return;
                      e.currentTarget.src = fallback;
                    }}
                  />
                  <span className={`status-dot ${conv.is_active ? 'active' : 'inactive'}`}></span>
                  <h3>{conv.usuario_nombre || conv.user_id}</h3>
                  {!conv.is_active && (
                    <span style={{
                      color: '#888',
                      fontSize: '12px',
                      marginLeft: '8px',
                      fontWeight: 400
                    }}>
                      Inactivo
                    </span>
                  )}
                </div>
                <span className="channel-badge">{conv.channel || 'Web'}</span>
                {conv.handoff_state === 'human_active' && (
                  <span style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    background: '#2563eb',
                    color: 'white',
                    borderRadius: '4px',
                    marginLeft: '4px'
                  }}>Admin</span>
                )}
                {conv.handoff_state === 'closed' && (
                  <span style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    background: '#6b7280',
                    color: 'white',
                    borderRadius: '4px',
                    marginLeft: '4px'
                  }}>🔒 Cerrada</span>
                )}
              </div>

              <div className="conv-info">
                <span className="info-item">
                  <FaPhone size={12} /> {conv.phone || 'N/A'}
                </span>
                <span className="info-item">
                  <FaMapMarkerAlt size={12} /> {conv.location || 'N/A'}
                </span>
              </div>

              <div className="conv-preview">
                {conv.messages && conv.messages.length > 0 && (() => {
                  const lastValid = [...conv.messages]
                    .reverse()
                    .find(m => typeof m?.content === 'string' && m.content.trim() !== '');
                  return lastValid ? <p>{lastValid.content.substring(0, 60)}...</p> : null;
                })()}
              </div>

              <div className="conv-footer">
                <span className="timestamp">{conv.date}</span>
                {conv.has_reservation && <span className="reservation-tag">📅 Reserva</span>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ChatsPanel;
