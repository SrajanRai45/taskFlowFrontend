import { defineConfig, devices } from '@playwright/test';

/**
 * Default target is a local Vite dev server with mocked REST/WS.
 *
 * To run the mocked suite against a real deployment (verifies the deployed
 * JS bundle, e.g. the WebSocket envelope), set PLAYWRIGHT_BASE_URL:
 *
 *   PLAYWRIGHT_BASE_URL=https://your-app.vercel.app npm run test:e2e
 */
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5173';
const isRemoteTarget = Boolean(process.env.PLAYWRIGHT_BASE_URL);

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: isRemoteTarget
    ? undefined
    : {
        command: 'npm run dev',
        url: 'http://localhost:5173',
        reuseExistingServer: !process.env.CI,
      },
});
