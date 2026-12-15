import { expect, test } from '@playwright/test';

/**
 * Live smoke test — runs against a real deployment and the real TaskFlow
 * backend (Render cold starts can take up to ~50s, hence the long timeouts).
 *
 * It intentionally creates a throwaway account and room.
 */
test('deployment smoke: room chat and task render over the real WebSocket', async ({ page }) => {
  const stamp = `${Date.now().toString(36)}${Math.floor(Math.random() * 1_000)}`;
  const username = `smoke${stamp}`;
  const password = 'password123';

  const roomFrames: string[] = [];
  page.on('websocket', (ws) => {
    if (!ws.url().includes('/ws/rooms/')) return;
    ws.on('framesent', (frame) => roomFrames.push(String(frame.payload)));
  });

  // 1. Register (auto-logs in) and land on the dashboard.
  await page.goto('/register');
  await page.locator('#register-username').fill(username);
  await page.locator('#register-email').fill(`${username}@example.com`);
  await page.locator('#register-password').fill(password);
  await page.getByRole('button', { name: /create account/i }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 90_000 });

  // 2. Create a room and wait for the WebSocket handshake.
  await page.getByRole('button', { name: /create room/i }).click();
  await page.locator('#room-name').fill(`Smoke Room ${stamp}`);
  await page.getByRole('button', { name: /create & copy invite/i }).click();
  await expect(page).toHaveURL(/\/rooms\//, { timeout: 90_000 });
  await expect(page.getByTestId('ws-connection-status')).toContainText('Connected', {
    timeout: 90_000,
  });

  // 3. Chat round-trip.
  const message = `smoke hello ${stamp}`;
  const chatInput = page.getByLabel('Chat message');
  await expect(chatInput).toBeEnabled({ timeout: 90_000 });
  await chatInput.fill(message);
  await chatInput.press('Enter');
  await expect(page.getByTestId('chat-message-feed')).toContainText(message);

  // 4. Task create round-trip.
  const taskName = `smoke task ${stamp}`;
  await page.getByRole('button', { name: 'New Task' }).click();
  await page.getByLabel('Task Name').fill(taskName);
  await page.getByRole('button', { name: 'Create Task' }).click();
  await expect(page.getByTestId('quadrant-DO_FIRST')).toContainText(taskName);

  // 5. Regression guard: outbound frames must use `{ action, data }`.
  const chatFrame = roomFrames.find((frame) => frame.includes('"chat.send"'));
  expect(chatFrame, 'expected a chat.send frame on the room WebSocket').toBeTruthy();
  expect(chatFrame).toContain('"data"');
  expect(chatFrame).not.toContain('"payload"');
});
