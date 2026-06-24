import React, { useState, useEffect } from 'react';
import Navbar from '../../shared/components/Navbar';
import Sidebar from '../../shared/components/Sidebar';
import Dashboard from './pages/Dashboard';
import eventEmitter from '../../shared/services/eventEmitter';
import { crmService } from '../../shared/services/api';
import { useI18n } from '../../i18n/LanguageContext';
import './Panel.css';

function PanelModule({ user, darkMode, setDarkMode, setUser }) {
  const { tr } = useI18n();
  const [conversations, setConversations] = useState({});
  const [metrics, setMetrics] = useState({
    total_messages: 0,
    total_reservations: 0,
    conversion_rate: 0,
    status: 'loading'
  });
  const [notificationCount, setNotificationCount] = useState(0);
  const [urgentCount, setUrgentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState('connected');
  const [metricsPeriod, setMetricsPeriod] = useState('month');
  const [customRange, setCustomRange] = useState({ from_date: '', to_date: '' });

  useEffect(() => {
    let isMounted = true;

    const getMetricsQueryOptions = () => {
      if (metricsPeriod !== 'custom') return {};
      const opts = {};
      if (customRange.from_date) opts.from_date = customRange.from_date;
      if (customRange.to_date) opts.to_date = customRange.to_date;
      return opts;
    };

    const onCrmUpdate = async (data) => {
      if (!isMounted) return;
      if (data.conversations) setConversations(data.conversations);
      try {
        const refreshedMetrics = await crmService.getMetrics(metricsPeriod, getMetricsQueryOptions());
        if (isMounted) setMetrics(refreshedMetrics);
      } catch (err) {
        console.error('Error refrescando métricas filtradas:', err);
      }
    };

    const onConversationInactive = async (data) => {
      if (!isMounted) return;
      console.log('🔴 [PanelModule] Conversación marcada como inactiva:', data);
      try {
        const updatedConv = await crmService.getConversations();
        console.log('✅ Conversaciones actualizadas después de inactividad:', updatedConv);
        if (isMounted) setConversations(updatedConv);
      } catch (error) {
        console.error('Error actualizando conversaciones:', error);
      }
    };

    const onUrgentSupport = (data) => {
      if (!isMounted) return;
      console.log('🚨 [PanelModule] Soporte urgente recibido:', data);
      setUrgentCount(prev => prev + 1);
    };

    const initializePanel = async () => {
      try {
        const selectedPeriod = metricsPeriod;

        // Cargar datos iniciales
        const [convData, metricsData] = await Promise.all([
          crmService.getConversations(),
          crmService.getMetrics(selectedPeriod, getMetricsQueryOptions())
        ]);

        setConversations(convData);
        setMetrics(metricsData);

        // Configurar listeners de eventos
        eventEmitter.on('crm_update', onCrmUpdate);
        eventEmitter.on('conversacion_inactiva', onConversationInactive);
        eventEmitter.on('soporte_urgente', onUrgentSupport);

        // Iniciar monitoreo de webhooks (cada 3 segundos)
        eventEmitter.startPolling();
        setConnectionStatus('connected');
      } catch (error) {
        console.error('Error inicializando panel:', error);
      } finally {
        setLoading(false);
      }
    };

    initializePanel();

    // NO detener polling aquí - se mantiene global en App.jsx
    return () => {
      isMounted = false;
      eventEmitter.off('crm_update', onCrmUpdate);
      eventEmitter.off('conversacion_inactiva', onConversationInactive);
      eventEmitter.off('soporte_urgente', onUrgentSupport);
    };
  }, [metricsPeriod, customRange.from_date, customRange.to_date]);

  // Mobile menu state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  return (
    <div className={`app ${darkMode ? 'dark' : 'light'}`}>
      <Navbar
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        notificationCount={notificationCount}
        connectionStatus={connectionStatus}
        urgentCount={urgentCount}
        onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      />
      <div className="app-container">
        <Sidebar 
          user={user} 
          notificationCount={notificationCount}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          onUserUpdate={setUser}
        />
        <div className="main-content">
          {loading ? (
            <div className="loading">{tr('Cargando panel...')}</div>
          ) : (
            <Dashboard 
              user={user}
              metrics={metrics} 
              conversations={conversations}
              metricsPeriod={metricsPeriod}
              customRange={customRange}
              onCustomRangeChange={(nextRange) => {
                setCustomRange(prev => ({ ...prev, ...nextRange }));
              }}
              onApplyCustomRange={() => {
                setMetricsPeriod('custom');
              }}
              onClearCustomRange={() => {
                setCustomRange({ from_date: '', to_date: '' });
                setMetricsPeriod('month');
              }}
              onMetricsPeriodChange={(nextPeriod) => {
                setMetricsPeriod(nextPeriod);
              }}
              onConversationsUpdate={async () => {
                const updatedConv = await crmService.getConversations();
                setConversations(updatedConv);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default PanelModule;
