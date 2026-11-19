'use client';

import { refreshSessionAcrossTabs, SessionRefreshError } from '../../shared/auth/refresh-lock';

export type ApiErrorCategory = 'session' | 'subscription' | 'forbidden' | 'conflict' | 'request';

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly requestId: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }

  get category(): ApiErrorCategory {
    switch (this.status) {
      case 401: return 'session';
      case 402: return 'subscription';
      case 403: return 'forbidden';
      case 409: return 'conflict';
      default: return 'request';
    }
  }
}

export type ApiRequestOptions = Omit<RequestInit, 'body'> & {
  query?: URLSearchParams | Record<string, string | number | boolean | null | undefined>;
  body?: unknown;
  passiveAuth?: boolean;
};

export function serializeQuery(query: ApiRequestOptions['query']): string {
  if (!query) return '';
  const params = query instanceof URLSearchParams ? new URLSearchParams(query) : new URLSearchParams();
  if (!(query instanceof URLSearchParams)) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== null && value !== undefined) params.set(key, String(value));
    }
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

/** Chama rotas same-origin do BFF. Bearer e tokens permanecem no servidor em cookies httpOnly. */
export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  if (!path.startsWith('/api/') || path.startsWith('//')) {
    throw new TypeError('A URL deve apontar para uma rota interna /api/.');
  }

  const { query, body, passiveAuth = false, headers: inputHeaders, ...init } = options;
  const requestId = crypto.randomUUID();
  const headers = new Headers(inputHeaders);
  headers.set('Accept', 'application/json');
  headers.set('X-Request-Id', requestId);
  if (body !== undefined && !(body instanceof FormData)) headers.set('Content-Type', 'application/json');

  const send = () => fetch(`${path}${serializeQuery(query)}`, {
    ...init,
    headers,
    cache: init.cache ?? 'no-store',
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  let response = await send();
  if (response.status === 401 && path !== '/api/session/refresh' && !passiveAuth) {
    try {
      await refreshSessionAcrossTabs();
      response = await send();
    } catch (error) {
      if (error instanceof SessionRefreshError && error.status >= 400 && error.status < 500) {
        redirectToLogin();
        throw new ApiClientError(401, 'Sessão expirada.', requestId);
      }
      throw new ApiClientError(503, 'Não foi possível renovar a sessão. Tente novamente.', requestId);
    }
  }

  const contentType = response.headers.get('content-type') ?? '';
  const payload: unknown = response.status === 204
    ? undefined
    : contentType.includes('json')
      ? await response.json().catch(() => undefined)
      : await response.text().catch(() => '');

  if (!response.ok) {
    const record = payload && typeof payload === 'object' ? payload as Record<string, unknown> : undefined;
    const message = typeof record?.message === 'string' ? record.message : response.statusText || 'Falha na requisição.';
    if (response.status === 401 && path !== '/api/session/refresh' && !passiveAuth) redirectToLogin();
    throw new ApiClientError(response.status, message, response.headers.get('X-Request-Id') ?? requestId, payload);
  }
  return payload as T;
}

function redirectToLogin() {
  if (typeof window === 'undefined') return;
  const returnTo = `${window.location.pathname}${window.location.search}`;
  const loginUrl = `/login?returnTo=${encodeURIComponent(returnTo)}`;
  void fetch('/api/session', { method: 'DELETE', cache: 'no-store' }).finally(() => window.location.replace(loginUrl));
}
