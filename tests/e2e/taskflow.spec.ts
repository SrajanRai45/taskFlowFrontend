import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';

function makeJwt(sub: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({ sub, exp: Math.floor(Date.now() / 1000) + 3600 }),
  ).toString('base64url');
  return `${header}.${payload}.sig`;
}

interface MockState {
  tasks: Array<{
    id: string;
    user_id: string;
    room_id: string | null;
    name: string;
    desc: string | null;
    eisenhower_tag: 'DO_FIRST' | 'SCHEDULE' | 'DELEGATE' | 'ELIMINATE';
    is_completed: boolean;
    created_at: string;
  }>;
  timerLogs: Array<{
    id: string;
    user_id: string;
    task_id: string;
    room_id: string | null;
    started_at: string;
    ended_at: string | null;
    duration_seconds: number;
  }>;
  chatLogs: Array<{
    id: string;
    room_id: string;
    user_id: string;
    message: string;
    created_at: string;
  }>;
}

async function setupApiMocks(page: Page, userId: string, state: MockState) {
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname.replace(/^\/api/, '');
    const method = req.method();

    if (pathname === '/auth/register' && method === 'POST') {
      const body = req.postDataJSON() as { username: string; email: string };
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          id: userId,
          username: body.username,
          email: body.email,
          created_at: new Date().toISOString(),
        }),
      });
    }

    if (pathname === '/auth/login' && method === 'POST') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: makeJwt(userId),
          token_type: 'bearer',
        }),
      });
    }

    if (pathname === '/tasks' && method === 'GET') {
      const roomId = url.searchParams.get('room_id');
      const filtered = roomId
        ? state.tasks.filter((t) => t.room_id === roomId)
        : state.tasks.filter((t) => t.room_id === null);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(filtered),
      });
    }

    if (pathname === '/tasks' && method === 'POST') {
      const body = req.postDataJSON() as {
        name: string;
        desc?: string | null;
        eisenhower_tag: 'DO_FIRST' | 'SCHEDULE' | 'DELEGATE' | 'ELIMINATE';
        room_id?: string | null;
      };
      const created = {
        id: `task-${state.tasks.length + 1}`,
        user_id: userId,
        room_id: body.room_id ?? null,
        name: body.name,
        desc: body.desc ?? null,
        eisenhower_tag: body.eisenhower_tag,
        is_completed: false,
        created_at: new Date().toISOString(),
      };
      state.tasks.push(created);
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(created),
      });
    }

    if (pathname.startsWith('/tasks/') && method === 'PATCH') {
      const taskId = pathname.split('/')[2];
      const patch = req.postDataJSON() as Record<string, unknown>;
      const idx = state.tasks.findIndex((t) => t.id === taskId);
      if (idx === -1) {
        return route.fulfill({ status: 404 });
      }
      state.tasks[idx] = { ...state.tasks[idx], ...patch };
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.tasks[idx]),
      });
    }

    if (pathname.startsWith('/tasks/') && method === 'DELETE') {
      const taskId = pathname.split('/')[2];
      state.tasks = state.tasks.filter((t) => t.id !== taskId);
      return route.fulfill({ status: 204 });
    }

    if (pathname === '/timers/logs' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.timerLogs),
      });
    }

    if (pathname === '/timers/start' && method === 'POST') {
      const body = req.postDataJSON() as { task_id: string; room_id?: string | null };
      const log = {
        id: `timer-${state.timerLogs.length + 1}`,
        user_id: userId,
        task_id: body.task_id,
        room_id: body.room_id ?? null,
        started_at: new Date(Date.now() - 3000).toISOString(),
        ended_at: null,
        duration_seconds: 0,
      };
      state.timerLogs.push(log);
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(log),
      });
    }

    if (pathname.match(/^\/timers\/[^/]+\/stop$/) && method === 'POST') {
      const timerId = pathname.split('/')[2];
      const idx = state.timerLogs.findIndex((l) => l.id === timerId);
      const stopped = {
        ...state.timerLogs[idx],
        ended_at: new Date().toISOString(),
        duration_seconds: 42,
      };
      state.timerLogs[idx] = stopped;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(stopped),
      });
    }

    if (pathname === '/rooms' && method === 'POST') {
      const body = req.postDataJSON() as { name: string };
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'room-1111-2222-3333-444444444444',
          name: body.name,
          owner_id: userId,
          is_active: true,
          created_at: new Date().toISOString(),
        }),
      });
    }

    if (pathname.match(/^\/rooms\/[^/]+\/chat$/) && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.chatLogs),
      });
    }

    if (pathname === '/reports' && method === 'GET') {
      const reportType = url.searchParams.get('report_type') ?? 'DAILY';
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: `rep-${reportType}`,
            user_id: userId,
            report_type: reportType,
            period_start: '2026-12-14',
            period_end: reportType === 'WEEKLY' ? '2026-12-20' : '2026-12-14',
            total_focus_seconds: reportType === 'WEEKLY' ? 5400 : 1800,
            tasks_completed: reportType === 'WEEKLY' ? 8 : 3,
            eisenhower_breakdown:
              reportType === 'WEEKLY'
                ? { SCHEDULE: 5, DO_FIRST: 3 }
                : { DO_FIRST: 2, DELEGATE: 1 },
            generated_at: '2026-12-15T00:00:00Z',
          },
        ]),
      });
    }

    return route.fulfill({ status: 404 });
  });
}

test.describe('TaskFlow E2E Suite', () => {
  test('1. Auth guard redirect, registration, login, and reload persistence', async ({ page }) => {
    const state: MockState = { tasks: [], timerLogs: [], chatLogs: [] };
    await setupApiMocks(page, '11111111-1111-1111-1111-111111111111', state);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);

    await page.getByRole('link', { name: 'Create one' }).click();
    await expect(page).toHaveURL(/\/register$/);

    await page.getByLabel('Username').fill('e2e_student');
    await page.getByLabel('Email').fill('e2e@university.edu');
    await page.getByLabel('Password').fill('strongpass123');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: 'Personal Workspace' })).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText('e2e_student')).toBeVisible();
  });

  test('2. Task CRUD across Eisenhower quadrants and completion toggle', async ({ page }) => {
    const userId = '11111111-1111-1111-1111-111111111111';
    const state: MockState = { tasks: [], timerLogs: [], chatLogs: [] };
    await setupApiMocks(page, userId, state);

    await page.goto('/login');
    await page.getByLabel('Username').fill('e2e_student');
    await page.getByLabel('Password').fill('strongpass123');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    const quadrants = [
      { tag: 'DO_FIRST', title: 'Do First', name: 'Urgent Exam Prep' },
      { tag: 'SCHEDULE', title: 'Schedule', name: 'Read Paper' },
      { tag: 'DELEGATE', title: 'Delegate', name: 'Reply Admin Email' },
      { tag: 'ELIMINATE', title: 'Eliminate', name: 'Sort Bookmarks' },
    ] as const;

    for (const q of quadrants) {
      await page.getByRole('button', { name: `Add task to ${q.title}` }).click();
      await page.getByLabel('Task Name').fill(q.name);
      await page.getByRole('button', { name: 'Create Task' }).click();
      await expect(page.getByTestId(`quadrant-${q.tag}`).getByText(q.name)).toBeVisible();
    }

    await page.getByRole('button', { name: 'Edit "Urgent Exam Prep"' }).click();
    await page.getByLabel(/Description/i).fill('Updated chapters 1-3');
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(
      page.getByTestId('quadrant-DO_FIRST').getByText('Updated chapters 1-3'),
    ).toBeVisible();

    await page.getByRole('checkbox', { name: /Urgent Exam Prep/i }).click();
    await expect(
      page.getByRole('checkbox', { name: /Urgent Exam Prep/i }),
    ).toHaveAttribute('aria-checked', 'true');

    await page.getByRole('button', { name: 'Delete "Sort Bookmarks"' }).click();
    await expect(page.getByText('Sort Bookmarks')).toHaveCount(0);
  });

  test('3. Focus timer lifecycle with persistent banner and saved duration', async ({ page }) => {
    const userId = '11111111-1111-1111-1111-111111111111';
    const state: MockState = {
      tasks: [
        {
          id: 'task-focus-1',
          user_id: userId,
          room_id: null,
          name: 'Solve Graph Problems',
          desc: null,
          eisenhower_tag: 'DO_FIRST',
          is_completed: false,
          created_at: new Date().toISOString(),
        },
      ],
      timerLogs: [],
      chatLogs: [],
    };
    await setupApiMocks(page, userId, state);

    await page.goto('/login');
    await page.getByLabel('Username').fill('e2e_student');
    await page.getByLabel('Password').fill('strongpass123');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await page.getByRole('button', { name: 'Start Focus' }).click();
    await expect(page.getByTestId('active-timer-banner')).toBeVisible();
    await expect(page.getByTestId('active-timer-clock')).toHaveText(/\d{2}:\d{2}:\d{2}/);

    await page.getByRole('button', { name: 'Stop Focus' }).click();
    await expect(page.getByText(/Focus session saved:/)).toContainText('42s');
  });

  test('4. Two-browser multi-user room sync over WebSocket', async ({ browser }) => {
    const roomId = 'room-1111-2222-3333-444444444444';
    const userA = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    const userB = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
    const sharedState: MockState = { tasks: [], timerLogs: [], chatLogs: [] };

    const sockets = new Set<{ ws: WebSocketRoute; userId: string }>();

    const contextA = await browser.newContext();
    const contextB = await browser.newContext();
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    await setupApiMocks(pageA, userA, sharedState);
    await setupApiMocks(pageB, userB, sharedState);

    const attachWsMock = async (page: Page, uid: string) => {
      await page.routeWebSocket(`**/ws/rooms/${roomId}*`, (ws) => {
        const entry = { ws, userId: uid };
        sockets.add(entry);

        ws.onMessage((raw) => {
          const msg = JSON.parse(String(raw)) as {
            action: string;
            data: Record<string, unknown>;
          };
          let broadcast: unknown = null;

          if (msg.action === 'task.create') {
            const task = {
              id: `room-task-${sharedState.tasks.length + 1}`,
              user_id: uid,
              room_id: roomId,
              name: String(msg.data.name),
              desc: (msg.data.desc as string | null) ?? null,
              eisenhower_tag: msg.data.eisenhower_tag as MockState['tasks'][number]['eisenhower_tag'],
              is_completed: false,
              created_at: new Date().toISOString(),
            };
            sharedState.tasks.push(task);
            broadcast = { action: 'task.create', data: task };
          } else if (msg.action === 'task.update') {
            const taskId = String(msg.data.task_id);
            const idx = sharedState.tasks.findIndex((t) => t.id === taskId);
            if (idx !== -1) {
              sharedState.tasks[idx] = { ...sharedState.tasks[idx], ...msg.data, id: taskId };
              broadcast = { action: 'task.update', data: sharedState.tasks[idx] };
            }
          } else if (msg.action === 'timer.start') {
            const log = {
              id: `room-timer-${sharedState.timerLogs.length + 1}`,
              user_id: uid,
              task_id: String(msg.data.task_id),
              room_id: roomId,
              started_at: new Date().toISOString(),
              ended_at: null,
              duration_seconds: 0,
            };
            sharedState.timerLogs.push(log);
            broadcast = { action: 'timer.start', data: log };
          } else if (msg.action === 'timer.stop') {
            const timerId = String(msg.data.timer_id);
            const idx = sharedState.timerLogs.findIndex((l) => l.id === timerId);
            if (idx !== -1) {
              sharedState.timerLogs[idx] = {
                ...sharedState.timerLogs[idx],
                ended_at: new Date().toISOString(),
                duration_seconds: 5,
              };
              broadcast = { action: 'timer.stop', data: sharedState.timerLogs[idx] };
            }
          } else if (msg.action === 'chat.send') {
            const chat = {
              id: `chat-${sharedState.chatLogs.length + 1}`,
              room_id: roomId,
              user_id: uid,
              message: String(msg.data.message),
              created_at: new Date().toISOString(),
            };
            sharedState.chatLogs.push(chat);
            broadcast = { action: 'chat.send', data: chat };
          }

          if (broadcast) {
            const serialized = JSON.stringify(broadcast);
            for (const client of sockets) {
              client.ws.send(serialized);
            }
          }
        });

        ws.onClose(() => {
          sockets.delete(entry);
        });
      });
    };

    await attachWsMock(pageA, userA);
    await attachWsMock(pageB, userB);

    for (const [page, uname] of [
      [pageA, 'peer_alpha'],
      [pageB, 'peer_beta'],
    ] as const) {
      await page.goto('/login');
      await page.getByLabel('Username').fill(uname);
      await page.getByLabel('Password').fill('strongpass123');
      await page.getByRole('button', { name: 'Sign in' }).click();
      await page.goto(`/rooms/${roomId}`);
      await expect(page.getByTestId('ws-connection-status')).toHaveText('Connected');
    }

    await pageA.getByLabel('Chat message').fill('Ready for Pomodoro round 1!');
    await pageA.getByRole('button', { name: 'Send message' }).click();
    await expect(pageB.getByTestId('chat-message-feed')).toContainText('Ready for Pomodoro round 1!');

    await pageA.getByRole('button', { name: 'Add task to Do First' }).click();
    await pageA.getByLabel('Task Name').fill('Shared Lab Review');
    await pageA.getByRole('button', { name: 'Create Task' }).click();
    await expect(pageB.getByText('Shared Lab Review')).toBeVisible();

    await pageA.getByRole('button', { name: 'Start Focus' }).click();
    await expect(pageB.getByTestId('active-peers-indicator')).toContainText('1 focusing');

    await contextA.close();
    await contextB.close();
  });

  test('5. Reports visualization for DAILY and WEEKLY tabs', async ({ page }) => {
    const userId = '11111111-1111-1111-1111-111111111111';
    const state: MockState = { tasks: [], timerLogs: [], chatLogs: [] };
    await setupApiMocks(page, userId, state);

    await page.goto('/login');
    await page.getByLabel('Username').fill('e2e_student');
    await page.getByLabel('Password').fill('strongpass123');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await page.getByRole('link', { name: 'Reports' }).click();
    await expect(page).toHaveURL(/\/reports$/);
    await expect(page.getByTestId('kpi-total-focus')).toHaveText('30m');
    await expect(page.getByTestId('kpi-tasks-completed')).toHaveText('3');

    await page.getByRole('tab', { name: 'WEEKLY' }).click();
    await expect(page.getByTestId('kpi-total-focus')).toHaveText('1h 30m');
    await expect(page.getByTestId('kpi-tasks-completed')).toHaveText('8');
    await expect(page.getByTestId('kpi-top-quadrant')).toHaveText('Schedule');
  });
});
