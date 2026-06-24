/**
 * Authentication utilities for CRM frontend
 */

export function getToken(tenantId) {
  if (!tenantId) return null;
  try {
    const key = `${tenantId}_auth_token`;
    return localStorage.getItem(key);
  } catch (e) {
    console.error('Failed to get token from localStorage:', e);
    return null;
  }
}

export function setToken(tenantId, token) {
  if (!tenantId || !token) return;
  try {
    const key = `${tenantId}_auth_token`;
    localStorage.setItem(key, token);
  } catch (e) {
    console.error('Failed to set token in localStorage:', e);
  }
}

export function clearToken(tenantId) {
  if (!tenantId) return;
  try {
    const key = `${tenantId}_auth_token`;
    localStorage.removeItem(key);
  } catch (e) {
    console.error('Failed to clear token from localStorage:', e);
  }
}
