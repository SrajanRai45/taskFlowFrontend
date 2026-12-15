# TaskFlow Frontend

A modular React 19 + TypeScript SPA for the TaskFlow study workspace: personal Eisenhower matrices, focus timers, collaborative rooms with live chat (WebSocket), and focus analytics.

## Local Development

```bash
npm install
npm run dev
```

The Vite dev server proxies `/api` and `/ws` to the TaskFlow backend (defaults to `https://taskflowbackend-ocoo.onrender.com`) to avoid CORS issues with the Render-hosted backend.

Copy `.env.example` to `.env` if you need to override proxy targets or backend URLs  .

## Quality Checks

```bash
npm run lint
npm test
npm run test:e2e
npm run build
```

## Deploying to Vercel

This repository is preconfigured for Vercel via `vercel.json`:

- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **SPA deep links:** all non-API routes rewrite to `/index.html`
- **REST proxy:** `/api/:path*` is proxied to `https://taskflowbackend-ocoo.onrender.com/:path*`, so the browser only talks to the Vercel origin (the backend does not currently return CORS headers)
- **Caching & security headers:** hashed assets are cached immutably; baseline security headers are applied

### Deploy via Dashboard

1. Import the repository in Vercel.
2. Keep the detected Vite settings (or verify Build Command `npm run build`, Output Directory `dist`).
3. Deploy. No environment variables are required for the default backend.

### Deploy via CLI

```bash
npx vercel --prod
```

### Optional Environment Variables

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `VITE_WS_BASE_URL` | `wss://taskflowbackend-ocoo.onrender.com` | WebSocket backend origin. Vercel rewrites do not proxy WebSocket upgrades to external origins, so the browser connects to this host directly. |
| `VITE_API_BASE_URL` | `/api` | Override REST base URL. Only set this to an absolute backend URL if that backend enables CORS for your deployment origin. |
| `VITE_PROXY_API_TARGET` | Render backend | Local Vite dev/preview proxy target for `/api` only. |
| `VITE_PROXY_WS_TARGET` | Render backend | Local Vite dev/preview WebSocket proxy target for `/ws` only. |

If you point the frontend at a different backend, also update the `/api` rewrite destination in `vercel.json`.
