import { env } from '../config/env';
import type { UUID, WSActionType, WSEvent } from '../types/domain';

export type WSConnectionStatus = 'connected' | 'reconnecting' | 'disconnected';

export interface RoomWSClientOptions {
  roomId: UUID;
  token: string;
  onEvent: (event: WSEvent) => void;
  onStatusChange?: (status: WSConnectionStatus) => void;
  onReconnect?: () => void;
  onAuthFailure?: (code: number) => void;
}

const BACKOFF_SCHEDULE_MS = [1000, 2000, 4000, 8000, 15000] as const;
const AUTH_FAILURE_CODES = new Set([4001, 4003]);

/**
 * Manages a resilient WebSocket connection to /ws/rooms/{room_id}?token=<jwt>
 * with exponential backoff reconnection and clean teardown.
 */
export class RoomWSClient {
  private readonly roomId: UUID;
  private readonly token: string;
  private readonly onEvent: (event: WSEvent) => void;
  private readonly onStatusChange?: (status: WSConnectionStatus) => void;
  private readonly onReconnect?: () => void;
  private readonly onAuthFailure?: (code: number) => void;

  private socket: WebSocket | null = null;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private hasConnectedOnce = false;
  private manuallyClosed = false;

  constructor(options: RoomWSClientOptions) {
    this.roomId = options.roomId;
    this.token = options.token;
    this.onEvent = options.onEvent;
    this.onStatusChange = options.onStatusChange;
    this.onReconnect = options.onReconnect;
    this.onAuthFailure = options.onAuthFailure;
  }

  connect(): void {
    if (this.manuallyClosed) return;
    this.clearReconnectTimer();

    const url = `${env.wsBaseUrl}/ws/rooms/${encodeURIComponent(this.roomId)}?token=${encodeURIComponent(this.token)}`;
    this.onStatusChange?.(this.hasConnectedOnce ? 'reconnecting' : 'reconnecting');

    const ws = new WebSocket(url);
    this.socket = ws;

    ws.onopen = () => {
      const wasReconnect = this.hasConnectedOnce;
      this.hasConnectedOnce = true;
      this.reconnectAttempt = 0;
      this.onStatusChange?.('connected');
      if (wasReconnect) {
        this.onReconnect?.();
      }
    };

    ws.onmessage = (messageEvent) => {
      if (typeof messageEvent.data !== 'string') return;
      try {
        const parsed: unknown = JSON.parse(messageEvent.data);
        if (
          typeof parsed === 'object' &&
          parsed !== null &&
          'action' in parsed &&
          typeof parsed.action === 'string' &&
          'data' in parsed
        ) {
          this.onEvent(parsed as WSEvent);
        }
      } catch {
        // Ignore malformed non-JSON frames
      }
    };

    ws.onclose = (closeEvent) => {
      if (this.socket === ws) {
        this.socket = null;
      }

      if (this.manuallyClosed || closeEvent.code === 1000) {
        this.onStatusChange?.('disconnected');
        return;
      }

      if (AUTH_FAILURE_CODES.has(closeEvent.code)) {
        this.onStatusChange?.('disconnected');
        this.onAuthFailure?.(closeEvent.code);
        return;
      }

      this.scheduleReconnect();
    };

    ws.onerror = () => {
      // onclose handles reconnection state transitions
    };
  }

  send<T>(action: WSActionType, data: T): boolean {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    const envelope: WSEvent<T> = { action, data };
    this.socket.send(JSON.stringify(envelope));
    return true;
  }

  disconnect(): void {
    this.manuallyClosed = true;
    this.clearReconnectTimer();
    if (this.socket) {
      this.socket.close(1000, 'Client closed');
      this.socket = null;
    }
    this.onStatusChange?.('disconnected');
  }

  private scheduleReconnect(): void {
    this.onStatusChange?.('reconnecting');
    const delayMs =
      BACKOFF_SCHEDULE_MS[Math.min(this.reconnectAttempt, BACKOFF_SCHEDULE_MS.length - 1)];
    this.reconnectAttempt += 1;
    this.clearReconnectTimer();
    this.reconnectTimer = globalThis.setTimeout(() => {
      this.connect();
    }, delayMs);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      globalThis.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}
