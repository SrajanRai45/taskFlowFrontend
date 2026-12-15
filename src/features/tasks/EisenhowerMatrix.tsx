import { useMemo, useState } from 'react';
import { AlertCircle, Plus } from 'lucide-react';
import type { EisenhowerTag, Task } from '../../types/domain';
import { useActiveTimerStore } from '../timers/store';
import { EISENHOWER_QUADRANTS } from './constants';
import { TaskCard } from './TaskCard';
import { TaskFormModal, type TaskFormValues } from './TaskFormModal';

type CompletionFilter = 'all' | 'active' | 'completed';

interface EisenhowerMatrixProps {
  tasks: Task[];
  isLoading?: boolean;
  isSubmitting?: boolean;
  onCreateTask: (values: TaskFormValues) => Promise<void> | void;
  onUpdateTask: (
    taskId: string,
    patch: Partial<TaskFormValues> & { is_completed?: boolean },
  ) => Promise<void> | void;
  onDeleteTask?: (task: Task) => Promise<void> | void;
  onStartTimer: (task: Task) => Promise<void> | void;
}

export function EisenhowerMatrix({
  tasks,
  isLoading = false,
  isSubmitting = false,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onStartTimer,
}: EisenhowerMatrixProps) {
  const activeLog = useActiveTimerStore((s) => s.activeLog);

  const [filter, setFilter] = useState<CompletionFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultTag, setDefaultTag] = useState<EisenhowerTag>('DO_FIRST');
  const [timerWarning, setTimerWarning] = useState<string | null>(null);

  const filteredTasks = useMemo(() => {
    if (filter === 'active') return tasks.filter((t) => !t.is_completed);
    if (filter === 'completed') return tasks.filter((t) => t.is_completed);
    return tasks;
  }, [tasks, filter]);

  const tasksByQuadrant = useMemo(() => {
    const grouped: Record<EisenhowerTag, Task[]> = {
      DO_FIRST: [],
      SCHEDULE: [],
      DELEGATE: [],
      ELIMINATE: [],
    };
    for (const task of filteredTasks) {
      grouped[task.eisenhower_tag].push(task);
    }
    return grouped;
  }, [filteredTasks]);

  function openCreateModal(tag: EisenhowerTag) {
    setEditingTask(null);
    setDefaultTag(tag);
    setModalOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTask(task);
    setDefaultTag(task.eisenhower_tag);
    setModalOpen(true);
  }

  async function handleModalSubmit(values: TaskFormValues) {
    if (editingTask) {
      await onUpdateTask(editingTask.id, values);
    } else {
      await onCreateTask(values);
    }
  }

  async function handleStartFocus(task: Task) {
    if (activeLog && activeLog.ended_at === null) {
      setTimerWarning(
        'A focus session is already running. Please stop your active timer before starting another task.',
      );
      return;
    }
    setTimerWarning(null);
    await onStartTimer(task);
  }

  return (
    <section aria-label="Eisenhower Task Matrix" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[#DFD7C8] bg-[#FCFAF5] p-1">
          {(['all', 'active', 'completed'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                filter === option
                  ? 'bg-[#171512] text-[#FCFBF8]'
                  : 'text-[#6D665B] hover:text-[#171512]'
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => openCreateModal('DO_FIRST')}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#171512] px-4 py-2 text-xs font-semibold text-[#FCFBF8] hover:bg-[#C84B31] transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          New Task
        </button>
      </div>

      {timerWarning && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#E5CFA4] bg-[#FBF4E4] px-4 py-2.5 text-sm text-[#82560C]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{timerWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setTimerWarning(null)}
            className="text-xs font-semibold underline hover:text-[#171512] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {EISENHOWER_QUADRANTS.map((quadrant) => (
            <div
              key={quadrant.tag}
              className="h-60 animate-pulse rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5]/70"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {EISENHOWER_QUADRANTS.map((quadrant) => {
            const quadrantTasks = tasksByQuadrant[quadrant.tag];
            return (
              <div
                key={quadrant.tag}
                data-testid={`quadrant-${quadrant.tag}`}
                className={`flex flex-col rounded-2xl border ${quadrant.borderClass} bg-[#FCFAF5] shadow-editorial overflow-hidden`}
              >
                <div className={`h-1 w-full ${quadrant.topRuleClass}`} />
                <div
                  className={`flex items-center justify-between border-b border-[#EAE3D5] px-4 py-3.5 ${quadrant.headerBgClass}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-editorial text-xl leading-none text-[#5C564C]">
                      {quadrant.numeral}
                    </span>
                    <div className="h-5 w-px bg-[#DFD7C8]" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${quadrant.dotClass}`} />
                        <h3 className="text-sm font-semibold text-[#171512]">{quadrant.title}</h3>
                      </div>
                      <p className="text-[11px] text-[#7A7265]">{quadrant.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-[#DFD7C8] bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#5C564C]">
                      {quadrantTasks.length}
                    </span>
                    <button
                      type="button"
                      aria-label={`Add task to ${quadrant.title}`}
                      onClick={() => openCreateModal(quadrant.tag)}
                      className="rounded-full border border-[#D8CFC0] bg-white p-1.5 text-[#5C564C] hover:border-[#171512] hover:bg-[#171512] hover:text-white transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 p-4 min-h-[176px]">
                  {quadrantTasks.length === 0 ? (
                    <p className="flex h-full min-h-[132px] items-center justify-center text-center font-editorial text-lg italic text-[#9A9183]">
                      No tasks in {quadrant.title}.
                    </p>
                  ) : (
                    quadrantTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        isFocusing={activeLog?.task_id === task.id && activeLog.ended_at === null}
                        onToggleComplete={(t) =>
                          onUpdateTask(t.id, { is_completed: !t.is_completed })
                        }
                        onEdit={openEditModal}
                        onDelete={onDeleteTask}
                        onStartFocus={handleStartFocus}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TaskFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        initialTask={editingTask}
        defaultTag={defaultTag}
        isSubmitting={isSubmitting}
        onSubmit={handleModalSubmit}
      />
    </section>
  );
}
