import { defineConfig, devices } from '@playwright/test';

/**
 * Live deployment smoke test: NO REST/WS mocks. Registers a throwaway account
 * on the real backend, opens a room, sends a chat message and creates a task
 * over the real WebSocket, then asserts both render and that outbound frames
 * use the backend's `{ action, data }` envelope.
 *
 * Run with:
 *   PLAYWRIGHT_BASE_URL=https://your-app.vercel.app npm run test:smoke
 */
const baseURL = process.env.PLAYWRIGHT_BASE_URL;

if (!baseURL) {
  throw new Error(
    'PLAYWRIGHT_BASE_URL is required for the live smoke test, e.g. ' +
      'PLAYWRIGHT_BASE_URL=https://your-app.vercel.app npm run test:smoke',
  );
}

export default defineConfig({
  testDir: './tests/smoke',
  fullyParallel: false,
  workers: 1,
  retries: 1,
  timeout: 180_000,
  expect: { timeout: 25_000 },
  reporter: [['list']],
  use: {
    baseURL,
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
