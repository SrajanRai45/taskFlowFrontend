import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Copy, DoorOpen, Users, Wifi, WifiOff } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { RoomWSClient, type WSConnectionStatus } from '../../lib/wsClient';
import type {
  ChatLog,
  Room,
  Task,
  TimerLog,
  UUID,
  WSChatSendPayload,
  WSEvent,
  WSTaskCreatePayload,
  WSTaskUpdatePayload,
  WSTimerStartPayload,
  WSTimerStopPayload,
} from '../../types/domain';
import { useAuthStore } from '../auth/store';
import { getRoomChatHistory } from '../chat/api';
import { RoomChatPanel } from '../chat/RoomChatPanel';
import { deleteTask } from '../tasks/api';
import { EisenhowerMatrix } from '../tasks/EisenhowerMatrix';
import type { TaskFormValues } from '../tasks/TaskFormModal';
import { getTimerLogs } from '../timers/api';
import { useActiveTimerStore } from '../timers/store';
import { getTasks } from '../tasks/api';

interface LocationState {
  room?: Room;
}

const CONNECTION_PILL: Record<WSConnectionStatus, { label: string; classes: string }> = {
  connected: {
    label: 'Connected',
    classes: 'border-[#C4DEC9] bg-[#EEF6F0] text-[#245C3B]',
  },
  reconnecting: {
    label: 'Reconnecting...',
    classes: 'border-[#E5CFA4] bg-[#FBF4E4] text-[#82560C]',
  },
  disconnected: {
    label: 'Disconnected',
    classes: 'border-[#E7BDB5] bg-[#FDF1EE] text-[#9B2F1D]',
  },
};

export function RoomWorkspacePage() {
  const { roomId } = useParams<{ roomId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const token = useAuthStore((s) => s.token);
  const currentUserId = useAuthStore((s) => s.userId);
  const logout = useAuthStore((s) => s.logout);

  const activeLog = useActiveTimerStore((s) => s.activeLog);
  const setActiveTimer = useActiveTimerStore((s) => s.setActiveTimer);
  const completeActiveTimer = useActiveTimerStore((s) => s.completeActiveTimer);

  const roomFromState = (location.state as LocationState | null)?.room;

  const [connectionStatus, setConnectionStatus] = useState<WSConnectionStatus>('reconnecting');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [wsNotice, setWsNotice] = useState<string | null>(null);
  const [wsPeerOverrides, setWsPeerOverrides] = useState<Record<UUID, TimerLog | null>>({});

  const wsRef = useRef<RoomWSClient | null>(null);
  const pendingTimerTaskRef = useRef<{ taskId: UUID; taskName: string } | null>(null);
  const tasksQueryKey = useMemo(() => ['tasks', { room_id: roomId ?? null }] as const, [roomId]);
  const chatQueryKey = useMemo(() => ['chat', roomId ?? ''] as const, [roomId]);
  const timersQueryKey = useMemo(() => ['timers', 'logs', { room_id: roomId ?? null }] as const, [roomId]);

  const { data: tasks = [], isLoading: isTasksLoading } = useQuery({
    queryKey: tasksQueryKey,
    queryFn: () => getTasks({ room_id: roomId }),
    enabled: Boolean(roomId),
  });

  const { data: chatMessages = [], isLoading: isChatLoading } = useQuery({
    queryKey: chatQueryKey,
    queryFn: () => getRoomChatHistory(roomId!, 50),
    enabled: Boolean(roomId),
  });

  const { data: roomTimerLogs } = useQuery({
    queryKey: timersQueryKey,
    queryFn: () => getTimerLogs({ room_id: roomId }),
    enabled: Boolean(roomId),
  });

  const activePeers = useMemo(() => {
    const peers: Record<UUID, TimerLog> = {};
    if (roomTimerLogs) {
      for (const log of roomTimerLogs) {
        if (log.ended_at === null) {
          peers[log.user_id] = log;
        }
      }
    }
    for (const [uid, override] of Object.entries(wsPeerOverrides)) {
      if (override === null) {
        delete peers[uid];
      } else {
        peers[uid] = override;
      }
    }
    return peers;
  }, [roomTimerLogs, wsPeerOverrides]);

  const handleInboundEvent = useCallback(
    (event: WSEvent) => {
      if (!roomId) return;

      switch (event.action) {
        case 'task.create':
        case 'task.update': {
          const incomingTask = event.payload as Task;
          if (!incomingTask?.id) return;
          queryClient.setQueryData<Task[]>(tasksQueryKey, (prev = []) => {
            const exists = prev.some((t) => t.id === incomingTask.id);
            if (exists) {
              return prev.map((t) => (t.id === incomingTask.id ? incomingTask : t));
            }
            return [incomingTask, ...prev];
          });
          break;
        }
        case 'timer.start': {
          const log = event.payload as TimerLog;
          if (!log?.id) return;
          setWsPeerOverrides((prev) => ({ ...prev, [log.user_id]: log }));

          const eventUserId = event.user_id ?? log.user_id;
          const pending = pendingTimerTaskRef.current;
          const matchesCurrentUser =
            (currentUserId !== null && eventUserId === currentUserId) ||
            (pending !== null && pending.taskId === log.task_id);

          if (matchesCurrentUser) {
            const matchingTask = queryClient
              .getQueryData<Task[]>(tasksQueryKey)
              ?.find((t) => t.id === log.task_id);
            setActiveTimer(log, pending?.taskName ?? matchingTask?.name);
            pendingTimerTaskRef.current = null;
          }
          break;
        }
        case 'timer.stop': {
          const log = event.payload as TimerLog;
          if (!log?.id) return;
          setWsPeerOverrides((prev) => ({ ...prev, [log.user_id]: null }));

          const currentActive = useActiveTimerStore.getState().activeLog;
          if (currentActive?.id === log.id) {
            completeActiveTimer(log);
          }
          break;
        }
        case 'chat.send': {
          const chatEntry = event.payload as ChatLog;
          if (!chatEntry?.id) return;
          queryClient.setQueryData<ChatLog[]>(chatQueryKey, (prev = []) => {
            if (prev.some((m) => m.id === chatEntry.id)) return prev;
            return [...prev, chatEntry];
          });
          break;
        }
      }
    },
    [roomId, queryClient, tasksQueryKey, chatQueryKey, currentUserId, setActiveTimer, completeActiveTimer],
  );

  useEffect(() => {
    if (!roomId || !token) return;

    const client = new RoomWSClient({
      roomId,
      token,
      onEvent: handleInboundEvent,
      onStatusChange: setConnectionStatus,
      onReconnect: () => {
        void queryClient.invalidateQueries({ queryKey: tasksQueryKey });
        void queryClient.invalidateQueries({ queryKey: chatQueryKey });
        void queryClient.invalidateQueries({ queryKey: timersQueryKey });
      },
      onAuthFailure: () => {
        logout();
        navigate('/login', { replace: true });
      },
    });

    wsRef.current = client;
    client.connect();

    return () => {
      client.disconnect();
      wsRef.current = null;
    };
  }, [
    roomId,
    token,
    handleInboundEvent,
    queryClient,
    tasksQueryKey,
    chatQueryKey,
    timersQueryKey,
    logout,
    navigate,
  ]);

  if (!roomId) {
    return (
      <div className="rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-10 text-center shadow-editorial">
        <p className="font-editorial text-2xl text-[#171512]">Invalid room identifier.</p>
        <Link
          to="/dashboard"
          className="mt-4 inline-block text-sm font-semibold text-[#C84B31] underline decoration-[#C84B31]/40 underline-offset-4 hover:text-[#9E3520]"
        >
          Back to Workspace
        </Link>
      </div>
    );
  }

  function emitOrWarn<T>(action: WSEvent<T>['action'], payload: T): boolean {
    const sent = wsRef.current?.send(action, payload) ?? false;
    if (!sent) {
      setWsNotice('Room connection is reconnecting. Please retry in a moment.');
    } else {
      setWsNotice(null);
    }
    return sent;
  }

  async function handleCopyInvite() {
    const inviteUrl = `${window.location.origin}/rooms/${roomId}`;
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(inviteUrl).catch(() => undefined);
    }
    setCopiedInvite(true);
    globalThis.setTimeout(() => setCopiedInvite(false), 2000);
  }

  function handleCreateTask(values: TaskFormValues) {
    emitOrWarn<WSTaskCreatePayload>('task.create', {
      name: values.name,
      desc: values.desc,
      eisenhower_tag: values.eisenhower_tag,
      room_id: roomId!,
    });
  }

  function handleUpdateTask(
    taskId: string,
    patch: Partial<TaskFormValues> & { is_completed?: boolean },
  ) {
    emitOrWarn<WSTaskUpdatePayload>('task.update', {
      task_id: taskId,
      ...patch,
    });
  }

  async function handleDeleteTask(task: Task) {
    await deleteTask(task.id);
    await queryClient.invalidateQueries({ queryKey: tasksQueryKey });
  }

  function handleStartTimer(task: Task) {
    pendingTimerTaskRef.current = { taskId: task.id, taskName: task.name };
    emitOrWarn<WSTimerStartPayload>('timer.start', {
      task_id: task.id,
      room_id: roomId!,
    });
  }

  function handleStopRoomTimer() {
    if (!activeLog) return;
    emitOrWarn<WSTimerStopPayload>('timer.stop', { timer_id: activeLog.id });
  }

  function handleSendChat(message: string): boolean {
    return emitOrWarn<WSChatSendPayload>('chat.send', { message });
  }

  const peerList = Object.values(activePeers);
  const pill = CONNECTION_PILL[connectionStatus];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-5 shadow-editorial sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-64 bg-[radial-gradient(ellipse_at_top_right,rgba(200,75,49,0.08),transparent_65%)]"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <Link
              to="/dashboard"
              aria-label="Back to workspace"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D8CFC0] bg-white text-[#5C564C] transition-colors hover:border-[#171512] hover:text-[#171512]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8577]">
                Collaborative Atelier
              </p>
              <h1 className="mt-0.5 truncate font-editorial text-3xl tracking-tight text-[#171512]">
                {roomFromState?.name ?? `Study Room ${roomId.slice(0, 8)}`}
              </h1>
              <p className="truncate font-mono text-[11px] text-[#7A7265]">ID: {roomId}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              data-testid="active-peers-indicator"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD7C8] bg-[#F4EFE6] px-3 py-1.5 text-xs font-medium text-[#3A352E]"
            >
              <Users className="h-3.5 w-3.5 text-[#C84B31]" />
              <span>{peerList.length} focusing</span>
            </div>

            <span
              data-testid="ws-connection-status"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${pill.classes}`}
            >
              {connectionStatus === 'connected' ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              <span>{pill.label}</span>
            </span>

            <button
              type="button"
              onClick={handleCopyInvite}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CFC0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#3A352E] transition-colors hover:border-[#171512] hover:text-[#171512] cursor-pointer"
            >
              {copiedInvite ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#2E6B47]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Invite</span>
                </>
              )}
            </button>

            {activeLog && activeLog.room_id === roomId && (
              <button
                type="button"
                onClick={handleStopRoomTimer}
                className="rounded-full bg-[#C84B31] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#B13D25] cursor-pointer"
              >
                Sync Stop Timer
              </button>
            )}
          </div>
        </div>
      </div>

      {wsNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#E5CFA4] bg-[#FBF4E4] px-4 py-2.5 text-sm text-[#82560C]"
        >
          <DoorOpen className="h-4 w-4 shrink-0" />
          <span>{wsNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EisenhowerMatrix
            tasks={tasks}
            isLoading={isTasksLoading}
            onCreateTask={handleCreateTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onStartTimer={handleStartTimer}
          />
        </div>

        <div className="lg:col-span-1">
          <div className="lg:sticky lg:top-24">
            <RoomChatPanel
              messages={chatMessages}
              currentUserId={currentUserId}
              isConnected={connectionStatus === 'connected'}
              isLoading={isChatLoading}
              onSendMessage={handleSendChat}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
