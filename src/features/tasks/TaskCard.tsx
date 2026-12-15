import { Check, Pencil, Play, Timer, Trash2 } from 'lucide-react';
import type { Task } from '../../types/domain';
import { QUADRANT_BY_TAG } from './constants';

interface TaskCardProps {
  task: Task;
  isFocusing: boolean;
  onToggleComplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete?: (task: Task) => void;
  onStartFocus: (task: Task) => void;
}

export function TaskCard({
  task,
  isFocusing,
  onToggleComplete,
  onEdit,
  onDelete,
  onStartFocus,
}: TaskCardProps) {
  const quadrant = QUADRANT_BY_TAG[task.eisenhower_tag];

  return (
    <article
      data-testid={`task-card-${task.id}`}
      className={`group rounded-xl border bg-white p-3.5 transition-all ${
        isFocusing
          ? 'border-[#171512] ring-2 ring-[#171512]/10 shadow-sm'
          : 'border-[#E6DFD3] hover:border-[#C9BFAF] hover:shadow-sm'
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={task.is_completed}
          aria-label={`Mark "${task.name}" as ${task.is_completed ? 'incomplete' : 'complete'}`}
          onClick={() => onToggleComplete(task)}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
            task.is_completed
              ? 'border-[#2E6B47] bg-[#2E6B47] text-white'
              : 'border-[#C8BFB0] bg-[#FCFAF5] text-transparent hover:border-[#171512]'
          }`}
        >
          <Check className="h-3.5 w-3.5" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h4
              className={`text-sm font-semibold leading-snug break-words ${
                task.is_completed ? 'line-through text-[#9A9183]' : 'text-[#171512]'
              }`}
            >
              {task.name}
            </h4>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${quadrant.badgeClass}`}
            >
              {quadrant.title}
            </span>
          </div>

          {task.desc && (
            <p
              className={`mt-1 text-xs leading-relaxed break-words ${
                task.is_completed ? 'text-[#ABA395]' : 'text-[#665F54]'
              }`}
            >
              {task.desc}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F3EEE4]">
            <button
              type="button"
              onClick={() => onStartFocus(task)}
              disabled={isFocusing}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                isFocusing
                  ? 'border border-[#E5CFA4] bg-[#FBF4E4] text-[#82560C] cursor-default'
                  : 'bg-[#171512] text-[#FCFBF8] hover:bg-[#C84B31]'
              }`}
            >
              {isFocusing ? (
                <>
                  <Timer className="h-3.5 w-3.5 animate-pulse" />
                  Focusing
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 fill-current" />
                  Start Focus
                </>
              )}
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`Edit "${task.name}"`}
                onClick={() => onEdit(task)}
                className="rounded-lg p-1.5 text-[#7A7265] hover:bg-[#F4EFE6] hover:text-[#171512] transition-colors cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              {onDelete && (
                <button
                  type="button"
                  aria-label={`Delete "${task.name}"`}
                  onClick={() => onDelete(task)}
                  className="rounded-lg p-1.5 text-[#7A7265] hover:bg-[#FDF1EE] hover:text-[#C84B31] transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
