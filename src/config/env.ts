const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const rawWsBaseUrl = import.meta.env.VITE_WS_BASE_URL?.trim();
const useDevProxy = import.meta.env.DEV && import.meta.env.VITE_DISABLE_DEV_PROXY !== 'true';

const DEFAULT_API_BASE_URL = 'https://taskflowbackend-ocoo.onrender.com';
const DEFAULT_WS_BASE_URL = 'wss://taskflowbackend-ocoo.onrender.com';

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/+$/, '');
}

function getDevWsBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location.host) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}`;
  }
  return 'ws://localhost:5173';
}

const productionApiBaseUrl =
  (rawApiBaseUrl ? normalizeBaseUrl(rawApiBaseUrl) : '') ||
  (import.meta.env.DEV ? DEFAULT_API_BASE_URL : '/api');

const productionWsBaseUrl =
  (rawWsBaseUrl ? normalizeBaseUrl(rawWsBaseUrl) : '') || DEFAULT_WS_BASE_URL;

export const env = {
  apiBaseUrl: useDevProxy ? '/api' : productionApiBaseUrl,
  wsBaseUrl: useDevProxy ? getDevWsBaseUrl() : productionWsBaseUrl,
} as const;
