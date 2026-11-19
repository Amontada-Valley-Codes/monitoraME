import axios from 'axios';
import { NextResponse, type NextRequest } from 'next/server';
import { getBackendApiUrl } from '../../../lib/http/service-urls.server';
import { rotateSessionTokens, setSessionCookies } from '../../../lib/http/session-tokens.server';

export const BACKEND_URL = getBackendApiUrl();
export const privateHeaders = { 'cache-control': 'private, no-store' };

export const jsonError = (status: number, message: string, extra?: Record<string, unknown>) =>
  NextResponse.json({ message, ...extra }, { status, headers: privateHeaders });

/** Converte erros do backend em respostas seguras para a interface, sem expor detalhes internos. */
export function backendError(error: unknown, fallback: string) {
  if (axios.isAxiosError(error) && error.response) {
    const data = error.response.data as { message?: unknown; error?: { message?: unknown } } | undefined;
    const message = typeof data?.message === 'string' ? data.message : typeof data?.error?.message === 'string' ? data.error.message : fallback;
    const fields = (data as { fields?: unknown } | undefined)?.fields;
    const response = jsonError(error.response.status, message, { ...(Array.isArray(fields) ? { fields } : {}) });
    const retryAfter = error.response.headers['Retry-After'] ?? error.response.headers['retry-after'];
    if (error.response.status === 429 && retryAfter) response.headers.set('retry-after', String(retryAfter));
    return response;
  }
  return jsonError(503, 'Serviço temporariamente indisponível. Tente novamente em instantes.');
}

export const accessTokenFrom = (request: NextRequest) => request.cookies.get('access_token')?.value;

/** Renova os tokens para que a sessão passe a refletir a empresa recém-vinculada. */
export async function refreshSessionCookies(request: NextRequest, response: NextResponse) {
  const refreshToken = request.cookies.get('refresh_token')?.value;
  if (!refreshToken) return false;
  try {
    setSessionCookies(response.cookies, await rotateSessionTokens(refreshToken));
    return true;
  } catch {
    return false;
  }
}
