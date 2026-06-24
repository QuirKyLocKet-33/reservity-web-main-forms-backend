import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from '../../shared/components/Navbar';
import Sidebar from '../../shared/components/Sidebar';
import { reservationsService } from '../../shared/services/api';
import { FaCalendarAlt, FaUsers, FaPhone, FaSearch, FaFilter, FaCheck, FaTimes, FaClock, FaUser, FaSyncAlt } from 'react-icons/fa';
import { useI18n } from '../../i18n/LanguageContext';
import './Reservations.css';

const STATUS_MAP = {
  confirmada: { label: 'Confirmada', className: 'status-confirmed', icon: <FaCheck /> },
  cancelada:  { label: 'Cancelada',  className: 'status-cancelled', icon: <FaTimes /> },
  completada: { label: 'Completada', className: 'status-completed', icon: <FaCheck /> },
  pendiente:  { label: 'Pendiente',  className: 'status-pending',   icon: <FaClock /> },
};

function toISODate(date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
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
  for (let i = 0; i < startWeekday; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function formatDateDisplay(isoDate, emptyLabel) {
  if (!isoDate) return emptyLabel;
  const [year, month, day] = isoDate.split('-');
  if (!year || !month || !day) return emptyLabel;
  return `${day}/${month}/${year}`;
}

function formatRangeLabel(range, tr) {
  if (!range?.from_date && !range?.to_date) return tr('Elegir rango');
  if (range?.from_date && range?.to_date) {
    return `${formatDateDisplay(range.from_date, tr('Elegir fecha'))} - ${formatDateDisplay(range.to_date, tr('Elegir fecha'))}`;
  }
  return tr('Desde {date}', { date: formatDateDisplay(range.from_date || range.to_date, tr('Elegir fecha')) });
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

function ReservationsModule({ user, darkMode, setDarkMode, setUser }) {
  const { tr, locale, weekdayShort } = useI18n();
  const location = useLocation();
  const toggleDarkMode = () => setDarkMode(!darkMode);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [expandedReservationId, setExpandedReservationId] = useState(null);
  const [pendingReservationId, setPendingReservationId] = useState(null);
  const [openCalendar, setOpenCalendar] = useState(false);
  const [dateRange, setDateRange] = useState(() => {
    const todayIso = toISODate(new Date());
    return { from_date: todayIso, to_date: todayIso };
  });
  const uiKeySeedRef = useRef(0);
  const dateControlsRef = useRef(null);
  const reservationsRevealRef = useRef(null);

  const loadReservations = async (range = dateRange) => {
    try {
      setLoading(true);
      const hasFrom = !!range?.from_date;
      const hasTo = !!range?.to_date;
      const filters = (hasFrom || hasTo) ? {
        from_date: range?.from_date || undefined,
        to_date: range?.to_date || undefined,
      } : null;
      const data = await reservationsService.getReservations(filters);
      const withUiKeys = (data.reservations || []).map((res, idx) => {
        const base = `${res.id || 'noid'}-${res.telefono || 'nophone'}-${res.fecha_hora || 'nodate'}-${idx}`;
        const uiKey = `${base}-${uiKeySeedRef.current++}`;
        return { ...res, _uiKey: uiKey };
      });
      setReservations(withUiKeys);
    } catch (error) {
      console.error('Error cargando reservas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClearDate = () => {
    setDateRange({ from_date: '', to_date: '' });
    setOpenCalendar(false);
  };

  useEffect(() => {
    loadReservations();
  }, []);

  // Deep-link desde buscador global: /reservations?rid=...&date=YYYY-MM-DD&q=...
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const rid = (params.get('rid') || '').trim();
    const date = (params.get('date') || '').trim();
    const q = (params.get('q') || '').trim();

    if (q) {
      setSearchTerm(q);
    }

    if (rid) {
      setPendingReservationId(rid);
    }

    if (date) {
      setDateRange({ from_date: date, to_date: date });
    }
  }, [location.search]);

  useEffect(() => {
    // Evita recargas mientras el usuario solo ha marcado la fecha inicial.
    if (dateRange?.from_date && !dateRange?.to_date) {
      return;
    }
    loadReservations();
  }, [dateRange.from_date, dateRange.to_date]);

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

  // Auto-seleccionar reserva objetivo cuando ya cargó el listado filtrado por fecha
  useEffect(() => {
    if (!pendingReservationId || !Array.isArray(reservations) || reservations.length === 0) return;
    const match = reservations.find(r => String(r.id || '').toLowerCase() === String(pendingReservationId).toLowerCase());
    if (match) {
      setSelectedReservation(match);
      setPendingReservationId(null);
    }
  }, [pendingReservationId, reservations]);

  // Reveal animation (match con Panel): tarjetas, filtros, tabla y filas
  useEffect(() => {
    const container = reservationsRevealRef.current;
    if (!container || loading) return;

    container.classList.add('animate-reserve');
    const selectors = [
      '.res-stats-row .res-stat-card',
      '.res-filters',
      '.res-layout .res-table-wrap',
      '.res-layout .res-detail-panel',
       
    ].join(', ');

    const els = Array.from(container.querySelectorAll(selectors));
    els.forEach((el, idx) => {
      el.classList.remove('is-visible');
      setTimeout(() => {
        el.classList.add('is-visible');
      }, 80 + idx * 60);
    });
  }, [loading, reservations.length, statusFilter, searchTerm, selectedReservation?.id]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      await reservationsService.updateReservationStatus(id, newStatus);
      setReservations(prev =>
        prev.map(r => r.id === id ? { ...r, status: newStatus } : r)
      );
      if (selectedReservation?.id === id) {
        setSelectedReservation(prev => ({ ...prev, status: newStatus }));
      }
    } catch (error) {
      console.error('Error actualizando estado:', error);
    }
  };

  const filtered = useMemo(() => {
    return reservations.filter(r => {
      const matchSearch =
        !searchTerm ||
        r.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.telefono?.includes(searchTerm) ||
        r.id?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = statusFilter === 'all' || r.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [reservations, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const total = reservations.length;
    const confirmadas = reservations.filter(r => r.status === 'confirmada').length;
    const canceladas = reservations.filter(r => r.status === 'cancelada').length;
    const completadas = reservations.filter(r => r.status === 'completada').length;
    return { total, confirmadas, canceladas, completadas };
  }, [reservations]);

  const formatDate = (fechaHora) => {
    if (!fechaHora) return '—';
    const parts = fechaHora.split(' ');
    return parts[0] || fechaHora;
  };

  const formatTime = (fechaHora) => {
    if (!fechaHora) return '—';
    const parts = fechaHora.split(' ');
    return parts[1] || '';
  };

  return (
    <div className={`app ${darkMode ? 'dark' : 'light'}`}>
      <Navbar
        user={user}
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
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
          <div className="reservations-container" ref={reservationsRevealRef}>

            {/* Header */}
            <div className="res-header">
              <div className="res-header-left">
                <h1>{tr('Reservas')}</h1>
                <span className="res-count">{tr('{count} registros', { count: stats.total })}</span>
              </div>
              <div className="res-header-right">
                <button className="res-refresh-btn" onClick={async () => { await loadReservations(); }} title={tr('Actualizar')}>
                  <FaSyncAlt className={loading ? 'spinning' : ''} />
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className="res-stats-row">
              <div className="res-stat-card">
                <span className="res-stat-value">{stats.total}</span>
                <span className="res-stat-label">{tr('Total')}</span>
              </div>
              <div className="res-stat-card confirmed">
                <span className="res-stat-value">{stats.confirmadas}</span>
                <span className="res-stat-label">{tr('Confirmadas')}</span>
              </div>
              <div className="res-stat-card completed">
                <span className="res-stat-value">{stats.completadas}</span>
                <span className="res-stat-label">{tr('Completadas')}</span>
              </div>
              <div className="res-stat-card cancelled">
                <span className="res-stat-value">{stats.canceladas}</span>
                <span className="res-stat-label">{tr('Canceladas')}</span>
              </div>
            </div>

            {/* Filters */}
            <div className="res-filters">
              <div className="res-search-box">
                <FaSearch className="res-search-icon" />
                <input
                  type="text"
                  placeholder={tr('Buscar por nombre, teléfono o ID...')}
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="res-date-controls">
                <div className="res-date-picker" ref={dateControlsRef}>
                  <button
                    type="button"
                    className="res-date-display"
                    onClick={() => setOpenCalendar((prev) => !prev)}
                    title={tr('Seleccionar rango')}
                  >
                    <FaCalendarAlt className="res-date-icon" />
                    <span className="res-date-text">{formatRangeLabel(dateRange, tr)}</span>
                  </button>
                  {openCalendar && (
                    <MiniCalendarPopover
                      label={tr('Rango de fechas')}
                      fromDate={dateRange?.from_date || ''}
                      toDate={dateRange?.to_date || ''}
                      locale={locale}
                      tr={tr}
                      weekdayShort={weekdayShort}
                      onSelect={(iso) => {
                        const hasStart = !!dateRange?.from_date;
                        const hasEnd = !!dateRange?.to_date;

                        if (!hasStart || hasEnd) {
                          setDateRange({ from_date: iso, to_date: '' });
                          return;
                        }

                        const start = dateRange.from_date;
                        const nextRange = iso < start
                          ? { from_date: iso, to_date: start }
                          : { from_date: start, to_date: iso };

                        setDateRange(nextRange);
                        setOpenCalendar(false);
                      }}
                      onClose={() => setOpenCalendar(false)}
                    />
                  )}
                </div>
                <button className="res-clear-date-btn" onClick={handleClearDate}>
                  {tr('Mostrar Todo')}
                </button>
              </div>
              <div className="res-status-filters">
                <button className={`res-filter-btn ${statusFilter === 'all' ? 'active' : ''}`} onClick={() => setStatusFilter('all')}>{tr('Todas')}</button>
                <button className={`res-filter-btn ${statusFilter === 'confirmada' ? 'active' : ''}`} onClick={() => setStatusFilter('confirmada')}>{tr('Confirmadas')}</button>
                <button className={`res-filter-btn ${statusFilter === 'completada' ? 'active' : ''}`} onClick={() => setStatusFilter('completada')}>{tr('Completadas')}</button>
                <button className={`res-filter-btn ${statusFilter === 'cancelada' ? 'active' : ''}`} onClick={() => setStatusFilter('cancelada')}>{tr('Canceladas')}</button>
              </div>
            </div>

            {/* Content */}
            {loading ? (
              <div className="res-loading">
                <div className="res-spinner"></div>
                <p>{tr('Cargando reservas desde la base de datos...')}</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="res-empty">
                <FaCalendarAlt className="res-empty-icon" />
                <p>{tr('No se encontraron reservas')}</p>
              </div>
            ) : (
              <>
                <div className="res-mobile-list" aria-label={tr('Listado móvil de reservas')}>
                  {filtered.map((res) => {
                    const st = STATUS_MAP[res.status] || STATUS_MAP.pendiente;
                    const rowId = res._uiKey || String(res.id || 'noid');
                    const isExpanded = expandedReservationId === rowId;

                    return (
                      <article key={`mobile-${rowId}`} className={`res-mobile-item ${isExpanded ? 'expanded' : ''}`}>
                        <button
                          type="button"
                          className="res-mobile-toggle"
                          onClick={() => setExpandedReservationId(prev => prev === rowId ? null : rowId)}
                          aria-expanded={isExpanded}
                        >
                          <span className="res-mobile-main">{res.nombre}</span>
                          <span className="res-mobile-sub">{formatDate(res.fecha_hora)} · {formatTime(res.fecha_hora)}</span>
                          <span className="res-mobile-hint">{isExpanded ? tr('Ocultar detalle') : tr('Ver detalle')}</span>
                        </button>

                        <div className={`res-mobile-details ${isExpanded ? 'open' : 'closed'}`} aria-hidden={!isExpanded}>
                          <p><strong>{tr('ID')}:</strong> {res.id}</p>
                          <p><strong>{tr('Teléfono')}:</strong> {res.telefono || '—'}</p>
                          <p><strong>{tr('Personas')}:</strong> {res.personas}</p>
                          <p><strong>{tr('Estado')}:</strong> <span className={`res-status-badge ${st.className}`}>{st.icon} {tr(st.label)}</span></p>

                          <div className="res-mobile-actions">
                            {res.status !== 'completada' && (
                              <button
                                className="res-action-btn complete"
                                onClick={() => handleStatusChange(res.id, 'completada')}
                              >
                                <FaCheck /> {tr('Completar')}
                              </button>
                            )}
                            {res.status !== 'cancelada' && (
                              <button
                                className="res-action-btn cancel"
                                onClick={() => handleStatusChange(res.id, 'cancelada')}
                              >
                                <FaTimes /> {tr('Cancelar')}
                              </button>
                            )}
                            {(res.status === 'cancelada' || res.status === 'completada') && (
                              <button
                                className="res-action-btn confirm"
                                onClick={() => handleStatusChange(res.id, 'confirmada')}
                              >
                                <FaCheck /> {tr('Reactivar')}
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="res-layout">
                {/* Table */}
                <div className="res-table-wrap">
                  <table className="res-table">
                    <thead>
                      <tr>
                        <th>{tr('ID')}</th>
                        <th>{tr('Cliente')}</th>
                        <th>{tr('Teléfono')}</th>
                        <th>{tr('Fecha')}</th>
                        <th>{tr('Hora')}</th>
                        <th>{tr('Personas')}</th>
                        <th>{tr('Estado')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((res) => {
                        const st = STATUS_MAP[res.status] || STATUS_MAP.pendiente;
                        const rowId = res._uiKey || String(res.id || 'noid');
                        return (
                          <tr
                            key={rowId}
                            className={selectedReservation?.id === res.id ? 'selected' : ''}
                            onClick={() => setSelectedReservation(res)}
                          >
                            <td className="res-id">{res.id}</td>
                            <td className="res-name"><FaUser className="inline-icon" /> {res.nombre}</td>
                            <td><FaPhone className="inline-icon" /> {res.telefono}</td>
                            <td><FaCalendarAlt className="inline-icon" /> {formatDate(res.fecha_hora)}</td>
                            <td><FaClock className="inline-icon" /> {formatTime(res.fecha_hora)}</td>
                            <td className="res-personas"><FaUsers className="inline-icon" /> {res.personas}</td>
                            <td><span className={`res-status-badge ${st.className}`}>{st.icon} {tr(st.label)}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Detail panel */}
                {selectedReservation && (
                  <div className="res-detail-panel">
                    <div className="res-detail-header">
                      <h3>{tr('Detalle de Reserva')}</h3>
                      <button className="res-detail-close" onClick={() => setSelectedReservation(null)}><FaTimes /></button>
                    </div>
                    <div className="res-detail-body">
                      <div className="res-detail-row">
                        <span className="res-detail-label">{tr('ID')}</span>
                        <span className="res-detail-value">{selectedReservation.id}</span>
                      </div>
                      <div className="res-detail-row">
                        <span className="res-detail-label">{tr('Cliente')}</span>
                        <span className="res-detail-value">{selectedReservation.nombre}</span>
                      </div>
                      <div className="res-detail-row">
                        <span className="res-detail-label">{tr('Teléfono')}</span>
                        <span className="res-detail-value">{selectedReservation.telefono}</span>
                      </div>
                      <div className="res-detail-row">
                        <span className="res-detail-label">{tr('Fecha de nacimiento')}</span>
                        <span className="res-detail-value">{selectedReservation.fecha_nacimiento || '—'}</span>
                      </div>
                      <div className="res-detail-row">
                        <span className="res-detail-label">{tr('Fecha y hora')}</span>
                        <span className="res-detail-value">{selectedReservation.fecha_hora}</span>
                      </div>
                      <div className="res-detail-row">
                        <span className="res-detail-label">{tr('Personas')}</span>
                        <span className="res-detail-value">{selectedReservation.personas}</span>
                      </div>
                      <div className="res-detail-row">
                        <span className="res-detail-label">{tr('Estado')}</span>
                        <span className={`res-status-badge ${(STATUS_MAP[selectedReservation.status] || STATUS_MAP.pendiente).className}`}>
                          {tr((STATUS_MAP[selectedReservation.status] || STATUS_MAP.pendiente).label)}
                        </span>
                      </div>
                      <div className="res-detail-row">
                        <span className="res-detail-label">{tr('Registrada')}</span>
                        <span className="res-detail-value">{selectedReservation.timestamp ? new Date(selectedReservation.timestamp).toLocaleString(locale, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'}</span>
                      </div>
                    </div>
                    <div className="res-detail-actions">
                      {selectedReservation.status !== 'completada' && (
                        <button className="res-action-btn complete" onClick={() => handleStatusChange(selectedReservation.id, 'completada')}>
                          <FaCheck /> {tr('Completar')}
                        </button>
                      )}
                      {selectedReservation.status !== 'cancelada' && (
                        <button className="res-action-btn cancel" onClick={() => handleStatusChange(selectedReservation.id, 'cancelada')}>
                          <FaTimes /> {tr('Cancelar')}
                        </button>
                      )}
                      {(selectedReservation.status === 'cancelada' || selectedReservation.status === 'completada') && (
                        <button className="res-action-btn confirm" onClick={() => handleStatusChange(selectedReservation.id, 'confirmada')}>
                          <FaCheck /> {tr('Reactivar')}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReservationsModule;
