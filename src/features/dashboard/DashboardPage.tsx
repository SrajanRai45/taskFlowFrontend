import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, DoorOpen, Plus, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatHumanDuration, formatLocalTime } from '../../lib/time';
import type { Task } from '../../types/domain';
import { CreateRoomModal } from '../rooms/CreateRoomModal';
import { createTask, deleteTask, getTasks, updateTask } from '../tasks/api';
import { EisenhowerMatrix } from '../tasks/EisenhowerMatrix';
import type { TaskFormValues } from '../tasks/TaskFormModal';
import { getTimerLogs, startTimer } from '../timers/api';
import { useActiveTimerStore } from '../timers/store';

const PERSONAL_TASKS_KEY = ['tasks', { room_id: null }] as const;

export function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setActiveTimer = useActiveTimerStore((s) => s.setActiveTimer);

  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [joinRoomId, setJoinRoomId] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: allTasks = [], isLoading: isTasksLoading } = useQuery({
    queryKey: PERSONAL_TASKS_KEY,
    queryFn: () => getTasks(),
  });

  const personalTasks = useMemo(
    () => allTasks.filter((task) => task.room_id === null),
    [allTasks],
  );

  const { data: timerLogs = [] } = useQuery({
    queryKey: ['timers', 'logs'],
    queryFn: () => getTimerLogs(),
  });

  const taskNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const task of allTasks) {
      map.set(task.id, task.name);
    }
    return map;
  }, [allTasks]);

  const createMutation = useMutation({
    mutationFn: (values: TaskFormValues) =>
      createTask({
        name: values.name,
        desc: values.desc,
        eisenhower_tag: values.eisenhower_tag,
        room_id: null,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      taskId,
      patch,
    }: {
      taskId: string;
      patch: Partial<TaskFormValues> & { is_completed?: boolean };
    }) => updateTask(taskId, patch),
    onMutate: async ({ taskId, patch }) => {
      await queryClient.cancelQueries({ queryKey: PERSONAL_TASKS_KEY });
      const previous = queryClient.getQueryData<Task[]>(PERSONAL_TASKS_KEY);
      queryClient.setQueryData<Task[]>(PERSONAL_TASKS_KEY, (old = []) =>
        old.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PERSONAL_TASKS_KEY, context.previous);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (taskId: string) => deleteTask(taskId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  async function handleStartTimer(task: Task) {
    setActionError(null);
    try {
      const log = await startTimer({ task_id: task.id, room_id: null });
      setActiveTimer(log, task.name);
      void queryClient.invalidateQueries({ queryKey: ['timers'] });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to start timer.');
    }
  }

  function handleJoinRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = joinRoomId.trim();
    if (!trimmed) return;
    const match = trimmed.match(/rooms\/([0-9a-f-]+)/i);
    const extractedId = match ? match[1] : trimmed;
    navigate(`/rooms/${encodeURIComponent(extractedId)}`);
  }

  const recentCompletedLogs = useMemo(
    () => timerLogs.filter((l) => l.ended_at !== null).slice(0, 6),
    [timerLogs],
  );

  const openTaskCount = useMemo(
    () => personalTasks.filter((t) => !t.is_completed).length,
    [personalTasks],
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5 rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-6 shadow-editorial lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8E8577]">
            Daily Atelier · {openTaskCount} open {openTaskCount === 1 ? 'task' : 'tasks'}
          </p>
          <h1 className="mt-1 font-editorial text-4xl tracking-tight text-[#171512]">
            Personal Workspace
          </h1>
          <p className="mt-1.5 text-sm text-[#665F54]">
            Prioritize tasks across the Eisenhower Matrix and start focused study sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleJoinRoom} className="flex items-center gap-2">
            <input
              type="text"
              value={joinRoomId}
              onChange={(e) => setJoinRoomId(e.target.value)}
              placeholder="Paste room ID or invite link"
              aria-label="Room ID to join"
              className="w-56 rounded-full border border-[#D8CFC0] bg-white px-4 py-2 text-xs text-[#171512] placeholder-[#9A9183] focus:border-[#171512] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!joinRoomId.trim()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CFC0] bg-white px-4 py-2 text-xs font-semibold text-[#171512] hover:border-[#171512] disabled:opacity-45 transition-colors cursor-pointer"
            >
              <DoorOpen className="h-3.5 w-3.5" />
              Join Room
            </button>
          </form>

          <button
            type="button"
            onClick={() => setCreateRoomOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C84B31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B13D25] transition-colors cursor-pointer"
          >
            <Users className="h-3.5 w-3.5" />
            <Plus className="h-3 w-3 -ml-1" />
            Create Room
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-[#E7BDB5] bg-[#FDF1EE] px-4 py-2.5 text-sm text-[#9B2F1D]"
        >
          {actionError}
        </div>
      )}

      <EisenhowerMatrix
        tasks={personalTasks}
        isLoading={isTasksLoading}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onCreateTask={async (values) => {
          await createMutation.mutateAsync(values);
        }}
        onUpdateTask={async (taskId, patch) => {
          await updateMutation.mutateAsync({ taskId, patch });
        }}
        onDeleteTask={async (task) => {
          await deleteMutation.mutateAsync(task.id);
        }}
        onStartTimer={handleStartTimer}
      />

      <section
        aria-label="Recent Focus Sessions"
        className="rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-6 shadow-editorial"
      >
        <div className="flex items-center justify-between border-b border-[#EAE3D5] pb-3.5 mb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#C84B31]" />
            <h2 className="font-editorial text-2xl text-[#171512]">Recent Focus Sessions</h2>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-[#8E8577]">
            Session Ledger
          </span>
        </div>

        {recentCompletedLogs.length === 0 ? (
          <p className="text-sm text-[#7A7265]">
            No completed focus sessions yet. Click <strong>Start Focus</strong> on any task to
            begin.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentCompletedLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-xl border border-[#E6DFD3] bg-white px-4 py-3"
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate text-xs font-semibold text-[#171512]">
                    {taskNameById.get(log.task_id) ?? `Task ${log.task_id.slice(0, 8)}`}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#7A7265]">
                    Started {formatLocalTime(log.started_at)}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-[#DFD7C8] bg-[#F4EFE6] px-2.5 py-1 font-mono text-xs font-semibold text-[#171512]">
                  {formatHumanDuration(log.duration_seconds)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <CreateRoomModal open={createRoomOpen} onOpenChange={setCreateRoomOpen} />
    </div>
  );
}
