import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as reportsApi from './api';
import { ReportsPage } from './ReportsPage';

vi.mock('recharts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('recharts')>();
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => (
      <div style={{ width: 500, height: 260 }}>{children}</div>
    ),
  };
});

describe('ReportsPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders informative empty state when GET /reports returns []', async () => {
    vi.spyOn(reportsApi, 'getUserReports').mockResolvedValue([]);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ReportsPage />
      </QueryClientProvider>,
    );

    expect(await screen.findByTestId('reports-empty-state')).toBeInTheDocument();
    expect(screen.getByText(/No daily reports generated yet/i)).toBeInTheDocument();
  });

  it('renders KPIs and switches between DAILY and WEEKLY tabs', async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(reportsApi, 'getUserReports').mockImplementation(async (type) => {
      if (type === 'WEEKLY') {
        return [
          {
            id: 'r-w1',
            user_id: 'u1',
            report_type: 'WEEKLY',
            period_start: '2026-12-08',
            period_end: '2026-12-14',
            total_focus_seconds: 7200,
            tasks_completed: 9,
            eisenhower_breakdown: { SCHEDULE: 6, DO_FIRST: 3 },
            generated_at: '2026-12-15T00:00:00Z',
          },
        ];
      }
      return [
        {
          id: 'r-d1',
          user_id: 'u1',
          report_type: 'DAILY',
          period_start: '2026-12-14',
          period_end: '2026-12-14',
          total_focus_seconds: 1800,
          tasks_completed: 4,
          eisenhower_breakdown: { DO_FIRST: 3, DELEGATE: 1 },
          generated_at: '2026-12-15T00:00:00Z',
        },
      ];
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ReportsPage />
      </QueryClientProvider>,
    );

    expect(await screen.findByTestId('kpi-total-focus')).toHaveTextContent('30m');
    expect(screen.getByTestId('kpi-tasks-completed')).toHaveTextContent('4');
    expect(screen.getByTestId('kpi-top-quadrant')).toHaveTextContent('Do First');

    await user.click(screen.getByRole('tab', { name: 'WEEKLY' }));

    expect(await screen.findByTestId('kpi-total-focus')).toHaveTextContent('2h');
    expect(screen.getByTestId('kpi-tasks-completed')).toHaveTextContent('9');
    expect(screen.getByTestId('kpi-top-quadrant')).toHaveTextContent('Schedule');
    expect(spy).toHaveBeenCalledWith('WEEKLY');
  });
});
