import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../features/auth/store';
import {
  ApiError,
  apiRequest,
  registerUnauthorizedHandler,
  useColdStartStore,
} from './apiClient';

describe('apiRequest', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    useColdStartStore.setState({ slowRequestCount: 0, isWakingServer: false });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('attaches Authorization Bearer header when token exists', async () => {
    useAuthStore.getState().setSession({ token: 'jwt-secret', username: 'alex' });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const data = await apiRequest<{ ok: boolean }>('/tasks');
    expect(data.ok).toBe(true);
    const [, init] = fetchSpy.mock.calls[0];
    const headers = init?.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer jwt-secret');
  });

  it('clears credentials and invokes unauthorized handler on 401', async () => {
    useAuthStore.getState().setSession({ token: 'expired-jwt', username: 'alex' });
    const onUnauthorized = vi.fn();
    const unregister = registerUnauthorizedHandler(onUnauthorized);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Not authenticated' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(apiRequest('/tasks')).rejects.toBeInstanceOf(ApiError);
    expect(useAuthStore.getState().token).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    unregister();
  });

  it('flags cold-start waking state when a request exceeds 3000ms', async () => {
    vi.useFakeTimers();
    let resolveFetch!: (res: Response) => void;
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const pending = apiRequest('/tasks');
    expect(useColdStartStore.getState().isWakingServer).toBe(false);

    await vi.advanceTimersByTimeAsync(3100);
    expect(useColdStartStore.getState().isWakingServer).toBe(true);

    resolveFetch(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    await pending;
    expect(useColdStartStore.getState().isWakingServer).toBe(false);
  });
});
