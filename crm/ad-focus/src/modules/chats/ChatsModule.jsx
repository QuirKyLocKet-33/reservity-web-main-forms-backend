import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../../shared/components/Navbar';
import Sidebar from '../../shared/components/Sidebar';
import { crmService, chatsService } from '../../shared/services/api';
import { FaRobot, FaUser, FaHandPaper, FaUndo, FaTimes, FaInfoCircle, FaBell, FaArrowLeft, FaArchive, FaTrashAlt } from 'react-icons/fa';
import eventEmitter from '../../shared/services/eventEmitter';
import { useI18n } from '../../i18n/LanguageContext';
import './Chats.css';

function ChatsModule({ user, darkMode, setDarkMode, setUser }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { tr, locale } = useI18n();
  const toggleDarkMode = () => setDarkMode(!darkMode);
  const getDisplayUserName = (chat) => {
    if (!chat) return tr('Usuario');

    if (chat.usuario_nombre && String(chat.usuario_nombre).trim()) {
      return chat.usuario_nombre;
    }

    const channel = String(chat.channel || '').toLowerCase();
    if (channel === 'web' || channel === 'widget') {
      return tr('Usuario Web');
    }

    return chat.usuario_id || tr('Usuario');
  };

  const clearUrgencyForUser = useCallback((userId) => {
    if (!userId) return;

    // Quitar marca urgente de la lista de chats
    setUrgentChats(prev => {
      if (!prev[userId]) return prev;
      const updated = { ...prev };
      delete updated[userId];
      return updated;
    });

    // Marcar como leídas las notificaciones urgentes de ese usuario
    setNotifications(prev => prev.map((notif) => {
      if (String(notif.usuario_id) !== String(userId)) return notif;
      if (notif.leida) return notif;
      return { ...notif, leida: true };
    }));

    // Persistir el clear en backend para que no reaparezca al recargar.
    crmService.clearUrgent(userId).catch((error) => {
      console.warn('No se pudo limpiar estado urgente en backend:', error?.message || error);
    });
  }, []);

  // --- Avatar helpers ---
  const TOTAL_STOCK_AVATARS = 24;
  const AVATAR_BASE = `${import.meta.env.BASE_URL}avatars`;
  const hashString = (str) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  };
  const getStockAvatar = (userId) => {
    const idx = (hashString(userId || 'default') % TOTAL_STOCK_AVATARS) + 1;
    return `${AVATAR_BASE}/persona${idx}.png`;
  };
  const normalizeAvatarUrl = (url) => {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
    if (trimmed.startsWith('/avatars/')) {
      return `${import.meta.env.BASE_URL}avatars/${trimmed.replace('/avatars/', '')}`;
    }
    return trimmed;
  };
  const getChatAvatar = (chat) => {
    if (!chat) return getStockAvatar('default');
    const ch = String(chat.channel || '').toLowerCase();
    if (['instagram', 'messenger', 'whatsapp'].includes(ch) && chat.profile_pic) {
      return normalizeAvatarUrl(chat.profile_pic);
    }
    return getStockAvatar(chat.usuario_id || chat.id || 'default');
  };

  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [loading, setLoading] = useState(true);
  const [messageText, setMessageText] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [handoffState, setHandoffState] = useState(selectedChat?.handoff_state || 'bot_active');
  const [urgentChats, setUrgentChats] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [listEntryAnimationOn, setListEntryAnimationOn] = useState(true);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedChat?.messages?.length]);

  // Context menu state
  const [contextMenu, setContextMenu] = useState(null); // { x, y, chat }

  const handleContextMenu = useCallback((e, chat) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, chat });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  // Close context menu on click anywhere or scroll
  useEffect(() => {
    if (!contextMenu) return;
    const handleClick = () => closeContextMenu();
    const handleScroll = () => closeContextMenu();
    window.addEventListener('click', handleClick);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      window.removeEventListener('click', handleClick);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [contextMenu, closeContextMenu]);

  const handleArchiveChat = async (chat) => {
    closeContextMenu();
    try {
      await crmService.archiveConversation(chat.usuario_id);
      if (selectedChat?.usuario_id === chat.usuario_id) {
        setHandoffState('closed');
      }
      await loadChats();
    } catch (err) {
      console.error('Error archivando conversación:', err);
    }
  };

  const handleDeleteChat = async (chat) => {
    closeContextMenu();
    if (!window.confirm(tr('¿Eliminar la conversación de {name}? Esta acción no se puede deshacer.', { name: getDisplayUserName(chat) }))) return;
    try {
      await crmService.deleteConversation(chat.usuario_id);
      if (selectedChat?.usuario_id === chat.usuario_id) {
        setSelectedChat(null);
      }
      await loadChats();
    } catch (err) {
      console.error('Error eliminando conversación:', err);
    }
  };

  // Animación de entrada de la lista (una sola vez, estable)
  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => setListEntryAnimationOn(false), 900);
    return () => clearTimeout(t);
  }, [loading]);

  // Función para cargar chats
  const loadChats = async () => {
    try {
      const response = await chatsService.getChats();
      console.log('✅ Chats cargados desde /crm/chats:', response);
      
      if (response.chats && response.chats.length > 0) {
        setChats(response.chats);
        const urgentFromBackend = {};
        response.chats.forEach((chat) => {
          if (chat.urgent_support_requested) {
            urgentFromBackend[chat.usuario_id] = true;
          }
        });
        if (Object.keys(urgentFromBackend).length > 0) {
          setUrgentChats(prev => ({ ...prev, ...urgentFromBackend }));
        }
        
        // Actualizar el chat seleccionado usando función de actualización
        // para obtener el valor más reciente de selectedChat
        setSelectedChat(prev =>
          prev ? response.chats.find(c => c.usuario_id === prev.usuario_id) : null
        );
      }
      setLoading(false);
      return response.chats || [];
    } catch (error) {
      console.error('❌ Error cargando chats:', error);
      setLoading(false);
      return [];
    }
  };

  // Cargar chats inicialmente
  useEffect(() => {
    loadChats();
  }, []);

  // Registrar listener para webhooks ANTES de que lleguen eventos
  useEffect(() => {
    const handleNewMessage = (data) => {
      console.log('📨 Webhook recibido en ChatsModule:', data);
      // Recargar chats cuando hay un nuevo mensaje
      loadChats();
    };

    const handleUrgentSupport = async (data) => {
      console.log('🚨 SOPORTE URGENTE RECIBIDO:', data);
      const usuarioId = data.usuario_id;
      setUrgentChats(prev => ({
        ...prev,
        [usuarioId]: true
      }));
      
      // Agregar a la lista de notificaciones
      const notification = {
        id: `urgent_${usuarioId}_${Date.now()}`,
        usuario_id: usuarioId,
        timestamp: new Date(data.timestamp || Date.now()),
        motivo: data.motivo || tr('usuario solicita apoyo'),
        leida: false
      };
      
      setNotifications(prev => [notification, ...prev].slice(0, 50)); // Mantener máximo 50
      
      // Mostrar notificación visual/sonora si es necesario
      if ('Notification' in window && Notification.permission === 'granted') {
        const displayName = getDisplayUserName({
          usuario_nombre: data.usuario_nombre,
          usuario_id: usuarioId,
          channel: data.channel
        });

        new Notification(tr('🚨 Soporte Urgente'), {
          body: tr('{name} solicita apoyo personalizado del restaurante', { name: displayName }),
          icon: '🔴'
        });
      }

      // Llevar automáticamente al admin a la conversación urgente.
      const updatedChats = await loadChats();
      const urgentChat = updatedChats.find((chat) => chat.usuario_id === usuarioId);
      if (urgentChat) {
        handleSelectChat(urgentChat);
      }
    };

    const handleAutoClose = (data) => {
      console.log('⏱️ Conversación auto-cerrada:', data);
      loadChats();
      // Si el chat auto-cerrado es el seleccionado, actualizar estado
      setSelectedChat(prev => {
        if (prev && prev.usuario_id === data.usuario_id) {
          setHandoffState('closed');
        }
        return prev;
      });
    };

    // Registrar listeners
    eventEmitter.on('mensaje_nuevo', handleNewMessage);
    eventEmitter.on('crm_update', (data) => {
      loadChats();
    });
    eventEmitter.on('soporte_urgente', handleUrgentSupport);
    eventEmitter.on('conversation_auto_closed', handleAutoClose);

    // Cleanup
    return () => {
      eventEmitter.off('mensaje_nuevo', handleNewMessage);
      eventEmitter.off('crm_update');
      eventEmitter.off('soporte_urgente', handleUrgentSupport);
      eventEmitter.off('conversation_auto_closed', handleAutoClose);
    };
  }, []); // Sin dependencias para que se registre solo una vez

  // Actualizar handoffState cuando cambia el chat seleccionado o su estado
  useEffect(() => {
    if (selectedChat) {
      setHandoffState(selectedChat.handoff_state || 'bot_active');
    }
  }, [selectedChat?.usuario_id, selectedChat?.handoff_state]);

  // Auto-close en frontend: verificar cada 30s si el chat seleccionado lleva 4+ min inactivo
  useEffect(() => {
    const INACTIVITY_TIMEOUT_MS = 4 * 60 * 1000; // 4 minutos
    const CHECK_INTERVAL_MS = 30 * 1000; // cada 30s

    const checkInactivity = () => {
      if (!selectedChat) return;
      const lastTs = selectedChat.last_timestamp;
      if (!lastTs) return;
      const elapsed = Date.now() - new Date(lastTs).getTime();
      if (elapsed >= INACTIVITY_TIMEOUT_MS && handoffState !== 'closed') {
        console.log('⏱️ [Frontend] Chat inactivo por 4+ min, marcando como cerrado');
        setHandoffState('closed');
        loadChats();
      }
    };

    const timer = setInterval(checkInactivity, CHECK_INTERVAL_MS);
    // Verificar inmediatamente al montar
    checkInactivity();

    return () => clearInterval(timer);
  }, [selectedChat?.usuario_id, selectedChat?.last_timestamp, handoffState]);

  const handleSelectChat = (chat) => {
    setSelectedChat(chat);
    setHandoffState(chat.handoff_state || 'bot_active');
    setMobileView('conversation');
    clearUrgencyForUser(chat?.usuario_id);
  };

  const handleBackToList = () => {
    setMobileView('list');
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedChat) return;

    try {
      console.log('💬 Admin enviando mensaje a:', selectedChat.usuario_id);
      await crmService.sendAdminMessage(selectedChat.usuario_id, messageText);
      setMessageText('');
      
      // Limpiar el estado urgente cuando el admin responde
      setUrgentChats(prev => {
        const updated = { ...prev };
        delete updated[selectedChat.usuario_id];
        return updated;
      });
      
      // Recargar para ver el nuevo mensaje
      await loadChats();
    } catch (error) {
      console.error('Error enviando mensaje:', error);
    }
  };

  const handleTakeover = async () => {
    if (!selectedChat) return;
    setActionLoading(true);
    try {
      await crmService.takeover(selectedChat.usuario_id);
      setHandoffState('human_active');
      await loadChats();
    } catch (err) {
      console.error('Error en takeover:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRelease = async () => {
    if (!selectedChat) return;
    setActionLoading(true);
    try {
      await crmService.release(selectedChat.usuario_id);
      setHandoffState('bot_active');
      await loadChats();
    } catch (err) {
      console.error('Error en release:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleClose = async () => {
    if (!selectedChat) return;
    setActionLoading(true);
    try {
      await crmService.closeConversation(selectedChat.usuario_id);
      setHandoffState('closed');
      await loadChats();
    } catch (err) {
      console.error('Error cerrando conversación:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const isHumanActive = handoffState === 'human_active';
  const isClosed = handoffState === 'closed';
  const isBotActive = handoffState === 'bot_active';
  const urgentCount = Object.keys(urgentChats).length;

  const handleUrgentClick = () => {
    // Filtrar para mostrar solo los chats urgentes
    const urgentUserIds = Object.keys(urgentChats);
    // Scroll al primer chat urgente si existe
    const firstUrgent = chats.find(c => urgentUserIds.includes(c.usuario_id));
    if (firstUrgent) {
      handleSelectChat(firstUrgent);
      // Scroll el elemento urgente a la vista
      setTimeout(() => {
        const urgentElement = document.querySelector('.chat-item.urgent');
        if (urgentElement) {
          urgentElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 100);
    }
  };

  const handleMarkNotificationAsRead = (notificationId) => {
    setNotifications(prev =>
      prev.map(notif =>
        notif.id === notificationId ? { ...notif, leida: true } : notif
      )
    );
  };

  // Mobile menu state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  // Mobile chat navigation: 'list' shows chat list, 'conversation' shows the selected chat
  const [mobileView, setMobileView] = useState('list');

  useEffect(() => {
    const params = new URLSearchParams(location.search || '');
    const urgentUserId = params.get('urgent_user_id');
    if (!urgentUserId || chats.length === 0) return;

    const urgentChat = chats.find((chat) => String(chat.usuario_id) === String(urgentUserId));
    if (!urgentChat) return;

    setUrgentChats(prev => ({
      ...prev,
      [urgentUserId]: true,
    }));
    handleSelectChat(urgentChat);

    // Limpiar query params para evitar re-selecciones en renders posteriores
    params.delete('urgent_user_id');
    params.delete('urgent_ts');
    const nextSearch = params.toString();
    navigate(`/chats${nextSearch ? `?${nextSearch}` : ''}`, { replace: true });
  }, [location.search, chats, navigate]);

  return (
    <div className={`app ${darkMode ? 'dark' : 'light'}`}>
      <Navbar 
        user={user} 
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        urgentCount={Object.values(notifications).filter(n => !n.leida).length}
        notifications={notifications}
        onUrgentClick={handleUrgentClick}
        onMarkAsRead={handleMarkNotificationAsRead}
        onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        connectionStatus="connected"
      />
      <div className="app-container">
        <Sidebar 
          user={user}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          onUserUpdate={setUser}
        />
        <div className="main-content">
          <div className="chats-container">
            <div className="chats-layout">
              {/* Lista de chats */}
              <div className={`chats-list ${mobileView === 'conversation' ? 'mobile-hidden' : 'mobile-visible'}`}>
                <h2>{tr('Conversaciones')}</h2>
                {loading ? (
                  <p className="loading">{tr('Cargando chats...')}</p>
                ) : chats.length === 0 ? (
                  <p className="empty">{tr('No hay conversaciones activas')}</p>
                ) : (
                  <div className="chats-items">
                    {chats.map((chat, idx) => (
                      <div
                        key={chat.usuario_id || chat.id}
                        className={`chat-item ${selectedChat?.usuario_id === chat.usuario_id ? 'active' : ''} ${urgentChats[chat.usuario_id] ? 'urgent' : ''} ${listEntryAnimationOn ? 'chat-item-enter' : ''}`}
                        style={listEntryAnimationOn ? { '--reveal-delay': `${80 + idx * 60}ms` } : undefined}
                        onClick={() => handleSelectChat(chat)}
                        onContextMenu={(e) => handleContextMenu(e, chat)}
                      >
                        <div className="chat-item-row">
                          <img
                            className="chat-avatar"
                            src={getChatAvatar(chat)}
                            alt=""
                            onError={(e) => { e.target.src = getStockAvatar(chat.usuario_id || 'fallback'); }}
                          />
                          <div className="chat-item-body">
                            <div className="chat-header">
                              <h3>
                                {getDisplayUserName(chat)}
                                {urgentChats[chat.usuario_id] && <FaBell className="urgent-icon" title={tr('Soporte urgente solicitado')} />}
                              </h3>
                              {/* Eliminado: estado activo/inactivo */}
                              {chat.handoff_state === 'human_active' && <span className="handoff-badge admin">Admin</span>}
                              {chat.handoff_state === 'closed' && <span className="handoff-badge closed">🔒 {tr('Cerrada')}</span>}
                            </div>
                            <p className="chat-preview">
                              {chat.messages && chat.messages.length > 0
                                ? chat.messages[chat.messages.length - 1].content.substring(0, 50) + '...'
                                : tr('Sin mensajes')}
                            </p>
                            <span className="chat-time">{new Date(chat.last_timestamp).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Detalle del chat */}
              <div className={`chat-detail ${mobileView === 'conversation' ? 'mobile-visible' : 'mobile-hidden'}`}>
                {selectedChat ? (
                  <>
                    <div className="chat-detail-header">
                      <button className="mobile-back-btn" onClick={handleBackToList}>
                        <FaArrowLeft /> {tr('Chats')}
                      </button>
                      <h2>{getDisplayUserName(selectedChat)}</h2>
                      <div className="chat-info">
                        <span>
                          {selectedChat.channel === 'whatsapp'
                            ? 'WhatsApp'
                            : selectedChat.channel === 'instagram'
                              ? 'Instagram'
                              : tr('Widget Web')}
                        </span>
                        <span className={`has-reservation ${selectedChat.has_reservation ? 'yes' : 'no'}`}>
                          {selectedChat.has_reservation ? tr('Con reserva') : tr('Sin reserva')}
                        </span>
                      </div>
                    </div>

                    {/* ---- BARRA DE ESTADO DE HANDOFF ---- */}
                    <div className={`handoff-bar ${handoffState}`}>
                      <div className="handoff-bar-info">
                        {isBotActive && (
                          <>
                            <FaRobot className="handoff-icon" />
                            <span>{tr('Bot activo — responde automáticamente')}</span>
                          </>
                        )}
                        {isHumanActive && (
                          <>
                            <FaUser className="handoff-icon pulse" />
                            <span>{tr('Tú controlas la conversación — el bot está silenciado')}</span>
                          </>
                        )}
                        {isClosed && (
                          <>
                            <FaInfoCircle className="handoff-icon" />
                            <span>{tr('Conversación cerrada')}</span>
                          </>
                        )}
                      </div>
                      <div className="handoff-bar-actions">
                        {isBotActive && (
                          <button className="handoff-btn takeover" onClick={handleTakeover} disabled={actionLoading} title={tr('Tomar control de la conversación')}>
                            <FaHandPaper /> {tr('Tomar control')}
                          </button>
                        )}
                        {isHumanActive && (
                          <>
                            <button className="handoff-btn release" onClick={handleRelease} disabled={actionLoading} title={tr('Devolver al bot')}>
                              <FaUndo /> {tr('Devolver al bot')}
                            </button>
                            <button className="handoff-btn close" onClick={handleClose} disabled={actionLoading} title={tr('Cerrar conversación')}>
                              <FaTimes /> {tr('Cerrar')}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="chat-messages">
                      {selectedChat.messages && selectedChat.messages.length > 0 ? (
                        (() => {
                          // Encontrar el índice del último mensaje de admin
                          const lastAdminIdx = selectedChat.messages.reduce(
                            (last, m, i) => m.role === 'admin' ? i : last, -1
                          );
                          return selectedChat.messages.map((msg, idx) => {
                            const msgType = msg.role;  // El backend envía "role" directamente
                            let tickClass = '';
                            if (msg.role === 'admin') {
                              if (msg.ticksAnimated) {
                                tickClass = 'ticks-seen';
                              } else if (idx === lastAdminIdx) {
                                tickClass = 'ticks-animate';
                              } else {
                                tickClass = 'ticks-seen';
                              }
                            }
                            // Si la animación se dispara, marcamos el mensaje como animado (solo en render del último admin)
                            if (msg.role === 'admin' && idx === lastAdminIdx && !msg.ticksAnimated) {
                              setTimeout(() => {
                                msg.ticksAnimated = true;
                              }, 2500); // duración de la animación aprox
                            }
                            return (
                              <div key={idx} className={`message ${msgType}`}>
                                <div className="message-content">
                                  <p>{msg.content}</p>
                                  <span className="time">
                                    {new Date(msg.timestamp).toLocaleString(locale, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                    {msg.role === 'admin' && (
                                      <span className={`msg-ticks ${tickClass}`}>
                                        <span className="tick t1">✓</span>
                                        <span className="tick t2">✓</span>
                                      </span>
                                    )}
                                  </span>
                                </div>
                              </div>
                            );
                          });
                        })()
                      ) : (
                        <p className="no-messages">{tr('No hay mensajes aún')}</p>
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    <form className="chat-input-form" onSubmit={handleSendMessage}>
                      <input
                        type="text"
                        placeholder={isClosed ? tr('Conversación cerrada') : isBotActive ? tr("Presiona 'Tomar el control' para escribir...") : tr('Escribir respuesta como administrador...')}
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        className="chat-input"
                        disabled={!isHumanActive}
                      />
                      <button type="submit" className="send-btn" disabled={!isHumanActive}>
                        {tr('Enviar')}
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="no-chat-selected">
                    <div className="no-chat-inner">
                      <div className="no-chat-icon">
                        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                        </svg>
                      </div>
                      <p className="no-chat-title">{tr('Selecciona una conversación')}</p>
                      <p className="no-chat-hint">{tr('Elige un chat de la lista para ver los mensajes y detalles del cliente')}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          {/* Context menu */}
          {contextMenu && (
            <div
              className="chat-context-menu"
              style={{ top: contextMenu.y, left: contextMenu.x }}
              onClick={(e) => e.stopPropagation()}
            >
              <button className="context-menu-item archive" onClick={() => handleArchiveChat(contextMenu.chat)}>
                <FaArchive /> {tr('Archivar')}
              </button>
              <button className="context-menu-item delete" onClick={() => handleDeleteChat(contextMenu.chat)}>
                <FaTrashAlt /> {tr('Eliminar')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ChatsModule;
