import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const DEFAULT_API_TARGET = 'https://taskflowbackend-ocoo.onrender.com';
const DEFAULT_WS_TARGET = 'wss://taskflowbackend-ocoo.onrender.com';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const directApiBase = env.VITE_API_BASE_URL?.startsWith('http')
    ? env.VITE_API_BASE_URL
    : undefined;
  const directWsBase = env.VITE_WS_BASE_URL?.startsWith('ws') ? env.VITE_WS_BASE_URL : undefined;

  const apiTarget = env.VITE_PROXY_API_TARGET || directApiBase || DEFAULT_API_TARGET;
  const wsTarget = env.VITE_PROXY_WS_TARGET || directWsBase || DEFAULT_WS_TARGET;

  const proxy = {
    '/api': {
      target: apiTarget,
      changeOrigin: true,
      secure: true,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
    '/ws': {
      target: wsTarget,
      ws: true,
      changeOrigin: true,
      secure: true,
    },
  };

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy,
    },
    preview: {
      proxy,
    },
  };
});
