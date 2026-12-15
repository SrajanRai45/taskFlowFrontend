import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { EisenhowerTag, Task } from '../../types/domain';
import { EISENHOWER_QUADRANTS } from './constants';

export interface TaskFormValues {
  name: string;
  desc: string | null;
  eisenhower_tag: EisenhowerTag;
}

interface TaskFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTask?: Task | null;
  defaultTag?: EisenhowerTag;
  isSubmitting?: boolean;
  onSubmit: (values: TaskFormValues) => Promise<void> | void;
}

interface TaskFormBodyProps {
  initialTask?: Task | null;
  defaultTag: EisenhowerTag;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: TaskFormValues) => Promise<void> | void;
}

function TaskFormBody({
  initialTask,
  defaultTag,
  isSubmitting,
  onOpenChange,
  onSubmit,
}: TaskFormBodyProps) {
  const [name, setName] = useState(initialTask?.name ?? '');
  const [desc, setDesc] = useState(initialTask?.desc ?? '');
  const [tag, setTag] = useState<EisenhowerTag>(initialTask?.eisenhower_tag ?? defaultTag);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 1 || trimmedName.length > 200) {
      setError('Task name must be between 1 and 200 characters.');
      return;
    }

    const trimmedDesc = desc.trim();
    try {
      await onSubmit({
        name: trimmedName,
        desc: trimmedDesc.length > 0 ? trimmedDesc : null,
        eisenhower_tag: tag,
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save task.');
    }
  }

  const isEditing = Boolean(initialTask);

  return (
    <>
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-[#E7BDB5] bg-[#FDF1EE] px-3.5 py-2 text-sm text-[#9B2F1D]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="task-name"
              className="block text-xs font-semibold uppercase tracking-wider text-[#5C564C]"
            >
              Task Name
            </label>
            <span className="font-mono text-[11px] text-[#8E8577]">{name.length}/200</span>
          </div>
          <input
            id="task-name"
            type="text"
            maxLength={200}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Review distributed systems lecture notes"
            className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#171512] placeholder-[#A59D8F] focus:border-[#171512] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="task-desc"
            className="block text-xs font-semibold uppercase tracking-wider text-[#5C564C]"
          >
            Description <span className="normal-case font-normal text-[#8E8577]">(optional)</span>
          </label>
          <textarea
            id="task-desc"
            rows={3}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Chapters 4–6 practice problems"
            className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#171512] placeholder-[#A59D8F] focus:border-[#171512] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="task-quadrant"
            className="block text-xs font-semibold uppercase tracking-wider text-[#5C564C]"
          >
            Eisenhower Quadrant
          </label>
          <select
            id="task-quadrant"
            value={tag}
            onChange={(e) => setTag(e.target.value as EisenhowerTag)}
            className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#171512] focus:border-[#171512] focus:outline-none"
          >
            {EISENHOWER_QUADRANTS.map((q) => (
              <option key={q.tag} value={q.tag}>
                {q.numeral}. {q.title} — {q.subtitle}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EAE3D5]">
          <Dialog.Close asChild>
            <button
              type="button"
              className="rounded-full border border-[#D8CFC0] bg-white px-4 py-2 text-xs font-semibold text-[#5C564C] hover:border-[#171512] hover:text-[#171512] cursor-pointer"
            >
              Cancel
            </button>
          </Dialog.Close>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-full bg-[#171512] px-5 py-2 text-xs font-semibold text-[#FCFBF8] hover:bg-[#C84B31] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </>
  );
}

export function TaskFormModal({
  open,
  onOpenChange,
  initialTask,
  defaultTag = 'DO_FIRST',
  isSubmitting = false,
  onSubmit,
}: TaskFormModalProps) {
  const isEditing = Boolean(initialTask);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[#171512]/55 backdrop-blur-xs" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[95vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-7 text-[#171512] shadow-editorial focus:outline-none">
          <div className="flex items-center justify-between">
            <Dialog.Title className="font-editorial text-2xl text-[#171512]">
              {isEditing ? 'Edit Task' : 'Create Task'}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close modal"
                className="rounded-full p-1.5 text-[#7A7265] hover:bg-[#EFEAE0] hover:text-[#171512] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="mt-1 text-sm text-[#665F54]">
            Assign an Eisenhower priority quadrant so it stays visible in your matrix.
          </Dialog.Description>

          {open && (
            <TaskFormBody
              key={initialTask?.id ?? `new-${defaultTag}`}
              initialTask={initialTask}
              defaultTag={defaultTag}
              isSubmitting={isSubmitting}
              onOpenChange={onOpenChange}
              onSubmit={onSubmit}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
