import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveTimerBanner } from './ActiveTimerBanner';
import * as timerApi from './api';
import { useActiveTimerStore } from './store';

describe('ActiveTimerBanner', () => {
  beforeEach(() => {
    useActiveTimerStore.getState().clearActiveTimer();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('computes elapsed HH:MM:SS from started_at without drift', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T10:01:30Z'));

    useActiveTimerStore.getState().setActiveTimer(
      {
        id: 'timer-1',
        user_id: 'u1',
        task_id: 't1',
        room_id: null,
        started_at: '2026-12-15T10:00:00Z',
        ended_at: null,
        duration_seconds: 0,
      },
      'Deep Study',
    );

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ActiveTimerBanner />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('active-timer-clock')).toHaveTextContent('00:01:30');

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByTestId('active-timer-clock')).toHaveTextContent('00:01:35');
  });

  it('stops active timer via API and displays saved duration', async () => {
    const user = userEvent.setup();
    vi.spyOn(timerApi, 'stopTimer').mockResolvedValue({
      id: 'timer-1',
      user_id: 'u1',
      task_id: 't1',
      room_id: null,
      started_at: '2026-12-15T10:00:00Z',
      ended_at: '2026-12-15T10:02:05Z',
      duration_seconds: 125,
    });

    useActiveTimerStore.getState().setActiveTimer(
      {
        id: 'timer-1',
        user_id: 'u1',
        task_id: 't1',
        room_id: null,
        started_at: '2026-12-15T10:00:00Z',
        ended_at: null,
        duration_seconds: 0,
      },
      'Deep Study',
    );

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ActiveTimerBanner />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole('button', { name: /Stop Focus/i }));
    expect(await screen.findByRole('status')).toHaveTextContent('2m 5s');
    expect(useActiveTimerStore.getState().activeLog).toBeNull();
  });
});
