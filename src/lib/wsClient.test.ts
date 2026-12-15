import { afterEach, describe, expect, it, vi } from 'vitest';
import { RoomWSClient } from './wsClient';

class FakeWebSocket {
  static readonly OPEN = 1;
  static readonly CLOSED = 3;
  static instances: FakeWebSocket[] = [];

  readonly url: string;
  readyState = 0;
  sent: string[] = [];
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  closedWith: { code?: number; reason?: string } | null = null;

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.instances.push(this);
  }

  open() {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.(new Event('open'));
  }

  send(data: string) {
    this.sent.push(data);
  }

  close(code?: number, reason?: string) {
    this.closedWith = { code, reason };
    this.readyState = FakeWebSocket.CLOSED;
  }
}

describe('RoomWSClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    FakeWebSocket.instances = [];
  });

  it('sends and receives the backend { action, data } WebSocket envelope', () => {
    vi.stubGlobal('WebSocket', FakeWebSocket);

    const events: unknown[] = [];
    const client = new RoomWSClient({
      roomId: 'room-123',
      token: 'jwt-token',
      onEvent: (event) => events.push(event),
    });

    client.connect();
    expect(FakeWebSocket.instances).toHaveLength(1);
    const socket = FakeWebSocket.instances[0];
    expect(socket.url).toContain('/ws/rooms/room-123?token=jwt-token');

    expect(client.send('chat.send', { message: 'hello before open' })).toBe(false);

    socket.open();
    expect(client.send('chat.send', { message: 'hello room' })).toBe(true);
    expect(JSON.parse(socket.sent[0])).toEqual({
      action: 'chat.send',
      data: { message: 'hello room' },
    });

    socket.onmessage?.({
      data: JSON.stringify({
        action: 'task.create',
        data: { id: 'task-1', name: 'Shared Task', eisenhower_tag: 'DO_FIRST' },
      }),
    } as MessageEvent);

    expect(events).toEqual([
      {
        action: 'task.create',
        data: { id: 'task-1', name: 'Shared Task', eisenhower_tag: 'DO_FIRST' },
      },
    ]);

    client.disconnect();
    expect(socket.closedWith?.code).toBe(1000);
  });
});
