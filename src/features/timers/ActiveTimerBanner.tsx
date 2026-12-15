import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Square, Timer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { computeElapsedSeconds, formatDurationHHMMSS, formatHumanDuration } from '../../lib/time';
import type { TimerLog } from '../../types/domain';
import { stopTimer } from './api';
import { useActiveTimerStore } from './store';

interface RunningTimerBarProps {
  activeLog: TimerLog;
  activeTaskName: string | null;
  onStopped: (stoppedLog: TimerLog) => void;
}

function RunningTimerBar({ activeLog, activeTaskName, onStopped }: RunningTimerBarProps) {
  const queryClient = useQueryClient();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isStopping, setIsStopping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const intervalId = globalThis.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => globalThis.clearInterval(intervalId);
  }, []);

  const elapsedSeconds = computeElapsedSeconds(activeLog.started_at, nowMs);

  async function handleStop() {
    if (isStopping) return;
    setIsStopping(true);
    setError(null);
    try {
      const stopped = await stopTimer(activeLog.id);
      queryClient.setQueryData<TimerLog[]>(['timers', 'logs'], (old) =>
        old ? old.map((log) => (log.id === stopped.id ? stopped : log)) : [stopped],
      );
      onStopped(stopped);
      await queryClient.invalidateQueries({ queryKey: ['timers'] });
    } catch {
      setError('Failed to stop timer. Please try again.');
    } finally {
      setIsStopping(false);
    }
  }

  return (
    <div
      data-testid="active-timer-banner"
      className="border-t border-white/10 bg-[#171512] text-[#FCFBF8] px-4 py-2.5"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5B869]/40 bg-[#E5B869]/15 text-[#E5B869] shrink-0">
            <Timer className="h-4 w-4 animate-pulse" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E5B869]">
                Active Focus
              </span>
              {activeLog.room_id && (
                <Link
                  to={`/rooms/${activeLog.room_id}`}
                  className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-[#F4EFE6] hover:bg-white/20"
                >
                  Room Session
                </Link>
              )}
            </div>
            <p className="truncate text-sm font-medium text-[#FCFBF8]">
              {activeTaskName ?? `Task ${activeLog.task_id.slice(0, 8)}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {error && <span className="text-xs text-[#F29C89]">{error}</span>}
          <span
            data-testid="active-timer-clock"
            className="font-mono text-lg font-semibold tracking-wider text-[#FCFBF8] tabular-nums"
          >
            {formatDurationHHMMSS(elapsedSeconds)}
          </span>
          <button
            type="button"
            onClick={handleStop}
            disabled={isStopping}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C84B31] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B13D25] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Square className="h-3 w-3 fill-current" />
            {isStopping ? 'Stopping...' : 'Stop Focus'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ActiveTimerBanner() {
  const activeLog = useActiveTimerStore((s) => s.activeLog);
  const activeTaskName = useActiveTimerStore((s) => s.activeTaskName);
  const lastCompletedLog = useActiveTimerStore((s) => s.lastCompletedLog);
  const completeActiveTimer = useActiveTimerStore((s) => s.completeActiveTimer);

  if (!activeLog || activeLog.ended_at !== null) {
    if (!lastCompletedLog) return null;
    return (
      <div
        role="status"
        className="border-t border-[#C4DEC9] bg-[#EEF6F0] px-4 py-2 text-xs text-[#245C3B]"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>
            Focus session saved:{' '}
            <strong className="font-mono">
              {formatHumanDuration(lastCompletedLog.duration_seconds)}
            </strong>
          </span>
        </div>
      </div>
    );
  }

  return (
    <RunningTimerBar
      key={activeLog.id}
      activeLog={activeLog}
      activeTaskName={activeTaskName}
      onStopped={completeActiveTimer}
    />
  );
}
