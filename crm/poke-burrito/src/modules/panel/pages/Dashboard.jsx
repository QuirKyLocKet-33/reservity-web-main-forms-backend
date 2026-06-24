import React, { useEffect, useMemo, useRef, useState } from 'react';
import { 
  FaComments, 
  FaCalendarAlt, 
  FaCalendarCheck,
  FaSyncAlt,
  FaPercent,
  FaUsers,
  FaRobot,
  FaClock,
  FaWhatsapp,
  FaGlobe,
  FaArrowUp,
  FaArrowDown,
  FaInstagram,
  FaFacebookMessenger,
  FaUserShield,
  FaCheckCircle
} from 'react-icons/fa';
import { useI18n } from '../../../i18n/LanguageContext';
import ENV_CONFIG from '../../../config/env';
import '../Panel.css';

// Simple animated number hook + component
function useAnimatedNumber(target, { duration = 700, decimals = 0 } = {}) {
  const [display, setDisplay] = useState(target);
  const rafRef = useRef(null);
  const startRef = useRef(null);
  const fromRef = useRef(Number(target) || 0);

  useEffect(() => {
    const to = Number(target) || 0;
    const from = fromRef.current != null ? fromRef.current : 0;
    const start = performance.now();
    startRef.current = start;
    cancelAnimationFrame(rafRef.current);

    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const val = from + (to - from) * (1 - Math.pow(1 - t, 3)); // ease-out cubic
      setDisplay(Number(val.toFixed(decimals)));
      if (t < 1) rafRef.current = requestAnimationFrame(step);
      else fromRef.current = to;
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration, decimals]);

  return display;
}

function AnimatedNumber({ value, decimals = 0, suffix = '' }) {
  const numeric = Number(String(value).replace(/[^0-9.-]+/g, '')) || 0;
  const animated = useAnimatedNumber(numeric, { duration: 700, decimals });
  const formatted = typeof decimals === 'number'
    ? animated.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : String(animated);
  return <>{formatted}{suffix}</>;
}

function useAnimatedGaugeValue(target, { duration = 900 } = {}) {
  const clampedTarget = Math.max(0, Math.min(100, Number(target) || 0));
  const [display, setDisplay] = useState(0);
  const rafRef = useRef(null);
  const fromRef = useRef(0);

  useEffect(() => {
    const from = fromRef.current;
    const to = clampedTarget;
    const start = performance.now();
    cancelAnimationFrame(rafRef.current);

    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = from + (to - from) * eased;
      setDisplay(val);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        fromRef.current = to;
        setDisplay(to);
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [clampedTarget, duration]);

  return display;
}

function AnimatedGauge({ label, value, decimals = 0, color, animatingMetrics }) {
  const clampedValue = Math.max(0, Math.min(100, Number(value) || 0));
  const prevTargetRef = useRef(clampedValue);
  const [direction, setDirection] = useState('cw');

  useEffect(() => {
    setDirection(clampedValue >= prevTargetRef.current ? 'cw' : 'ccw');
    prevTargetRef.current = clampedValue;
  }, [clampedValue]);

  const animatedValue = useAnimatedGaugeValue(clampedValue, { duration: 900 });
  const formattedValue = animatedValue.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <div className="pbi-gauge-card pbi-gauge-large">
      <div
        className={`pbi-gauge-ring pbi-gauge-${direction}`}
        style={{
          ['--gauge-deg']: `${animatedValue * 3.6}deg`,
          ['--gauge-color']: color,
        }}
      >
        <div className="pbi-gauge-inner">
          <span className={`pbi-gauge-value ${animatingMetrics ? 'value-updated' : ''}`}>
            {formattedValue}%
          </span>
        </div>
      </div>
      <span className="pbi-gauge-label">{label}</span>
    </div>
  );
}

/* ── Helpers ── */

function timeAgo(isoString, tr) {
  if (!isoString) return '';
  try {
    const diff = Date.now() - new Date(isoString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return tr('ahora');
    if (mins < 60) return `${mins} min`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  } catch { return ''; }
}

function formatDurationSeconds(sec, tr) {
  if (sec === null || sec === undefined) return tr('N/D');
  const s = Number(sec);
  if (isNaN(s)) return tr('N/D');
  if (s < 60) return `${s.toFixed(1)}s`;
  const mins = Math.floor(s / 60);
  const secs = Math.round(s % 60);
  if (mins < 60) return `${mins}m ${secs}s`;
  const hrs = Math.floor(mins / 60);
  const remM = mins % 60;
  return `${hrs}h ${remM}m`;
}

function formatResponseMs(sec, tr) {
  if (sec === null || sec === undefined) return tr('N/D');
  const s = Number(sec);
  if (isNaN(s)) return tr('N/D');
  const ms = Math.round(s * 1000);
  return `${ms} ms`;
}

function activityIcon(item) {
  const ch = (item.channel || '').toLowerCase();
  const isWhatsapp = ch === 'whatsapp';
  const isInstagram = ch === 'instagram';
  const isMessenger = ch === 'messenger' || ch === 'facebook_messenger' || ch === 'facebook';
  const isBotAutoReply = item.last_message_role === 'bot';

  if (item.event_type === 'reservation' || item.has_reservation) return { icon: FaCalendarAlt, cls: 'success' };
  if (item.event_type === 'admin_takeover' || item.admin_intervened) return { icon: FaUserShield, cls: 'warning' };
  if (isBotAutoReply && isInstagram) return { icon: FaInstagram, cls: 'instagram' };
  if (isBotAutoReply && isWhatsapp) return { icon: FaWhatsapp, cls: 'whatsapp' };
  if (isBotAutoReply && isMessenger) return { icon: FaFacebookMessenger, cls: 'messenger' };
  if (isWhatsapp) return { icon: FaWhatsapp, cls: 'whatsapp' };
  if (isInstagram) return { icon: FaInstagram, cls: 'instagram' };
  if (isMessenger) return { icon: FaFacebookMessenger, cls: 'messenger' };
  if (item.last_message_role === 'bot') return { icon: FaRobot, cls: 'info' };
  return { icon: FaComments, cls: 'primary' };
}

function activityTitle(item, tr) {
  if (item.event_type === 'reservation') return tr('Nueva reserva confirmada');
  if (item.event_type === 'admin_takeover') return tr('Admin intervino');
  if (item.last_message_role === 'admin') return tr('Mensaje de admin');
  return tr('Nuevo mensaje recibido');
}

function activityMeta(item, tr) {
  const ch = (item.channel || '').toLowerCase();
  const hasUserName = typeof item.usuario_nombre === 'string' && item.usuario_nombre.trim();
  const isWebChannel = ch === 'web' || ch === 'widget';
  const name = hasUserName
    ? item.usuario_nombre.trim()
    : (isWebChannel ? tr('Usuario Web') : (item.user_id || ''));
  const channel = ch === 'whatsapp' ? 'WhatsApp'
    : ch === 'instagram' ? 'Instagram'
    : (ch === 'messenger' || ch === 'facebook_messenger' || ch === 'facebook') ? 'Messenger'
    : 'Web';
  if (item.last_message_preview) {
    const preview = item.last_message_preview.length > 50
      ? item.last_message_preview.slice(0, 50) + '…'
      : item.last_message_preview;
    return `${name} · ${channel} · ${preview}`;
  }
  return `${name} · ${channel}`;
}

function activityDisplayName(item, tr) {
  const ch = String(item.channel || '').toLowerCase();
  const hasUserName = typeof item.usuario_nombre === 'string' && item.usuario_nombre.trim();
  if (hasUserName) return item.usuario_nombre.trim();
  if (ch === 'web' || ch === 'widget') return tr('Usuario Web');
  return item.user_id || tr('usuario');
}

function formatRangeLabel(range, tr) {
  if (!range?.from_date || !range?.to_date) return tr('Rango personalizado');
  return `${range.from_date} → ${range.to_date}`;
}

function formatDateDisplay(isoDate, emptyLabel) {
  if (!isoDate) return emptyLabel;
  const [year, month, day] = isoDate.split('-');
  if (!year || !month || !day) return emptyLabel;
  return `${day}/${month}/${year}`;
}

function toISODate(date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
}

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

function getActivityAvatar(item = {}) {
  const channel = String(item.channel || 'web').toLowerCase();
  const directUrl = [
    item.profile_pic,
    item.profile_picture,
    item.profile_image,
    item.avatar,
    item.avatar_url,
    item.foto_perfil,
    item.image_url,
  ].find((value) => typeof value === 'string' && value.trim());

  if (directUrl) return normalizeAvatarUrl(directUrl);
  if (channel === 'web' || channel === 'widget') return getStockAvatar(item.user_id || 'web');
  return getStockAvatar(item.user_id || channel);
}

function parseISODate(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function buildMonthGrid(viewDate) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startWeekday = first.getDay();
  const daysInMonth = last.getDate();

  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function MiniCalendarPopover({
  label,
  fromDate,
  toDate,
  onSelect,
  onClose,
  locale,
  tr,
  weekdayShort,
}) {
  const selectedStart = parseISODate(fromDate);
  const initialDate = selectedStart || new Date();
  const [viewDate, setViewDate] = useState(new Date(initialDate.getFullYear(), initialDate.getMonth(), 1));

  useEffect(() => {
    if (selectedStart) {
      setViewDate(new Date(selectedStart.getFullYear(), selectedStart.getMonth(), 1));
    }
  }, [fromDate]);

  const monthLabel = viewDate.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const cells = buildMonthGrid(viewDate);
  const todayIso = toISODate(new Date());

  const startIso = fromDate || '';
  const endIso = toDate || '';
  const selectingEnd = !!startIso && !endIso;

  return (
    <div className="crm-calendar-popover" role="dialog" aria-label={`${tr('Calendario')} ${label}`}>
      <div className="crm-calendar-head">
        <div className="crm-calendar-head-copy">
          <strong>{label}</strong>
          <small>{selectingEnd ? tr('Selecciona la fecha final') : tr('Selecciona la fecha inicial')}</small>
        </div>
        <button type="button" className="crm-calendar-close" onClick={onClose}>×</button>
      </div>
      <div className="crm-calendar-nav">
        <button
          type="button"
          onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}
        >
          ‹
        </button>
        <span>{monthLabel}</span>
        <button
          type="button"
          onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}
        >
          ›
        </button>
      </div>
      <div className="crm-calendar-weekdays">
        {weekdayShort.map((day, idx) => <span key={`${day}-${idx}`}>{day}</span>)}
      </div>
      <div className="crm-calendar-grid">
        {cells.map((dateObj, idx) => {
          if (!dateObj) return <span key={`empty-${idx}`} className="crm-calendar-empty"></span>;
          const iso = toISODate(dateObj);
          const isStart = !!startIso && iso === startIso;
          const isEnd = !!endIso && iso === endIso;
          const isInRange = !!startIso && !!endIso && iso > startIso && iso < endIso;
          const today = iso === todayIso;
          const isActive = isStart || isEnd;
          return (
            <button
              key={iso}
              type="button"
              className={`crm-calendar-day ${isActive ? 'active' : ''} ${isStart ? 'range-start' : ''} ${isEnd ? 'range-end' : ''} ${isInRange ? 'in-range' : ''} ${today ? 'today' : ''}`}
              onClick={() => onSelect(iso)}
            >
              {dateObj.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── Component ── */

function Dashboard({
  user,
  metrics,
  conversations,
  metricsPeriod = 'month',
  customRange,
  onCustomRangeChange,
  onApplyCustomRange,
  onClearCustomRange,
  onMetricsPeriodChange,
}) {
  const { tr, locale, weekdayShort } = useI18n();
  const [openCalendar, setOpenCalendar] = useState(false);
  const [pendingRange, setPendingRange] = useState({ from_date: '', to_date: '' });
  const [animatingMetrics, setAnimatingMetrics] = useState(false);
  const [metaChannelStatus, setMetaChannelStatus] = useState({
    instagramConnected: false,
    messengerConnected: false,
  });
  const dateControlsRef = useRef(null);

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
  const tenantId = String(ENV_CONFIG?.TENANT_ID || '').trim();

  useEffect(() => {
    setPendingRange({
      from_date: customRange?.from_date || '',
      to_date: customRange?.to_date || '',
    });
  }, [customRange?.from_date, customRange?.to_date]);

  // Trigger a short animation when metrics or period/range change
  useEffect(() => {
    let t;
    setAnimatingMetrics(true);
    t = setTimeout(() => setAnimatingMetrics(false), 900);
    return () => clearTimeout(t);
  }, [metrics, metricsPeriod, customRange?.from_date, customRange?.to_date]);

  // Entrance reveal animation: add `is-visible` with small stagger
  useEffect(() => {
    const selectors = [
      '.stats-grid .stat-card',
      '.dashboard-grid .dashboard-card',
      '.pbi-gauges-grid .pbi-gauge-card'
    ].join(', ');
    const els = Array.from(document.querySelectorAll(selectors));
    els.forEach((el, idx) => {
      el.classList.remove('is-visible');
      setTimeout(() => {
        el.classList.add('is-visible');
      }, 80 + idx * 60);
    });
    // no cleanup required for one-time reveal
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!dateControlsRef.current) return;
      if (!dateControlsRef.current.contains(event.target)) {
        setOpenCalendar(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadMetaStatus = async () => {
      const tenantQuery = tenantId ? `&tenant=${encodeURIComponent(tenantId)}` : '';
      const endpoint = `/api/auth/meta/integrations?user_id=${encodeURIComponent(crmUserId)}&ngrok-skip-browser-warning=true${tenantQuery}`;
      try {
        const response = await fetch(endpoint, {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'ngrok-skip-browser-warning': 'true',
            ...(tenantId ? { 'X-CRM-Tenant': tenantId } : {}),
          },
        });

        if (!response.ok) {
          if (!cancelled) {
            setMetaChannelStatus({ instagramConnected: false, messengerConnected: false });
          }
          return;
        }

        const payload = await response.json();
        const integrations = Array.isArray(payload?.integrations) ? payload.integrations : [];
        const instagramConnected = integrations.some((integration) => {
          const channels = integration?.channels || {};
          return Boolean(channels.instagram_connected || integration?.instagram_business_id);
        });
        const messengerConnected = integrations.some((integration) => {
          const channels = integration?.channels || {};
          return Boolean(channels.messenger_connected || integration?.messenger_page_id || integration?.facebook_page_id);
        });

        if (!cancelled) {
          setMetaChannelStatus({ instagramConnected, messengerConnected });
        }
      } catch (_) {
        if (!cancelled) {
          setMetaChannelStatus({ instagramConnected: false, messengerConnected: false });
        }
      }
    };

    loadMetaStatus();
    return () => {
      cancelled = true;
    };
  }, [crmUserId, tenantId]);

  const stats = useMemo(() => {
    // Conteos extra en memoria (para chats activos en vivo si no llegaron por métricas)
    let memActiveConversations = 0;
    let memReservations = 0;

    if (conversations && typeof conversations === 'object') {
      Object.keys(conversations).forEach(date => {
        if (Array.isArray(conversations[date])) {
          conversations[date].forEach(conv => {
            if (conv.is_active) memActiveConversations++;
            if (conv.has_reservation) memReservations++;
          });
        }
      });
    }

    const activeChats = metrics?.active_conversations_today ?? memActiveConversations;
    const totalReservations = metrics?.total_reservations ?? memReservations;
    const conversionRate = metrics?.conversion_rate ?? 0;

    // Canales
    const chTotal = metrics?.channels_total || {};
    const chToday = metrics?.channels_today || {};

    // Bot performance
    const satisfactionPct = metrics?.satisfaction_pct ?? 0;
    const resolutionNoHuman = metrics?.resolution_without_human ?? 0;
    const avgRating = metrics?.avg_satisfaction_rating ?? 0;
    const totalRatings = metrics?.total_satisfaction_ratings ?? 0;

    // Activity
    const recentActivity = metrics?.recent_activity || [];

    return {
      activeChats,
      totalReservations,
      todayReservations: metrics?.today_reservations ?? 0,
      conversionRate,
      totalConversations: metrics?.total_conversations ?? 0,
      totalMessages: metrics?.total_messages ?? 0,
      todayMessages: metrics?.today_messages ?? 0,

      webTotal: chTotal.web ?? 0,
      whatsappTotal: chTotal.whatsapp ?? 0,
      instagramTotal: chTotal.instagram ?? 0,
      messengerTotal: chTotal.messenger ?? 0,

      webToday: chToday.web ?? 0,
      whatsappToday: chToday.whatsapp ?? 0,
      instagramToday: chToday.instagram ?? 0,
      messengerToday: chToday.messenger ?? 0,

      satisfactionPct,
      resolutionNoHuman,
      avgRating,
      totalRatings,
      satisfactionDist: metrics?.satisfaction_distribution || {},

      msgByRole: metrics?.messages_by_role || {},
      avgBotResponseSeconds: metrics?.avg_bot_response_seconds ?? null,

      recentActivity,
      totalCustomers: metrics?.total_customers ?? 0,
      status: metrics?.status || 'offline',
    };
  }, [metrics, conversations]);


  if (!stats) {
    return (
      <div className="dashboard">
        <div className="loading">
          <p>{tr('Inicializando panel...')}</p>
        </div>
      </div>
    );
  }

  const visibleRecentActivity = (stats.recentActivity || []).filter(
    (item) => item?.last_message_role !== 'bot'
  );

  const statCards = [
    {
      id: 1,
      title: tr('Chats Activos'),
      value: stats.activeChats,
      icon: FaComments,
      color: 'var(--primary)',
      bgColor: 'var(--primary-light)',
      subtitle: tr('{count} mensajes totales', { count: stats.totalMessages }),
    },
    {
      id: 2,
      title: tr('Reservas'),
      value: stats.totalReservations,
      icon: FaCalendarAlt,
      color: '#ec4899',
      bgColor: 'rgba(236, 72, 153, 0.1)',
      subtitle: tr('{count} hoy', { count: stats.todayReservations }),
    },
    {
      id: 3,
      title: tr('Clientes'),
      value: stats.totalCustomers,
      icon: FaUsers,
      color: '#10b981',
      bgColor: 'rgba(16, 185, 129, 0.1)',
      subtitle: tr('clientes registrados'),
    },
    {
      id: 4,
      title: tr('Conversión'),
      value: stats.conversionRate || 0,
      decimals: 2,
      suffix: '%',
      icon: FaPercent,
      color: '#f59e0b',
      bgColor: 'rgba(245, 158, 11, 0.1)',
      subtitle: tr('reservas / conversaciones'),
    }
  ];

  const botMessages = stats.msgByRole.bot ?? 0;
  const adminMessages = stats.msgByRole.admin ?? 0;
  const totalBotAdmin = botMessages + adminMessages;
  const botShare = totalBotAdmin > 0 ? (botMessages / totalBotAdmin) * 100 : 0;
  const adminShare = totalBotAdmin > 0 ? (adminMessages / totalBotAdmin) * 100 : 0;
  const hasResolutionBaseData =
    (stats.totalConversations ?? 0) > 0 ||
    (stats.totalMessages ?? 0) > 0 ||
    totalBotAdmin > 0;

  const performanceGauges = [
    {
      label: tr('Satisfacción'),
      value: Math.max(0, Math.min(100, stats.satisfactionPct || 0)),
      decimals: 2,
      color: '#818cf8',
    },
    {
      label: tr('Resuelto por bot'),
      // Sin conversaciones/mensajes no existe base estadistica para este porcentaje.
      value: hasResolutionBaseData ? Math.max(0, Math.min(100, stats.resolutionNoHuman || 0)) : 0,
      decimals: 2,
      color: '#34d399',
    },
    {
      label: tr('Conversión'),
      value: Math.max(0, Math.min(100, stats.conversionRate || 0)),
      decimals: 2,
      color: '#f59e0b',
    },
  ];

  return (
    <div className="dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-content">
          <h1>{tr('Panel de Control')}</h1>
          <p className="header-subtitle">{tr('Resumen de actividad en tiempo real')}</p>
        </div>
        <div className="header-actions">
          <select
            id="metrics-period-select"
            className="metrics-period-select"
            value={metricsPeriod}
            onChange={(e) => onMetricsPeriodChange && onMetricsPeriodChange(e.target.value)}
          >
            <option value="today">{tr('Hoy')}</option>
            <option value="week">{tr('Semana')}</option>
            <option value="month">{tr('Mes')}</option>
            <option value="year">{tr('Año')}</option>
          </select>
          <div className="metrics-date-controls" ref={dateControlsRef}>
            <div className="metrics-date-picker">
              <button
                type="button"
                className="metrics-calendar-btn"
                onClick={() => {
                  setPendingRange({
                    from_date: customRange?.from_date || '',
                    to_date: customRange?.to_date || '',
                  });
                  setOpenCalendar((prev) => !prev);
                }}
                title={tr('Calendario')}
              >
                <FaCalendarCheck className="metrics-date-icon metrics-calendar-main-icon" />
              </button>
              {openCalendar && (
                <MiniCalendarPopover
                  label={tr('Rango de fechas')}
                  fromDate={pendingRange?.from_date || ''}
                  toDate={pendingRange?.to_date || ''}
                  locale={locale}
                  tr={tr}
                  weekdayShort={weekdayShort}
                  onSelect={(iso) => {
                    const hasStart = !!pendingRange?.from_date;
                    const hasEnd = !!pendingRange?.to_date;

                    if (!hasStart || hasEnd) {
                      setPendingRange({ from_date: iso, to_date: '' });
                      return;
                    }

                    const start = pendingRange.from_date;
                    const nextRange = iso < start
                      ? { from_date: iso, to_date: start }
                      : { from_date: start, to_date: iso };

                    setPendingRange(nextRange);
                    onCustomRangeChange && onCustomRangeChange(nextRange);
                    onApplyCustomRange && onApplyCustomRange();
                    setOpenCalendar(false);
                  }}
                  onClose={() => setOpenCalendar(false)}
                />
              )}
            </div>

            <button
              type="button"
              className="metrics-range-clear-btn"
              title={tr('Recargar')}
              aria-label={tr('Recargar rango')}
              onClick={() => {
                setPendingRange({ from_date: '', to_date: '' });
                setOpenCalendar(false);
                onClearCustomRange && onClearCustomRange();
              }}
            >
              <FaSyncAlt className="metrics-clear-icon" />
            </button>
          </div>
        </div>
      </div>

      {metricsPeriod === 'custom' && (
        <div className="custom-range-active">
          {tr('Periodo activo: {range}', { range: formatRangeLabel(customRange, tr) })}
        </div>
      )}

      {/* Stats Grid */}
      <div className="stats-grid">
        {statCards.map(card => {
          const Icon = card.icon;
          return (
            <div key={card.id} className="stat-card">
              <div className="stat-header">
                <div className="stat-icon" style={{ background: card.bgColor }}>
                  <Icon style={{ color: card.color }} />
                </div>
              </div>
                  <div className="stat-body">
                <h3 className={`stat-value ${animatingMetrics ? 'value-updated' : ''}`}>
                  <AnimatedNumber value={card.value} decimals={card.decimals || 0} suffix={card.suffix || ''} />
                </h3>
                <p className="stat-label">{card.title}</p>
                {card.subtitle && <span className="stat-subtitle">{card.subtitle}</span>}
              </div>
              <div className="stat-glow" style={{ background: card.color }}></div>
            </div>
          );
        })}
      </div>

      {/* Main Sections */}
      <div className="dashboard-grid">
        {/* Activity Section — REAL DATA */}
        <div className="dashboard-card activity-card">
          <div className="card-header">
            <h3>{tr('Actividad Reciente')}</h3>
            <span className="card-badge-count">{tr('{count} msg hoy', { count: stats.todayMessages })}</span>
          </div>
          <div className="activity-list">
            {visibleRecentActivity.length === 0 && (
              <div className="activity-empty">
                <FaCheckCircle />
                <span>{tr('Sin actividad reciente')}</span>
              </div>
            )}
            {visibleRecentActivity.map((item, idx) => {
              const { icon: AIcon, cls } = activityIcon(item);
              return (
                <div key={idx} className="activity-item">
                  <div className={`activity-icon ${cls}`}>
                    <AIcon />
                  </div>
                  <img
                    className="activity-avatar"
                    src={getActivityAvatar(item)}
                    alt={`Avatar de ${activityDisplayName(item, tr)}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const fallback = getStockAvatar(item.user_id || 'fallback');
                      if (e.currentTarget.src.endsWith(fallback)) return;
                      e.currentTarget.src = fallback;
                    }}
                  />
                  <div className="activity-content">
                    <p className="activity-title">{activityTitle(item, tr)}</p>
                    <span className="activity-meta">{activityMeta(item, tr)}</span>
                  </div>
                  <span className="activity-time">{timeAgo(item.timestamp, tr)}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bot Performance — REAL DATA */}
        <div className="dashboard-card performance-card">
          <div className="card-header">
            <h3>{tr('Rendimiento del Bot')}</h3>
            <span className={`card-badge ${stats.status === 'online' ? 'online' : ''}`}>
              {stats.status === 'online' ? tr('Operativo') : tr('Sin datos')}
            </span>
          </div>
          <div className="powerbi-visuals">
            <div className="pbi-gauges-grid">
              {performanceGauges.map((g) => (
                <AnimatedGauge
                  key={g.label}
                  label={g.label}
                  value={g.value}
                  decimals={g.decimals || 0}
                  color={g.color}
                  animatingMetrics={animatingMetrics}
                />
              ))}
            </div>

            <div className="pbi-compare-card">
              <div className="pbi-compare-header">
                <span>{tr('Distribución Bot vs Admin')}</span>
                <strong>{botMessages} / {adminMessages}</strong>
              </div>
              <div className="pbi-compare-bar">
                <div className="pbi-compare-bot" style={{ width: `${botShare}%` }}></div>
                <div className="pbi-compare-admin" style={{ width: `${adminShare}%` }}></div>
              </div>
              <div className="pbi-compare-legend">
                <span><i className="dot bot"></i>{tr('Bot')} {botShare.toFixed(1)}%</span>
                <span><i className="dot admin"></i>{tr('Admin')} {adminShare.toFixed(1)}%</span>
              </div>
            </div>
          </div>
          <div className="performance-footer">
            <div className="perf-stat">
              <FaClock />
              <span>{tr('Tiempo de respuesta:')} <strong>{formatResponseMs(stats.avgBotResponseSeconds ?? null, tr)}</strong></span>
            </div>
          </div>
        </div>

        {/* Channels — REAL DATA */}
        <div className="dashboard-card channels-card">
          <div className="card-header">
            <h3>{tr('Canales')}</h3>
            <span className="card-badge-count">{tr('Hoy')}</span>
          </div>
          <div className="channels-list">
            <div className="channel-item">
              <div className="channel-icon whatsapp">
                <FaWhatsapp />
              </div>
              <div className="channel-info">
                <span className="channel-name">WhatsApp</span>
                <span className="channel-status connected">{tr('Conectado')}</span>
              </div>
              <div className="channel-counts">
                <span className="channel-count">{stats.whatsappTotal}</span>
                <span className="channel-today">{stats.whatsappToday > 0 ? tr('{count} hoy', { count: `+${stats.whatsappToday}` }) : '—'}</span>
              </div>
            </div>
            <div className="channel-item">
              <div className="channel-icon web">
                <FaGlobe />
              </div>
              <div className="channel-info">
                <span className="channel-name">{tr('Widget Web')}</span>
                <span className="channel-status connected">{tr('Conectado')}</span>
              </div>
              <div className="channel-counts">
                <span className="channel-count">{stats.webTotal}</span>
                <span className="channel-today">{stats.webToday > 0 ? tr('{count} hoy', { count: `+${stats.webToday}` }) : '—'}</span>
              </div>
            </div>
            <div className="channel-item">
              <div className="channel-icon instagram">
                <FaInstagram />
              </div>
              <div className="channel-info">
                <span className="channel-name">Instagram</span>
                <span className={`channel-status ${metaChannelStatus.instagramConnected ? 'connected' : 'disconnected'}`}>
                  {metaChannelStatus.instagramConnected ? tr('Conectado') : tr('Inactivo')}
                </span>
              </div>
              <div className="channel-counts">
                <span className="channel-count">{stats.instagramTotal}</span>
                <span className="channel-today">{stats.instagramToday > 0 ? tr('{count} hoy', { count: `+${stats.instagramToday}` }) : '—'}</span>
              </div>
            </div>
            <div className="channel-item">
              <div className="channel-icon messenger">
                <FaFacebookMessenger />
              </div>
              <div className="channel-info">
                <span className="channel-name">Messenger</span>
                <span className={`channel-status ${metaChannelStatus.messengerConnected ? 'connected' : 'disconnected'}`}>
                  {metaChannelStatus.messengerConnected ? tr('Conectado') : tr('Inactivo')}
                </span>
              </div>
              <div className="channel-counts">
                <span className="channel-count">{stats.messengerTotal ?? 0}</span>
                <span className="channel-today">{stats.messengerToday > 0 ? tr('{count} hoy', { count: `+${stats.messengerToday}` }) : '—'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
