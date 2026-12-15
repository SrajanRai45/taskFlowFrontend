import { create } from 'zustand';
import type { TimerLog } from '../../types/domain';

interface ActiveTimerState {
  activeLog: TimerLog | null;
  activeTaskName: string | null;
  lastCompletedLog: TimerLog | null;
  setActiveTimer: (log: TimerLog, taskName?: string | null) => void;
  setActiveTaskName: (taskName: string) => void;
  completeActiveTimer: (stoppedLog: TimerLog) => void;
  clearActiveTimer: () => void;
}

export const useActiveTimerStore = create<ActiveTimerState>((set) => ({
  activeLog: null,
  activeTaskName: null,
  lastCompletedLog: null,
  setActiveTimer: (log, taskName) =>
    set((state) => ({
      activeLog: log.ended_at === null ? log : null,
      activeTaskName: taskName !== undefined ? taskName : state.activeTaskName,
      lastCompletedLog: null,
    })),
  setActiveTaskName: (taskName) => set({ activeTaskName: taskName }),
  completeActiveTimer: (stoppedLog) =>
    set({
      activeLog: null,
      activeTaskName: null,
      lastCompletedLog: stoppedLog,
    }),
  clearActiveTimer: () =>
    set({
      activeLog: null,
      activeTaskName: null,
      lastCompletedLog: null,
    }),
}));
