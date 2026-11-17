import axios from 'axios';
import { NextResponse, type NextRequest } from 'next/server';
import { clearSessionCookies, rotateSessionTokens, setSessionCookies, type SessionTokens } from '../../lib/http/session-tokens.server';
import { getBackendApiUrl } from '../../lib/http/service-urls.server';
import { isSessionRejected } from '../../shared/auth/refresh-failure';

const privateHeaders = { 'cache-control': 'private, no-store' };

export async function proxyBoardRequest(request: NextRequest, path: string, method: 'GET' | 'PATCH', body?: unknown) {
  const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
  const responseFor = (status: number, message: string, code?: string) => NextResponse.json({ message, ...(code ? { code } : {}) }, { status, headers: { ...privateHeaders, 'X-Request-ID': requestId } });
  const accessToken = request.cookies.get('access_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  if (!accessToken && !refreshToken) return responseFor(401, 'Sessão ausente ou expirada.');

  let tokens: SessionTokens | null = null;
  const execute = (token: string) => axios.request<unknown>({
    url: `${getBackendApiUrl()}${path}`,
    method,
    data: body,
    timeout: 25_000,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Request-ID': requestId,
      ...(method === 'PATCH' ? { 'Idempotency-Key': request.headers.get('idempotency-key') ?? requestId } : {}),
    },
  });
  try {
    let result;
    if (accessToken) {
      try { result = await execute(accessToken); }
      catch (error) {
        if (!axios.isAxiosError(error) || error.response?.status !== 401 || !refreshToken) throw error;
        tokens = await rotateSessionTokens(refreshToken);
        result = await execute(tokens.accessToken);
      }
    } else {
      tokens = await rotateSessionTokens(refreshToken!);
      result = await execute(tokens.accessToken);
    }
    const response = NextResponse.json(result.data, { status: result.status, headers: { ...privateHeaders, 'X-Request-ID': requestId } });
    if (tokens) setSessionCookies(response.cookies, tokens);
    return response;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const data = error.response.data as { message?: unknown; code?: unknown } | undefined;
      const response = NextResponse.json({ message: typeof data?.message === 'string' ? data.message : 'Não foi possível consultar a carteira.', ...(typeof data?.code === 'string' ? { code: data.code } : {}) }, { status: error.response.status, headers: { ...privateHeaders, 'X-Request-ID': requestId } });
      if (tokens) setSessionCookies(response.cookies, tokens);
      else if (isSessionRejected(error)) clearSessionCookies(response.cookies);
      return response;
    }
    if (isSessionRejected(error)) {
      const response = responseFor(401, 'Sessão expirada. Entre novamente.');
      clearSessionCookies(response.cookies);
      return response;
    }
    if (axios.isAxiosError(error) && !error.response) return responseFor(503, 'Serviço de oportunidades temporariamente indisponível.', error.code === 'ECONNABORTED' ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE');
    return responseFor(503, 'Serviço de oportunidades temporariamente indisponível.');
  }
}
