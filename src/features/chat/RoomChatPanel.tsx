import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { formatLocalTime } from '../../lib/time';
import type { ChatLog, UUID } from '../../types/domain';

interface RoomChatPanelProps {
  messages: ChatLog[];
  currentUserId: UUID | null;
  isConnected: boolean;
  isLoading?: boolean;
  onSendMessage: (message: string) => boolean;
}

export function RoomChatPanel({
  messages,
  currentUserId,
  isConnected,
  isLoading = false,
  onSendMessage,
}: RoomChatPanelProps) {
  const [draft, setDraft] = useState('');
  const feedRef = useRef<HTMLDivElement | null>(null);
  const anchoredToBottomRef = useRef(true);
  const initialScrolledRef = useRef(false);

  function handleScroll() {
    const el = feedRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    anchoredToBottomRef.current = distanceFromBottom <= 48;
  }

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    if (!initialScrolledRef.current || anchoredToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
      initialScrolledRef.current = true;
    }
  }, [messages]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !isConnected) return;
    const sent = onSendMessage(trimmed);
    if (sent) {
      setDraft('');
      anchoredToBottomRef.current = true;
    }
  }

  return (
    <aside
      aria-label="Room Chat"
      className="flex h-[540px] flex-col overflow-hidden rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] shadow-editorial"
    >
      <div className="flex items-center justify-between border-b border-[#EAE3D5] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#171512] text-[#E5B869]">
            <MessageSquare className="h-3.5 w-3.5" />
          </span>
          <h2 className="font-editorial text-xl leading-none text-[#171512]">Room Chat</h2>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-widest text-[#8E8577]">
          {messages.length} messages
        </span>
      </div>

      <div
        ref={feedRef}
        onScroll={handleScroll}
        data-testid="chat-message-feed"
        className="flex-1 space-y-3.5 overflow-y-auto bg-[#FAF7F1] p-4 chat-scroll"
      >
        {isLoading ? (
          <p className="py-8 text-center font-editorial text-base italic text-[#8E8577]">
            Loading chat history...
          </p>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 py-8 text-center">
            <p className="font-editorial text-lg italic text-[#8E8577]">A quiet room so far.</p>
            <p className="text-xs text-[#9A9183]">Say hello to your study peers!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = currentUserId !== null && msg.user_id === currentUserId;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
              >
                <div className="mb-1 flex items-center gap-2 text-[10px] text-[#8E8577]">
                  <span className="font-semibold uppercase tracking-wider text-[#665F54]">
                    {isSelf ? 'You' : `Peer ${msg.user_id.slice(0, 6)}`}
                  </span>
                  <span className="font-mono">{formatLocalTime(msg.created_at)}</span>
                </div>
                <div
                  className={`max-w-[85%] break-words rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                    isSelf
                      ? 'rounded-br-sm bg-[#171512] text-[#FCFBF8]'
                      : 'rounded-bl-sm border border-[#E6DFD3] bg-white text-[#171512]'
                  }`}
                >
                  {msg.message}
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-[#EAE3D5] p-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={isConnected ? 'Send a message...' : 'Connecting to room chat...'}
            disabled={!isConnected}
            aria-label="Chat message"
            className="flex-1 rounded-full border border-[#D8CFC0] bg-white px-4 py-2 text-sm text-[#171512] placeholder-[#A59D8F] transition-colors focus:border-[#171512] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!isConnected || !draft.trim()}
            aria-label="Send message"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#171512] text-[#FCFBF8] transition-colors hover:bg-[#C84B31] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </aside>
  );
}
