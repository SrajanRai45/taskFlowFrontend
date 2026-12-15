const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL;
const rawWsBaseUrl = import.meta.env.VITE_WS_BASE_URL;

export const env = {
  apiBaseUrl: (rawApiBaseUrl ?? 'https://taskflowbackend-ocoo.onrender.com').replace(/\/+$/, ''),
  wsBaseUrl: (rawWsBaseUrl ?? 'wss://taskflowbackend-ocoo.onrender.com').replace(/\/+$/, ''),
} as const;
