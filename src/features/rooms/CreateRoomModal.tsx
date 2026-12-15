import { useState, type FormEvent } from 'react';
import { Users, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../../lib/apiClient';
import { createRoom } from './api';

interface CreateRoomModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function CreateRoomForm({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 120) {
      setError('Room name must be between 1 and 120 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const room = await createRoom({ name: trimmed });
      const inviteUrl = `${window.location.origin}/rooms/${room.id}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl).catch(() => undefined);
      }
      onOpenChange(false);
      navigate(`/rooms/${room.id}`, { state: { room } });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to create room right now.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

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
              htmlFor="room-name"
              className="block text-xs font-semibold uppercase tracking-wider text-[#5C564C]"
            >
              Room Name
            </label>
            <span className="font-mono text-[11px] text-[#8E8577]">{name.length}/120</span>
          </div>
          <input
            id="room-name"
            type="text"
            maxLength={120}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Finals Sprint — Algorithms"
            className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#171512] placeholder-[#A59D8F] transition-colors focus:border-[#171512] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#EAE3D5] pt-3">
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
            {isSubmitting ? 'Creating...' : 'Create & Copy Invite'}
          </button>
        </div>
      </form>
    </>
  );
}

export function CreateRoomModal({ open, onOpenChange }: CreateRoomModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[#171512]/55 backdrop-blur-xs" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[95vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-7 text-[#171512] shadow-editorial focus:outline-none">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#171512] text-[#E5B869]">
                <Users className="h-4 w-4" />
              </span>
              <Dialog.Title className="font-editorial text-2xl text-[#171512]">
                Create Study Room
              </Dialog.Title>
            </div>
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
          <Dialog.Description className="mt-2 text-sm text-[#665F54]">
            Start a collaborative room for shared tasks, focus timers, and live chat.
          </Dialog.Description>

          {open && <CreateRoomForm onOpenChange={onOpenChange} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
