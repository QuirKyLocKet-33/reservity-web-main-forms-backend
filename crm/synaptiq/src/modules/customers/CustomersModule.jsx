import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from '../../shared/components/Navbar';
import Sidebar from '../../shared/components/Sidebar';
import { crmService } from '../../shared/services/api';
import { FaUsers, FaClock, FaCalendarCheck, FaSyncAlt, FaSearch, FaChartLine } from 'react-icons/fa';
import { useI18n } from '../../i18n/LanguageContext';
import './Customers.css';

function formatDateTime(value, locale, tr) {
  if (!value) return '—';
  try {
    const dt = new Date(value);
    return dt.toLocaleString(locale);
  } catch {
    return tr('N/D');
  }
}

function CustomersModule({ user, darkMode, setDarkMode, setUser }) {
  const { tr, locale } = useI18n();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    total_customers: 0,
    active_last_30_days: 0,
    customers_with_reservations: 0,
    avg_reservations_per_customer: 0,
    latest_visit: null,
  });
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCustomerId, setExpandedCustomerId] = useState(null);
  const customersRevealRef = useRef(null);
  const location = useLocation();

  const toggleDarkMode = () => setDarkMode(!darkMode);

  const loadCustomersData = async () => {
    try {
      setLoading(true);
      const [metricsRes, customersRes] = await Promise.all([
        crmService.getCustomersMetrics(),
        crmService.getCustomers(300),
      ]);

      setMetrics(metricsRes || {});
      setCustomers(customersRes?.customers || []);
    } catch (error) {
      console.error('Error cargando clientes:', error);
      setMetrics({
        total_customers: 0,
        active_last_30_days: 0,
        customers_with_reservations: 0,
        avg_reservations_per_customer: 0,
        latest_visit: null,
      });
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomersData();
    // prefill search from query param if present
    const params = new URLSearchParams(location.search);
    const q = params.get('q');
    if (q) setSearchTerm(q);
  }, []);

  const filteredCustomers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((c) => {
      const name = (c?.nombre || '').toLowerCase();
      const phone = String(c?.telefono || '').toLowerCase();
      const id = String(c?.id || '').toLowerCase();
      return name.includes(query) || phone.includes(query) || id.includes(query);
    });
  }, [customers, searchTerm]);

  // Reveal animation: alinea Clientes con Panel/Reservas
  useEffect(() => {
    const container = customersRevealRef.current;
    if (!container || loading) return;

    container.classList.add('animate-customers');
    const selectors = [
      '.customers-stats-grid .customers-stat-card',
      '.customers-toolbar',
      '.customers-table-wrap',
      '.customers-table tbody tr'
    ].join(', ');

    const timers = [];
    const els = Array.from(container.querySelectorAll(selectors));

    els.forEach((el, idx) => {
      el.classList.remove('is-visible');
      const t = setTimeout(() => {
        el.classList.add('is-visible');
      }, 80 + idx * 55);
      timers.push(t);
    });

    return () => timers.forEach(clearTimeout);
  }, [loading, filteredCustomers.length, searchTerm]);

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
          <div className="customers-container" ref={customersRevealRef}>
            <div className="customers-header">
              <div className="customers-header-left">
                <h1>{tr('Clientes')}</h1>
                <span className="customers-count">{metrics.total_customers ?? 0} {tr('registros globales')}</span>
              </div>
              <button className="customers-refresh" onClick={loadCustomersData} title={tr('Actualizar')}>
                <FaSyncAlt className={loading ? 'spinning' : ''} />
              </button>
            </div>

            <div className="customers-stats-grid">
              <div className="customers-stat-card">
                <div className="icon"><FaUsers /></div>
                <div>
                  <p className="customers-stat-label">{tr('Total clientes')}</p>
                  <h3>{metrics.total_customers ?? 0}</h3>
                </div>
              </div>

              <div className="customers-stat-card">
                <div className="icon"><FaClock /></div>
                <div>
                  <p className="customers-stat-label">{tr('Activos últimos 30 días')}</p>
                  <h3>{metrics.active_last_30_days ?? 0}</h3>
                </div>
              </div>

              <div className="customers-stat-card">
                <div className="icon"><FaCalendarCheck /></div>
                <div>
                  <p className="customers-stat-label">{tr('Con reservaciones')}</p>
                  <h3>{metrics.customers_with_reservations ?? 0}</h3>
                </div>
              </div>

              <div className="customers-stat-card">
                <div className="icon"><FaChartLine /></div>
                <div>
                  <p className="customers-stat-label">{tr('Prom. reservaciones / cliente')}</p>
                  <h3>{metrics.avg_reservations_per_customer ?? 0}</h3>
                </div>
              </div>
            </div>

            {/* Última visita global eliminado por diseño */}

            <div className="customers-toolbar">
              <div className="search-box">
                <FaSearch />
                <input
                  type="text"
                  placeholder={tr('Buscar por nombre, teléfono o ID...')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <span>{filteredCustomers.length} {tr('registros')}</span>
            </div>

            {!loading && filteredCustomers.length > 0 && (
              <div className="customers-mobile-list" aria-label={tr('Listado móvil de clientes')}>
                {filteredCustomers.map((c, idx) => {
                  const rowId = c.id || c.telefono || `${c.nombre || 'cliente'}-${idx}`;
                  const isExpanded = expandedCustomerId === rowId;
                  return (
                    <article key={rowId} className={`customers-mobile-item ${isExpanded ? 'expanded' : ''}`}>
                      <button
                        type="button"
                        className="customers-mobile-toggle"
                        onClick={() => setExpandedCustomerId(prev => prev === rowId ? null : rowId)}
                        aria-expanded={isExpanded}
                      >
                        <span className="customers-mobile-name">{c.nombre || '—'}</span>
                        <span className="customers-mobile-hint">{isExpanded ? tr('Ocultar detalle') : tr('Ver detalle')}</span>
                      </button>

                      {isExpanded && (
                        <div className="customers-mobile-details">
                          <p><strong>{tr('Teléfono')}:</strong> {c.telefono || '—'}</p>
                          <p><strong>{tr('Total reservaciones')}:</strong> {c.total_reservaciones ?? 0}</p>
                          <p><strong>{tr('Fecha registro')}:</strong> {formatDateTime(c.timestamp_registro, locale, tr)}</p>
                          <p><strong>{tr('Última visita')}:</strong> {formatDateTime(c.timestamp_ultimo_acceso, locale, tr)}</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            <div className="customers-table-wrap">
              <table className="customers-table">
                <thead>
                  <tr>
                    <th>{tr('Nombre')}</th>
                    <th>{tr('Teléfono')}</th>
                    <th>{tr('Total reservaciones')}</th>
                    <th>{tr('Fecha registro')}</th>
                    <th>{tr('Última visita')}</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="empty">{tr('Cargando clientes...')}</td>
                    </tr>
                  ) : filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="empty">{tr('No hay clientes para mostrar')}</td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c, idx) => {
                      const rowId = c.id || c.telefono || `${c.nombre || 'cliente'}-${idx}`;
                      return (
                        <tr key={rowId}>
                          <td data-label={tr('Nombre')}>{c.nombre || '—'}</td>
                          <td data-label={tr('Teléfono')}>{c.telefono || '—'}</td>
                          <td data-label={tr('Total reservaciones')}>{c.total_reservaciones ?? 0}</td>
                          <td data-label={tr('Fecha registro')}>{formatDateTime(c.timestamp_registro, locale, tr)}</td>
                          <td data-label={tr('Última visita')}>{formatDateTime(c.timestamp_ultimo_acceso, locale, tr)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CustomersModule;
