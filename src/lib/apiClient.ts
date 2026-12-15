import { create } from 'zustand';
import { env } from '../config/env';
import { useAuthStore } from '../features/auth/store';

const DEFAULT_TIMEOUT_MS = 45_000;
const COLD_START_THRESHOLD_MS = 3_000;

interface ColdStartState {
  slowRequestCount: number;
  isWakingServer: boolean;
  incrementSlow: () => void;
  decrementSlow: () => void;
}

export const useColdStartStore = create<ColdStartState>((set) => ({
  slowRequestCount: 0,
  isWakingServer: false,
  incrementSlow: () =>
    set((state) => {
      const next = state.slowRequestCount + 1;
      return { slowRequestCount: next, isWakingServer: next > 0 };
    }),
  decrementSlow: () =>
    set((state) => {
      const next = Math.max(0, state.slowRequestCount - 1);
      return { slowRequestCount: next, isWakingServer: next > 0 };
    }),
}));

export class ApiError extends Error {
  readonly status: number;
  readonly detail: unknown;

  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

let onUnauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void): () => void {
  onUnauthorizedHandler = handler;
  return () => {
    if (onUnauthorizedHandler === handler) {
      onUnauthorizedHandler = null;
    }
  };
}

function extractFastApiErrorMessage(body: unknown, fallback: string): string {
  if (typeof body !== 'object' || body === null) return fallback;
  const record = body as Record<string, unknown>;
  if (typeof record.detail === 'string' && record.detail.trim().length > 0) {
    return record.detail;
  }
  if (Array.isArray(record.detail) && record.detail.length > 0) {
    const messages = record.detail
      .map((item) => {
        if (typeof item === 'object' && item !== null && 'msg' in item) {
          const msg = (item as { msg?: unknown }).msg;
          return typeof msg === 'string' ? msg : null;
        }
        return null;
      })
      .filter((m): m is string => m !== null);
    if (messages.length > 0) return messages.join(', ');
  }
  return fallback;
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  skipAuth?: boolean;
  timeoutMs?: number;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | null | undefined>,
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = env.apiBaseUrl.startsWith('http')
    ? env.apiBaseUrl
    : `${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'}${env.apiBaseUrl}`;
  const url = new URL(`${base}${normalizedPath}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const {
    body,
    query,
    skipAuth = false,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers: customHeaders,
    signal: externalSignal,
    ...restInit
  } = options;

  const url = buildUrl(path, query);
  const headers = new Headers(customHeaders);

  if (body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!skipAuth) {
    const token = useAuthStore.getState().token;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const controller = new AbortController();
  const abortFromExternal = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', abortFromExternal, { once: true });
    }
  }

  const timeoutId = globalThis.setTimeout(() => {
    controller.abort(new DOMException('Request timed out', 'TimeoutError'));
  }, timeoutMs);

  let markedSlow = false;
  const slowTimerId = globalThis.setTimeout(() => {
    markedSlow = true;
    useColdStartStore.getState().incrementSlow();
  }, COLD_START_THRESHOLD_MS);

  try {
    const response = await fetch(url, {
      ...restInit,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (response.status === 401 && !skipAuth) {
      useAuthStore.getState().logout();
      if (onUnauthorizedHandler) {
        onUnauthorizedHandler();
      } else if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const parsedBody: unknown = isJson
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);

    if (!response.ok) {
      const fallback = `Request failed with status ${response.status}`;
      const message = extractFastApiErrorMessage(parsedBody, fallback);
      throw new ApiError(message, response.status, parsedBody);
    }

    return parsedBody as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError')) {
      throw new ApiError(
        'The server took too long to respond. Please try again in a moment.',
        408,
        error,
      );
    }
    throw new ApiError(
      error instanceof Error ? error.message : 'Network error occurred',
      0,
      error,
    );
  } finally {
    globalThis.clearTimeout(timeoutId);
    globalThis.clearTimeout(slowTimerId);
    if (markedSlow) {
      useColdStartStore.getState().decrementSlow();
    }
    if (externalSignal) {
      externalSignal.removeEventListener('abort', abortFromExternal);
    }
  }
}
