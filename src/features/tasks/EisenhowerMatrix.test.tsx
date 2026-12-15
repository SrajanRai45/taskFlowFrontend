import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '../../types/domain';
import { useActiveTimerStore } from '../timers/store';
import { EisenhowerMatrix } from './EisenhowerMatrix';

const sampleTasks: Task[] = [
  {
    id: 't1',
    user_id: 'u1',
    room_id: null,
    name: 'Finish OS lab',
    desc: 'Page table implementation',
    eisenhower_tag: 'DO_FIRST',
    is_completed: false,
    created_at: '2026-12-15T10:00:00Z',
  },
  {
    id: 't2',
    user_id: 'u1',
    room_id: null,
    name: 'Plan next week',
    desc: null,
    eisenhower_tag: 'SCHEDULE',
    is_completed: true,
    created_at: '2026-12-15T10:05:00Z',
  },
];

describe('EisenhowerMatrix', () => {
  beforeEach(() => {
    useActiveTimerStore.getState().clearActiveTimer();
  });

  it('places tasks in their respective quadrants and toggles completion', async () => {
    const user = userEvent.setup();
    const onUpdateTask = vi.fn();

    render(
      <EisenhowerMatrix
        tasks={sampleTasks}
        onCreateTask={vi.fn()}
        onUpdateTask={onUpdateTask}
        onDeleteTask={vi.fn()}
        onStartTimer={vi.fn()}
      />,
    );

    const doFirst = screen.getByTestId('quadrant-DO_FIRST');
    expect(within(doFirst).getByText('Finish OS lab')).toBeInTheDocument();

    const schedule = screen.getByTestId('quadrant-SCHEDULE');
    expect(within(schedule).getByText('Plan next week')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /Finish OS lab/i }));
    expect(onUpdateTask).toHaveBeenCalledWith('t1', { is_completed: true });
  });

  it('prevents starting a second concurrent timer when one is active', async () => {
    const user = userEvent.setup();
    const onStartTimer = vi.fn();

    useActiveTimerStore.getState().setActiveTimer(
      {
        id: 'timer-1',
        user_id: 'u1',
        task_id: 't2',
        room_id: null,
        started_at: '2026-12-15T10:00:00Z',
        ended_at: null,
        duration_seconds: 0,
      },
      'Plan next week',
    );

    render(
      <EisenhowerMatrix
        tasks={sampleTasks}
        onCreateTask={vi.fn()}
        onUpdateTask={vi.fn()}
        onStartTimer={onStartTimer}
      />,
    );

    const doFirst = screen.getByTestId('quadrant-DO_FIRST');
    await user.click(within(doFirst).getByRole('button', { name: /Start Focus/i }));

    expect(onStartTimer).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/already running/i);
  });
});
