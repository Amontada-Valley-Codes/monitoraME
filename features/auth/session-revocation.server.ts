import 'server-only';

import axios from 'axios';
import { getBackendApiUrl } from '../../lib/http/service-urls.server';
import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = getBackendApiUrl();
const PRIVATE_HEADERS = { 'cache-control': 'private, no-store' };

type SessionTokens = { accessToken: string; refreshToken: string };
type RevocationScope = 'current' | 'all';

function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) return 'Não foi possível encerrar a sessão. Tente novamente.';
  const body = error.response?.data as { message?: unknown; error?: { message?: unknown } } | undefined;
  if (typeof body?.message === 'string') return body.message;
  if (typeof body?.error?.message === 'string') return body.error.message;
  return 'Não foi possível encerrar a sessão. Tente novamente.';
}

function setRotatedCookies(response: NextResponse, tokens: SessionTokens) {
  const secure = process.env.NODE_ENV === 'production';
  response.cookies.set('access_token', tokens.accessToken, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 60 * 15 });
  response.cookies.set('refresh_token', tokens.refreshToken, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 });
}

export async function revokeSessionHandler(request: NextRequest, scope: RevocationScope) {
  let accessToken = request.cookies.get('access_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  let rotatedTokens: SessionTokens | undefined;
  if (!accessToken && !refreshToken) {
    return NextResponse.json({ message: 'Sessão ausente.' }, { status: 401, headers: PRIVATE_HEADERS });
  }

  try {
    if (!accessToken) {
      const { data } = await axios.post<SessionTokens>(`${BACKEND_URL}/sessions/refresh`, { refreshToken }, { timeout: 15_000 });
      rotatedTokens = data;
      accessToken = data.accessToken;
    }

    try {
      await axios.delete(`${BACKEND_URL}/sessions${scope === 'current' ? '/current' : ''}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 15_000,
      });
    } catch (error) {
      if (!axios.isAxiosError(error) || error.response?.status !== 401 || !refreshToken || rotatedTokens) throw error;
      const { data } = await axios.post<SessionTokens>(`${BACKEND_URL}/sessions/refresh`, { refreshToken }, { timeout: 15_000 });
      rotatedTokens = data;
      await axios.delete(`${BACKEND_URL}/sessions${scope === 'current' ? '/current' : ''}`, {
        headers: { Authorization: `Bearer ${data.accessToken}` },
        timeout: 15_000,
      });
    }

    const response = new NextResponse(null, { status: 204, headers: PRIVATE_HEADERS });
    response.cookies.delete('access_token');
    response.cookies.delete('refresh_token');
    return response;
  } catch (error) {
    const status = axios.isAxiosError(error) ? (error.response?.status ?? 503) : 503;
    const response = NextResponse.json({ message: errorMessage(error) }, { status, headers: PRIVATE_HEADERS });
    if (rotatedTokens) setRotatedCookies(response, rotatedTokens);
    return response;
  }
}
