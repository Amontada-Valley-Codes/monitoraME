import axios from 'axios';
import { NextResponse, type NextRequest } from 'next/server';
import { getBackendApiUrl } from '../../../lib/http/service-urls.server';

export const BACKEND_URL = getBackendApiUrl();
export const privateHeaders = { 'cache-control': 'private, no-store' };

export const jsonError = (status: number, message: string, extra?: Record<string, unknown>) =>
  NextResponse.json({ message, ...extra }, { status, headers: privateHeaders });

/** Converte erros do backend em respostas seguras para a interface, sem expor detalhes internos. */
export function backendError(error: unknown, fallback: string) {
  if (axios.isAxiosError(error) && error.response) {
    const data = error.response.data as { message?: unknown; error?: { message?: unknown } } | undefined;
    const message = typeof data?.message === 'string' ? data.message : typeof data?.error?.message === 'string' ? data.error.message : fallback;
    return jsonError(error.response.status, message);
  }
  return jsonError(503, 'Serviço temporariamente indisponível. Tente novamente em instantes.');
}

export const accessTokenFrom = (request: NextRequest) => request.cookies.get('access_token')?.value;

/** Renova os tokens para que a sessão passe a refletir a empresa recém-vinculada. */
export async function refreshSessionCookies(request: NextRequest, response: NextResponse) {
  const refreshToken = request.cookies.get('refresh_token')?.value;
  if (!refreshToken) return false;
  try {
    const { data } = await axios.post<{ accessToken: string; refreshToken: string }>(`${BACKEND_URL}/sessions/refresh`, { refreshToken }, { timeout: 15_000 });
    const secure = process.env.NODE_ENV === 'production';
    response.cookies.set('access_token', data.accessToken, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 60 * 15 });
    response.cookies.set('refresh_token', data.refreshToken, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 });
    return true;
  } catch {
    return false;
  }
}
