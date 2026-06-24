/**
 * Event Emitter para CRM - Webhooks Reales
 * 
 * Sistema basado en eventos reales del widget/chatbot.
 * Sin polling constante - solo consulta cada 3 segundos.
 */

import { authService } from './api';
import ENV_CONFIG from '../../config/env';

class CRMEventEmitter {
  constructor(apiUrl = ENV_CONFIG.API_URL) {
    this.apiUrl = apiUrl;
    this.listeners = {};
    this.lastEventId = 0;
    this.pollingInterval = 3000; // ms - Intervalo entre consultas (3 segundos)
    this.pollingTimer = null;
    this.isPolling = false;
    this.retryCount = 0;
    this.maxRetries = 5;
  }

  /**
   * Suscribirse a eventos
   */
  on(eventName, callback) {
    if (!this.listeners[eventName]) {
      this.listeners[eventName] = [];
    }
    this.listeners[eventName].push(callback);
    
    console.log(`[CRM EventEmitter] Listener registrado para: ${eventName}`);
  }

  /**
   * Desuscribirse de eventos
   */
  off(eventName, callback) {
    if (this.listeners[eventName]) {
      this.listeners[eventName] = this.listeners[eventName].filter(cb => cb !== callback);
    }
  }

  /**
   * Emitir evento localmente (para testing)
   */
  emit(eventName, data) {
    if (this.listeners[eventName]) {
      this.listeners[eventName].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error ejecutando listener para ${eventName}:`, error);
        }
      });
    }
  }

  /**
   * Iniciar polling de eventos
   */
  startPolling() {
    if (this.isPolling) {
      console.log('[CRM EventEmitter] Polling ya está activo');
      return;
    }

    console.log('[CRM EventEmitter] ⚡ Iniciando monitoreo de webhooks...');
    this.isPolling = true;
    this.retryCount = 0;
    this.poll();
  }

  /**
   * Detener polling de eventos
   */
  stopPolling() {
    if (this.pollingTimer) {
      clearTimeout(this.pollingTimer);
      this.pollingTimer = null;
    }
    this.isPolling = false;
    console.log('[CRM EventEmitter] ⏸️ Monitoreo de webhooks detenido');
  }

  /**
   * Función de polling - Consulta eventos periódicamente
   */
  async poll() {
    try {
      const token = authService.getToken();
      if (!token) {
        console.warn('[CRM EventEmitter] Sin token - deteniendo polling');
        this.stopPolling();
        return;
      }

      // Asegurar que la URL sea válida incluso si es ruta relativa
      const baseUrl = this.apiUrl.startsWith('http') ? this.apiUrl : window.location.origin + this.apiUrl;
      const tenantId = String(ENV_CONFIG?.TENANT_ID || '').trim();
      const tenantQuery = tenantId ? `&tenant=${encodeURIComponent(tenantId)}` : '';
      const fetchUrl = `${baseUrl}/crm/events?since=${this.lastEventId}${tenantQuery}`;

      const response = await fetch(
        fetchUrl,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token.trim()}`,
            'ngrok-skip-browser-warning': 'true',
            ...(tenantId ? { 'X-CRM-Tenant': tenantId } : {})
          }
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      
      if (data.eventos && data.eventos.length > 0) {
        console.log(`[CRM EventEmitter] 📨 ${data.eventos.length} evento(s) recibido(s)`);
        
        // Procesar cada evento
        data.eventos.forEach(evento => {
          this.processEvent(evento);
        });
        
        // Actualizar lastEventId
        if (data.ultimo_event_id) {
          this.lastEventId = parseInt(data.ultimo_event_id.split('_')[1]) || 0;
        }
      }
      
      // Reset retry counter on success
      this.retryCount = 0;
      
    } catch (error) {
      this.retryCount++;
      console.warn(`[CRM EventEmitter] Error consultando webhooks (intento ${this.retryCount}/${this.maxRetries}):`, error.message);
      
      if (this.retryCount >= this.maxRetries) {
        console.error('[CRM EventEmitter] ❌ Demasiados intentos fallidos - deteniendo');
        this.stopPolling();
        return;
      }
    } finally {
      // Programar siguiente consulta
      if (this.isPolling) {
        this.pollingTimer = setTimeout(() => this.poll(), this.pollingInterval);
      }
    }
  }

  /**
   * Procesar evento recibido
   */
  processEvent(evento) {
    console.log(`[CRM EventEmitter] 🔔 Evento: ${evento.tipo}`, evento.datos);
    
    // Emitir evento específico
    this.emit(evento.tipo, evento.datos);
    
    // Emitir evento genérico
    this.emit('webhook_evento', evento);
  }
}

// Crear instancia global
const eventEmitter = new CRMEventEmitter(ENV_CONFIG.API_URL);

export default eventEmitter;
