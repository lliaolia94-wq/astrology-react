/**
 * Базовый URL API для фронтенда.
 * VITE_API_BASE_URL может быть задан как origin (http://localhost:8000) —
 * тогда автоматически добавляется /api/v1.
 */
export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL;
  if (!raw || !String(raw).trim()) {
    return '/api/v1';
  }

  const trimmed = String(raw).trim().replace(/\/+$/, '');

  if (trimmed.startsWith('/')) {
    if (trimmed === '/api') {
      return '/api/v1';
    }
    if (trimmed.endsWith('/api/v1') || trimmed.includes('/api/v1/')) {
      return trimmed;
    }
    return `${trimmed}/api/v1`.replace(/\/{2,}/g, '/');
  }

  try {
    const url = new URL(trimmed.includes('://') ? trimmed : `http://${trimmed}`);
    const path = url.pathname.replace(/\/+$/, '');
    if (path === '/api' || (path && !path.endsWith('/api/v1') && !path.includes('/api/v1/'))) {
      url.pathname = `${path}/api/v1`.replace(/\/{2,}/g, '/');
    } else if (!path) {
      url.pathname = '/api/v1';
    }
    return url.toString().replace(/\/+$/, '');
  } catch {
    return '/api/v1';
  }
}

export const API_BASE_URL = getApiBaseUrl();
