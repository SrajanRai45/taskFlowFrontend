import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { formatHumanDuration } from '../../lib/time';
import type { EisenhowerTag, ReportType } from '../../types/domain';
import { QUADRANT_BY_TAG } from '../tasks/constants';
import { getUserReports } from './api';
import { EisenhowerChart } from './EisenhowerChart';

export function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>('DAILY');

  const { data: reports = [], isLoading, isError, error } = useQuery({
    queryKey: ['reports', reportType],
    queryFn: () => getUserReports(reportType),
  });

  const summary = useMemo(() => {
    let totalFocusSeconds = 0;
    let totalTasksCompleted = 0;
    const aggregatedBreakdown: Partial<Record<EisenhowerTag, number>> = {};

    for (const report of reports) {
      totalFocusSeconds += report.total_focus_seconds;
      totalTasksCompleted += report.tasks_completed;
      for (const [tag, count] of Object.entries(report.eisenhower_breakdown)) {
        const typedTag = tag as EisenhowerTag;
        if (typeof count === 'number') {
          aggregatedBreakdown[typedTag] = (aggregatedBreakdown[typedTag] ?? 0) + count;
        }
      }
    }

    let topTag: EisenhowerTag | null = null;
    let topCount = -1;
    for (const [tag, count] of Object.entries(aggregatedBreakdown)) {
      if (typeof count === 'number' && count > topCount) {
        topCount = count;
        topTag = tag as EisenhowerTag;
      }
    }

    return {
      totalFocusSeconds,
      totalTasksCompleted,
      aggregatedBreakdown,
      topQuadrantLabel: topTag && topCount > 0 ? QUADRANT_BY_TAG[topTag].title : '—',
    };
  }, [reports]);

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-5 rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-6 shadow-editorial lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8E8577]">
            Atelier Ledger · Focus Analytics
          </p>
          <h1 className="mt-1 font-editorial text-4xl tracking-tight text-[#171512]">
            Performance Reports
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-[#665F54]">
            Review daily and weekly focus time totals, completed tasks, and priority distribution.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Report frequency"
          className="inline-flex self-start rounded-full border border-[#DFD7C8] bg-white p-1 lg:self-auto"
        >
          {(['DAILY', 'WEEKLY'] as const).map((type) => (
            <button
              key={type}
              type="button"
              role="tab"
              aria-selected={reportType === type}
              onClick={() => setReportType(type)}
              className={`rounded-full px-4 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest transition-colors cursor-pointer ${
                reportType === type
                  ? 'bg-[#171512] text-[#FCFBF8]'
                  : 'text-[#6D665B] hover:text-[#171512]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {isError && (
        <div
          role="alert"
          className="rounded-xl border border-[#E7BDB5] bg-[#FDF1EE] px-4 py-3 text-sm text-[#9B2F1D]"
        >
          {error instanceof Error ? error.message : 'Unable to load reports.'}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5]/70"
            />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div
          data-testid="reports-empty-state"
          className="rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-12 text-center shadow-editorial"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E5CFA4] bg-[#FBF4E4] text-[#B87314]">
            <BarChart3 className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-editorial text-2xl text-[#171512]">
            No {reportType.toLowerCase()} reports generated yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#665F54]">
            Daily and weekly snapshots are generated asynchronously by scheduled background jobs.
            Complete tasks and focus sessions, and check back after the next scheduled summary run.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="relative overflow-hidden rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-5 shadow-editorial">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#C84B31]" />
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8E8577]">
                  Total Focus Time
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FBF3F0] text-[#C84B31]">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <p
                data-testid="kpi-total-focus"
                className="mt-3 font-editorial text-3xl tracking-tight text-[#171512]"
              >
                {formatHumanDuration(summary.totalFocusSeconds)}
              </p>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-5 shadow-editorial">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#2E6B47]" />
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8E8577]">
                  Tasks Completed
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF6F0] text-[#2E6B47]">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <p
                data-testid="kpi-tasks-completed"
                className="mt-3 font-editorial text-3xl tracking-tight text-[#171512]"
              >
                {summary.totalTasksCompleted}
              </p>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-5 shadow-editorial">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#B87314]" />
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8E8577]">
                  Top Focus Quadrant
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FBF4E4] text-[#B87314]">
                  <Sparkles className="h-4 w-4" />
                </span>
              </div>
              <p
                data-testid="kpi-top-quadrant"
                className="mt-3 font-editorial text-3xl tracking-tight text-[#171512]"
              >
                {summary.topQuadrantLabel}
              </p>
            </div>
          </div>

          <EisenhowerChart breakdown={summary.aggregatedBreakdown} reports={reports} />

          <div className="overflow-hidden rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] shadow-editorial">
            <div className="flex items-center justify-between border-b border-[#EAE3D5] px-5 py-4">
              <div>
                <h2 className="font-editorial text-2xl text-[#171512]">Reporting Periods</h2>
                <p className="text-xs text-[#7A7265]">Historical ledger of generated snapshots</p>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-widest text-[#8E8577]">
                {reports.length} {reports.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EAE3D5] bg-[#FAF7F1] font-mono text-[10px] uppercase tracking-widest text-[#8E8577]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Period</th>
                    <th className="px-5 py-3 font-semibold">Focus Time</th>
                    <th className="px-5 py-3 font-semibold">Tasks Completed</th>
                    <th className="px-5 py-3 font-semibold">Generated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE3D5] text-[#3A352E]">
                  {reports.map((report) => (
                    <tr key={report.id} className="transition-colors hover:bg-[#FAF7F1]">
                      <td className="px-5 py-3 font-mono text-xs text-[#171512]">
                        {report.period_start} → {report.period_end}
                      </td>
                      <td className="px-5 py-3 font-semibold text-[#C84B31]">
                        {formatHumanDuration(report.total_focus_seconds)}
                      </td>
                      <td className="px-5 py-3 font-mono">{report.tasks_completed}</td>
                      <td className="px-5 py-3 text-xs text-[#7A7265]">
                        {new Date(report.generated_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
