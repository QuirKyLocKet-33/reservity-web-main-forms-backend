import axios from 'axios';
import ENV_CONFIG from '../../config/env';

const API_URL = ENV_CONFIG.API_URL;
const TENANT_ID = ENV_CONFIG.TENANT_ID;
const TOKEN_KEY = ENV_CONFIG.AUTH.TOKEN_STORAGE_KEY;
const STORAGE_PREFIX = String(TENANT_ID || 'crm').replace(/[^a-z0-9_-]/gi, '_');
const PROFILE_STORAGE_KEY = `${STORAGE_PREFIX}_profile_local`;
const USER_CACHE_KEY = `${STORAGE_PREFIX}_user_cache`;

// Generar un token JWT simple para uso local
function generateLocalToken(username, tenantId) {
  const payload = {
    sub: username,
    username,
    tenant: tenantId,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 86400, // 24 horas
  };
  
  // Encode base64 (simple, no cryptografía real)
  const encoded = btoa(JSON.stringify(payload));
  return `local.${encoded}.${Date.now()}`;
}

function readJsonStorage(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or serialization errors in client-only fallback.
  }
}

function getLocalProfileOverrides() {
  return readJsonStorage(PROFILE_STORAGE_KEY, {});
}

function setLocalProfileOverrides(patch) {
  const current = getLocalProfileOverrides();
  const next = {
    ...current,
    ...patch,
  };
  writeJsonStorage(PROFILE_STORAGE_KEY, next);
  return next;
}

function getCachedUser() {
  return readJsonStorage(USER_CACHE_KEY, null);
}

function setCachedUser(user) {
  if (!user || typeof user !== 'object') return;
  writeJsonStorage(USER_CACHE_KEY, user);
}

function mergeUserWithLocalProfile(user) {
  if (!user || typeof user !== 'object') return user;
  const localProfile = getLocalProfileOverrides();
  if (!localProfile || typeof localProfile !== 'object') return user;

  const mergedUser = {
    ...user,
    ...localProfile,
  };

  return mergedUser;
}

// Instancia de axios con configuración base
const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
    ...(TENANT_ID ? { 'X-CRM-Tenant': TENANT_ID } : {})
  }
});

// Agregar token a todas las peticiones si existe
apiClient.interceptors.request.use((config) => {
  config.headers = config.headers || {};

  if (TENANT_ID) {
    config.headers['X-CRM-Tenant'] = TENANT_ID;

    if (typeof config.params === 'undefined') {
      config.params = {};
    }

    if (config.params && typeof config.params === 'object' && !('tenant' in config.params)) {
      config.params.tenant = TENANT_ID;
    }
  }

  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token.trim()}`;
  }
  return config;
});

// Servicio de autenticación
export const authService = {
  getCachedUser: () => {
    return mergeUserWithLocalProfile(getCachedUser());
  },

  login: async (username, password) => {
    // Intentar primero con el backend
    try {
      const response = await apiClient.post(ENV_CONFIG.AUTH.LOGIN_ENDPOINT, { 
        username, 
        password 
      });

      const responseUser = response.data.user || response.data;
      const mergedUser = mergeUserWithLocalProfile(responseUser);

      if (response.data.token) {
        localStorage.setItem(TOKEN_KEY, response.data.token);
        apiClient.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
      }

      setCachedUser(mergedUser);

      return {
        ...response.data,
        user: mergedUser,
      };
    } catch (error) {
      if (error.response?.status === 404 || !error.response) {
        const err = new Error('Backend de autenticación no disponible');
        err.response = {
          status: error.response?.status || 503,
          data: { detail: 'No se pudo conectar al backend de autenticación' },
        };
        throw err;
      }

      // Si es otro error (401, etc), re-lanzar
      throw error;
    }
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_CACHE_KEY);
    delete apiClient.defaults.headers.common['Authorization'];
  },

  verify: async () => {
    try {
      const response = await apiClient.get(ENV_CONFIG.AUTH.VERIFY_ENDPOINT);

      const responseUser = response.data.user || response.data;
      const mergedUser = mergeUserWithLocalProfile(responseUser);
      setCachedUser(mergedUser);

      return {
        ...response.data,
        user: mergedUser,
      };
    } catch (error) {
      throw error;
    }
  },

  getToken: () => {
    return localStorage.getItem(TOKEN_KEY);
  },

  setToken: (token) => {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
  },

  updateProfile: async (data) => {
    const normalizedPatch = {
      ...(data?.display_name !== undefined ? { display_name: data.display_name } : {}),
      ...(data?.avatar_icon !== undefined ? { avatar_icon: data.avatar_icon } : {}),
    };

    try {
      const response = await apiClient.put('/crm/auth/profile', normalizedPatch);
      const serverUser = response.data?.user || getCachedUser() || {};
      const mergedUser = mergeUserWithLocalProfile(serverUser);
      const persistedLocal = setLocalProfileOverrides(normalizedPatch);

      const finalUser = {
        ...mergedUser,
        ...persistedLocal,
      };

      setCachedUser(finalUser);

      return {
        ...response.data,
        user: finalUser,
      };
    } catch (error) {
      if (error?.response?.status !== 404) {
        throw error;
      }

      const persistedLocal = setLocalProfileOverrides(normalizedPatch);
      const cachedUser = getCachedUser() || {};
      const finalUser = {
        ...cachedUser,
        ...persistedLocal,
      };

      setCachedUser(finalUser);

      return {
        ok: true,
        source: 'local-fallback',
        user: finalUser,
      };
    }
  }
};

// Servicio de CRM (métricas, conversaciones)
export const crmService = {
  getMetrics: async (period = 'month', options = {}) => {
    const params = { period };

    if (options?.from_date) params.from_date = options.from_date;
    if (options?.to_date) params.to_date = options.to_date;

    const response = await apiClient.get('/crm/metrics', { params });
    return response.data;
  },

  getConversations: async () => {
    const response = await apiClient.get('/crm/conversations');
    return response.data;
  },

  getConversationDetail: async (conversationId) => {
    const response = await apiClient.get(`/crm/conversations/${conversationId}`);
    return response.data;
  },

  // ---- Handoff: Admin ↔ Bot ----
  sendAdminMessage: async (conversationId, message) => {
    const response = await apiClient.post(`/crm/conversations/${conversationId}/admin_message`, { message });
    return response.data;
  },

  takeover: async (conversationId) => {
    const response = await apiClient.post(`/crm/conversations/${conversationId}/takeover`);
    return response.data;
  },

  clearUrgent: async (conversationId) => {
    const response = await apiClient.post(`/crm/conversations/${conversationId}/clear-urgent`);
    return response.data;
  },

  release: async (conversationId) => {
    const response = await apiClient.post(`/crm/conversations/${conversationId}/release`);
    return response.data;
  },

  closeConversation: async (conversationId) => {
    const response = await apiClient.post(`/crm/conversations/${conversationId}/close`);
    return response.data;
  },

  deleteConversation: async (conversationId) => {
    const response = await apiClient.delete(`/crm/conversations/${conversationId}`);
    return response.data;
  },

  archiveConversation: async (conversationId) => {
    const response = await apiClient.post(`/crm/conversations/${conversationId}/archive`);
    return response.data;
  },

  getCustomersMetrics: async () => {
    const response = await apiClient.get('/crm/customers/metrics');
    return response.data;
  },

  getCustomers: async (limit = 200) => {
    const response = await apiClient.get('/crm/customers', { params: { limit } });
    return response.data;
  },

  search: async (q, limit = 50) => {
    const response = await apiClient.get('/crm/search', { params: { q, limit } });
    return response.data;
  },
};

// Servicio de chats
export const chatsService = {
  getChats: async () => {
    const response = await apiClient.get('/crm/chats');
    return response.data;
  },

  sendMessage: async (conversationId, message) => {
    const response = await apiClient.post(`/crm/chats/${conversationId}/message`, { message });
    return response.data;
  }
};

// Servicio de reservas
export const reservationsService = {
  getReservations: async (filters = null) => {
    try {
      const params = {};

      if (typeof filters === 'string') {
        params.date = filters;
      } else if (filters && typeof filters === 'object') {
        if (filters.date) params.date = filters.date;
        if (filters.from_date) params.from_date = filters.from_date;
        if (filters.to_date) params.to_date = filters.to_date;
      }

      const response = await apiClient.get('/crm/reservations', { params });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo reservas:', error);
      throw error;
    }
  },

  getMesasEstado: async (fecha) => {
    try {
      const response = await apiClient.get(`/crm/mesas-estado?fecha=${fecha}`);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo estado de mesas:', error);
      throw error;
    }
  },

  createReservation: async (data) => {
    const response = await apiClient.post('/crm/reservations', data);
    return response.data;
  },

  updateReservationStatus: async (id, status) => {
    const response = await apiClient.put(`/crm/reservations/${id}/status`, { status });
    return response.data;
  },

  updateReservation: async (id, data) => {
    const response = await apiClient.put(`/crm/reservations/${id}`, data);
    return response.data;
  },

  deleteReservation: async (id) => {
    const response = await apiClient.delete(`/crm/reservations/${id}`);
    return response.data;
  }
};

// Servicio de admin
export const adminService = {
  getSystemStats: async () => {
    const response = await apiClient.get('/crm/admin/stats');
    return response.data;
  },

  getUsers: async () => {
    const response = await apiClient.get('/crm/admin/users');
    return response.data;
  },

  updateUser: async (id, data) => {
    const response = await apiClient.put(`/crm/admin/users/${id}`, data);
    return response.data;
  }
};

export default apiClient;
