import 'server-only';

import axios from 'axios';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getBackendApiUrl } from '../../../../lib/http/service-urls.server';
import { clearSessionCookies, rotateSessionTokens, setSessionCookies, type SessionTokens } from '../../../../lib/http/session-tokens.server';
import { isSessionRejected } from '../../../../shared/auth/refresh-failure';

const API_BASE_URL = getBackendApiUrl();
const REQUEST_ID_HEADER = 'x-request-id';
type BackendAnalyticsResponse = {
  data: unknown;
  requestId?: string;
  cacheStatus?: string;
  status: number;
};

function isExpiredJwt(token: string): boolean {
  try {
    const payload = token.split('.')[1];
    if (!payload) return false;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      exp?: number;
    };
    return typeof decoded.exp === 'number' && decoded.exp * 1000 <= Date.now();
  } catch {
    // Opaque tokens are validated by the backend on a cache miss.
    return false;
  }
}

/**
 * Renova a sessão e repete a consulta. Os cookies novos seguem na resposta mesmo se a consulta repetida falhar,
 * porque o refresh antigo já foi rotacionado; só uma recusa do backend encerra a sessão.
 */
async function retryWithRenewedSession(refreshToken: string, retry: (accessToken: string) => ReturnType<typeof upstreamGet>) {
  let tokens: SessionTokens;
  try {
    tokens = await rotateSessionTokens(refreshToken);
  } catch (refreshError) {
    const response = errorResponse(refreshError);
    if (isSessionRejected(refreshError)) clearSessionCookies(response.cookies);
    return response;
  }
  let response: NextResponse;
  try {
    response = successResponse(backendResponse(await retry(tokens.accessToken)));
  } catch (error) {
    response = errorResponse(error);
  }
  setSessionCookies(response.cookies, tokens);
  return response;
}

async function upstreamGet(path: string, accessToken?: string) {
  return axios.get(`${API_BASE_URL}${path}`, {
    headers: { Accept: 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
    timeout: 35_000,
  });
}

async function upstreamPost(path: string, body: unknown, accessToken?: string) {
  return axios.post(`${API_BASE_URL}${path}`, body, {
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
    timeout: 35_000,
  });
}

function backendResponse(
  upstream: Awaited<ReturnType<typeof upstreamGet>>,
): BackendAnalyticsResponse {
  const requestId = upstream.headers[REQUEST_ID_HEADER];
  const cacheStatus = upstream.headers['x-cache'];
  return {
    data: upstream.data,
    status: upstream.status,
    ...(requestId ? { requestId: String(requestId) } : {}),
    ...(cacheStatus ? { cacheStatus: String(cacheStatus) } : {}),
  };
}

function requestIdFrom(error: unknown): string | undefined {
  if (!axios.isAxiosError(error)) return undefined;
  const body = error.response?.data as { error?: { request_id?: string } } | undefined;
  return error.response?.headers?.[REQUEST_ID_HEADER] ?? body?.error?.request_id;
}

function errorResponse(error: unknown) {
  if (!axios.isAxiosError(error)) {
    const response = NextResponse.json(
      { error: { message: 'Falha inesperada ao consultar dados analíticos.' } },
      { status: 500 },
    );
    response.headers.set('cache-control', 'private, no-store');
    return response;
  }
  const status = error.response?.status ?? 503;
  const requestId = requestIdFrom(error);
  const response = NextResponse.json(
    error.response?.data ?? { error: { message: 'Serviço analítico temporariamente indisponível.' } },
    { status },
  );
  if (requestId) response.headers.set(REQUEST_ID_HEADER, requestId);
  response.headers.set('cache-control', 'private, no-store');
  return response;
}

function successResponse(upstream: BackendAnalyticsResponse) {
  const response = NextResponse.json(upstream.data, { status: upstream.status });
  if (upstream.requestId) response.headers.set(REQUEST_ID_HEADER, upstream.requestId);
  if (upstream.cacheStatus) response.headers.set('x-cache', upstream.cacheStatus);
  response.headers.set('cache-control', 'private, no-store');
  return response;
}

export async function proxyAnalyticsGet(request: NextRequest, path: string, forwardQuery: boolean, allowRefresh = true) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('access_token')?.value;
  const query = forwardQuery ? request.nextUrl.searchParams.toString() : '';
  const upstreamPath = `${path}${query ? `?${query}` : ''}`;
  try {
    if (!accessToken || isExpiredJwt(accessToken)) {
      return successResponse(backendResponse(await upstreamGet(upstreamPath, accessToken)));
    }
    return successResponse(backendResponse(await upstreamGet(upstreamPath, accessToken)));
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    const refreshToken = cookieStore.get('refresh_token')?.value;
    if (status !== 401 || !refreshToken || !allowRefresh) return errorResponse(error);
    return retryWithRenewedSession(refreshToken, (renewed) => upstreamGet(upstreamPath, renewed));
  }
}

export async function proxyAnalyticsPost(path: string, body: unknown) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('access_token')?.value;
  try {
    if (!accessToken || isExpiredJwt(accessToken)) {
      return successResponse(backendResponse(await upstreamPost(path, body, accessToken)));
    }
    return successResponse(backendResponse(await upstreamPost(path, body, accessToken)));
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    const refreshToken = cookieStore.get('refresh_token')?.value;
    if (status !== 401 || !refreshToken) return errorResponse(error);
    return retryWithRenewedSession(refreshToken, (renewed) => upstreamPost(path, body, renewed));
  }
}

