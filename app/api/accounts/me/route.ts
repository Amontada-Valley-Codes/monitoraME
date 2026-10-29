import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';
import { getBackendApiUrl } from '../../../../lib/http/service-urls.server';

const BACKEND_URL = getBackendApiUrl();
const privateHeaders = { 'cache-control': 'private, no-store' };

type AccountMe = { name: string; email: string };
type Tokens = { accessToken: string; refreshToken: string };

function accountFields(data: unknown): AccountMe | null {
  if (!data || typeof data !== 'object') return null;
  const account = data as Record<string, unknown>;
  return typeof account.name === 'string' && typeof account.email === 'string'
    ? { name: account.name, email: account.email }
    : null;
}

async function requestAccount(token: string) {
  const { data } = await axios.get<unknown>(`${BACKEND_URL}/accounts/me`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    timeout: 15_000,
  });
  return accountFields(data);
}

function unauthorized() {
  return NextResponse.json({ message: 'Sessão ausente ou expirada.' }, { status: 401, headers: privateHeaders });
}

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get('access_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  if (!accessToken && !refreshToken) return unauthorized();

  if (accessToken) {
    try {
      const account = await requestAccount(accessToken);
      if (!account) return NextResponse.json({ message: 'A resposta da conta está incompleta.' }, { status: 502, headers: privateHeaders });
      return NextResponse.json(account, { headers: privateHeaders });
    } catch (error) {
      if (!axios.isAxiosError(error) || error.response?.status !== 401) {
        const status = axios.isAxiosError(error) ? (error.response?.status ?? 503) : 500;
        return NextResponse.json({ message: 'Não foi possível carregar os dados da conta.' }, { status, headers: privateHeaders });
      }
    }
  }

  if (!refreshToken) return unauthorized();
  try {
    const { data: tokens } = await axios.post<Tokens>(`${BACKEND_URL}/sessions/refresh`, { refreshToken }, { timeout: 15_000 });
    const account = await requestAccount(tokens.accessToken);
    if (!account) return NextResponse.json({ message: 'A resposta da conta está incompleta.' }, { status: 502, headers: privateHeaders });
    const response = NextResponse.json(account, { headers: privateHeaders });
    const secure = process.env.NODE_ENV === 'production';
    response.cookies.set('access_token', tokens.accessToken, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 60 * 15 });
    response.cookies.set('refresh_token', tokens.refreshToken, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 });
    return response;
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status === 401) {
      const response = unauthorized();
      response.cookies.delete('access_token');
      response.cookies.delete('refresh_token');
      return response;
    }
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json({ message: 'Não foi possível carregar os dados da conta.' }, { status: error.response.status, headers: privateHeaders });
    }
    return NextResponse.json({ message: 'Não foi possível carregar os dados da conta.' }, { status: 503, headers: privateHeaders });
  }
}
