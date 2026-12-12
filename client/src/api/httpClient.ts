import type { ApiResponse, PaginationMeta } from '../types/api';

const baseUrl = import.meta.env.VITE_API_BASE_URL;

if (!baseUrl) {
  throw new Error(
    'VITE_API_BASE_URL is not set. Copy client/.env.example to client/.env and restart the dev server.',
  );
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;
  readonly requestId?: string;

  constructor(status: number, body: { code: string; message: string; details?: unknown; requestId?: string }) {
    super(body.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code;
    this.details = body.details;
    this.requestId = body.requestId;
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** JSON body. Use `form` for multipart uploads instead. */
  body?: unknown;
  /** Multipart body; the browser sets the boundary, so no Content-Type header. */
  form?: FormData;
  query?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
  /** Set to false for the auth endpoints themselves, which must not retry. */
  retryOnUnauthorized?: boolean;
}

/** Cookie readable by JavaScript: the double-submit half of the CSRF pair. */
export function readCsrfCookie(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]*)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

let csrfTokenFromSession: string | null = null;

/** Login and /auth/me also return the token; the cookie is preferred. */
export function setSessionCsrfToken(token: string | null): void {
  csrfTokenFromSession = token;
}

function csrfToken(): string | null {
  return readCsrfCookie() ?? csrfTokenFromSession;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = new URL(`${baseUrl}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Refreshes the session once, no matter how many calls raced into a 401. The
 * refresh endpoint needs the CSRF header too, so the cookie is read first.
 */
async function refreshSession(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    const token = csrfToken();
    try {
      const response = await fetch(buildUrl('/auth/refresh'), {
        method: 'POST',
        credentials: 'include',
        headers: token ? { 'X-CSRF-Token': token } : {},
      });
      if (!response.ok) return false;
      const payload = (await response.json().catch(() => null)) as ApiResponse<{
        csrfToken?: string;
      }> | null;
      if (payload?.success && payload.data.csrfToken) {
        setSessionCsrfToken(payload.data.csrfToken);
      }
      return Boolean(payload?.success);
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export interface ApiResult<T> {
  data: T;
  meta?: PaginationMeta;
}

async function execute<T>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const { method = 'GET', body, form, query, signal, retryOnUnauthorized = true } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  if (method !== 'GET') {
    const token = csrfToken();
    if (token) headers['X-CSRF-Token'] = token;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      credentials: 'include',
      signal,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      ...(form === undefined ? {} : { body: form }),
    });
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    throw new ApiError(0, {
      code: 'NETWORK',
      message: 'The API could not be reached',
    });
  }

  // A 204 carries no body by design (delete, logout).
  if (response.status === 204) {
    return { data: undefined as T };
  }

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!payload) {
    throw new ApiError(response.status, {
      code: 'INVALID_RESPONSE',
      message: 'The server returned a response that could not be read',
    });
  }

  if (!payload.success) {
    const retryable =
      response.status === 401 &&
      retryOnUnauthorized &&
      payload.error.code === 'UNAUTHENTICATED';

    if (retryable && (await refreshSession())) {
      return execute<T>(path, { ...options, retryOnUnauthorized: false });
    }

    throw new ApiError(response.status, payload.error);
  }

  return { data: payload.data, meta: payload.meta };
}

/** Single entry point for API calls; returns the unwrapped `data`. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const result = await execute<T>(path, options);
  return result.data;
}

/** Same call, keeping `meta` so a list can render pagination. */
export async function requestWithMeta<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  return execute<T>(path, options);
}

export async function refreshAuthSession(): Promise<boolean> {
  return refreshSession();
}
