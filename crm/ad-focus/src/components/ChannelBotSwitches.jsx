import React, { useState, useEffect } from 'react';
import { getToken } from '../auth';
import './ChannelBotSwitches.css';

const CHANNELS = [
  { key: 'messenger', label: 'Messenger' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'widget', label: 'Widget' },
];

const DEFAULT_CHANNELS = {
  messenger: true,
  whatsapp: true,
  instagram: true,
  widget: true,
};

function normalizeChannels(input) {
  const next = { ...DEFAULT_CHANNELS };
  if (input && typeof input === 'object') {
    CHANNELS.forEach(({ key }) => {
      if (typeof input[key] === 'boolean') {
        next[key] = input[key];
      }
    });
  }
  return next;
}

function hasExplicitChannelValues(input) {
  if (!input || typeof input !== 'object') {
    return false;
  }
  return CHANNELS.some(({ key }) => typeof input[key] === 'boolean');
}

function getTenantId() {
  const segments = window.location.pathname.split('/').filter(Boolean);
  const crmIndex = segments.indexOf('crm');
  if (crmIndex >= 0 && segments[crmIndex + 1]) {
    return segments[crmIndex + 1];
  }
  const tenantMap = {
    'ad-focus.reservity.com': 'ad-focus',
    'casa-laguna-ctz.reservity.com': 'casa-laguna-ctz',
    'casa-laguna-tamp.reservity.com': 'casa-laguna-tamp',
    'centro-calea.reservity.com': 'centro-calea',
    'el-lindero.reservity.com': 'el-lindero',
    'poke-burrito.reservity.com': 'poke-burrito',
    'synaptiq.reservity.com': 'synaptiq',
  };
  return tenantMap[window.location.hostname] || 'ad-focus';
}

function buildHeaders(tenantId) {
  const headers = {
    'Content-Type': 'application/json',
    'X-CRM-Tenant': tenantId,
    'ngrok-skip-browser-warning': 'true',
  };
  const token = getToken(tenantId);
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchSettings(tenantId) {
  const url = '/api/crm/channel-bot-settings';
  const headers = buildHeaders(tenantId);
  console.log('Fetching settings with tenant:', tenantId, 'headers:', headers);
  
  const response = await fetch(url, {
    method: 'GET',
    headers: headers,
  });
  if (!response.ok) {
    const errorData = await response.text();
    console.error('Failed to fetch channel settings:', response.status, errorData);
    throw new Error('No fue posible cargar switches de canales');
  }
  
  // Read response as text first to avoid "body already consumed" error
  const rawText = await response.text();
  console.log('Raw response text:', rawText);
  
  try {
    const payload = JSON.parse(rawText);
    console.log('Fetch response:', payload);

    if (!payload || payload.status !== 'ok') {
      throw new Error('Respuesta de error del servidor al cargar canales');
    }
    if (!hasExplicitChannelValues(payload.channels)) {
      throw new Error('Respuesta sin valores de canales validos');
    }

    return normalizeChannels(payload.channels);
  } catch (parseError) {
    console.error('Failed to parse channel settings response:', parseError);
    console.error('Response status:', response.status, 'Content-Type:', response.headers.get('Content-Type'));
    throw new Error('Respuesta invalida del servidor al cargar canales');
  }
}

async function updateSetting(tenantId, channel, enabled) {
  const url = `/api/crm/channel-bot-settings/${encodeURIComponent(channel)}`;
  const headers = buildHeaders(tenantId);
  const body = JSON.stringify({ enabled: !!enabled });
  
  console.log('Updating setting:', { tenantId, channel, enabled, url, headers, body });
  
  const response = await fetch(url, {
    method: 'PUT',
    headers: headers,
    body: body,
  });
  if (!response.ok) {
    const errorData = await response.text();
    console.error('Failed to update channel setting:', errorData);
    throw new Error(`No fue posible actualizar canal ${channel}`);
  }
  
  // Read response as text first to avoid "body already consumed" error
  const rawText = await response.text();
  console.log('Raw update response text:', rawText);
  
  try {
    const payload = JSON.parse(rawText);
    console.log('Update response:', payload);

    if (!payload || payload.status !== 'ok') {
      throw new Error('Respuesta de error del servidor al actualizar canal');
    }
    if (!hasExplicitChannelValues(payload.channels)) {
      throw new Error('Respuesta sin valores de canales validos al actualizar');
    }

    return normalizeChannels(payload.channels);
  } catch (parseError) {
    console.error('Failed to parse update response:', parseError);
    console.error('Response status:', response.status, 'Content-Type:', response.headers.get('Content-Type'));
    throw new Error('Respuesta invalida del servidor al actualizar canal');
  }
}

function getCacheKey(tenantId) {
  return `channel_bot_settings_${tenantId}`;
}

function loadCachedSettings(tenantId) {
  try {
    const raw = window.localStorage.getItem(getCacheKey(tenantId));
    if (!raw) {
      return null;
    }
    return normalizeChannels(JSON.parse(raw));
  } catch (_err) {
    return null;
  }
}

function saveCachedSettings(tenantId, channels) {
  try {
    window.localStorage.setItem(getCacheKey(tenantId), JSON.stringify(normalizeChannels(channels)));
  } catch (_err) {
    // Ignore storage write failures to avoid blocking user updates.
  }
}

const ChannelBotSwitches = () => {
  const [channels, setChannels] = useState(DEFAULT_CHANNELS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState({});
  const [lastSaved, setLastSaved] = useState(DEFAULT_CHANNELS);

  const tenantId = getTenantId();

  useEffect(() => {
    const loadSettings = async () => {
      if (!tenantId) {
        setError('No se pudo identificar el tenant.');
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const cached = loadCachedSettings(tenantId);
        if (cached) {
          setChannels(cached);
          setLastSaved(cached);
        }

        const settings = await fetchSettings(tenantId);
        console.log('Canales cargados:', settings);
        setChannels(settings);
        setLastSaved(settings);
        saveCachedSettings(tenantId, settings);
        setError(null);
      } catch (err) {
        console.error('Error al cargar canales:', err);
        const cached = loadCachedSettings(tenantId);
        if (cached) {
          setChannels(cached);
          setLastSaved(cached);
          setError(null);
        } else {
          const defaults = normalizeChannels(null);
          setChannels(defaults);
          setLastSaved(defaults);
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, [tenantId]);

  const handleSwitchChange = async (channelKey, checked) => {
    console.log(`Usuario cambió ${channelKey} a ${checked}`);
    const newState = { ...channels, [channelKey]: checked };
    setChannels(newState);
    setUpdating(prev => ({ ...prev, [channelKey]: true }));
    
    try {
      console.log(`Actualizando ${channelKey} a ${checked}...`);
      const updatedChannels = await updateSetting(tenantId, channelKey, checked);
      console.log('Respuesta del servidor:', updatedChannels);
      
      // Verificar que el servidor actualizó correctamente
      if (updatedChannels && updatedChannels[channelKey] !== undefined) {
        setChannels(updatedChannels);
        setLastSaved(updatedChannels);
        saveCachedSettings(tenantId, updatedChannels);
        console.log('✓ Estado guardado exitosamente:', updatedChannels);
      } else {
        // Si la respuesta no contiene el canal, refrescar desde el servidor
        console.log('Respuesta incompleta, refrescando estado...');
        const refreshed = await fetchSettings(tenantId);
        setChannels(refreshed);
        setLastSaved(refreshed);
        saveCachedSettings(tenantId, refreshed);
        console.log('✓ Estado refrescado:', refreshed);
      }
    } catch (err) {
      console.error('✗ Error al actualizar canal:', err);
      alert(err.message);
      // Revertir al estado anterior
      setChannels(lastSaved);
      saveCachedSettings(tenantId, lastSaved);
      console.log('Estado revertido al:', lastSaved);
    } finally {
      setUpdating(prev => ({ ...prev, [channelKey]: false }));
    }
  };

  return (
    <div className="channel-bot-switches-panel">
      <div className="bot-switches-header">Canales del Bot</div>
      <div className="bot-switches-list">
        {loading && <div className="bot-switch-meta loading">Cargando canales...</div>}
        {error && <div className="bot-switch-meta error">{error}</div>}
        {!loading && !error && CHANNELS.map(channel => (
          <div key={channel.key} className="bot-switch-row">
            <span>{channel.label}</span>
            <input
              id={`switch-${channel.key}`}
              type="checkbox"
              checked={channels[channel.key] !== false}
              onChange={(e) => handleSwitchChange(channel.key, e.target.checked)}
              disabled={updating[channel.key]}
            />
            <label htmlFor={`switch-${channel.key}`} />
          </div>
        ))}
      </div>
      <div className="bot-switch-meta">
        Desactiva un canal para que el bot no responda en ese medio.
      </div>
    </div>
  );
};

export default ChannelBotSwitches;
