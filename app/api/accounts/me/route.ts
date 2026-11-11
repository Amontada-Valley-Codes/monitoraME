import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';
import { getBackendApiUrl } from '../../../../lib/http/service-urls.server';
import { clearSessionCookies, rotateSessionTokens, setSessionCookies, type SessionTokens } from '../../../../lib/http/session-tokens.server';
import { isSessionRejected } from '../../../../shared/auth/refresh-failure';
import type { AccountMeDto } from '@/features/auth/types';

const BACKEND_URL = getBackendApiUrl();
const privateHeaders = { 'cache-control': 'private, no-store' };

function accountFields(data: unknown): AccountMeDto | null {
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
  let tokens: SessionTokens;
  try {
    tokens = await rotateSessionTokens(refreshToken);
  } catch (error) {
    if (!isSessionRejected(error)) return accountError(error);
    const response = unauthorized();
    clearSessionCookies(response.cookies);
    return response;
  }

  // O par novo precisa chegar ao navegador mesmo se a conta falhar: o refresh antigo já foi rotacionado no backend.
  let response: NextResponse;
  try {
    const account = await requestAccount(tokens.accessToken);
    response = account
      ? NextResponse.json(account, { headers: privateHeaders })
      : NextResponse.json({ message: 'A resposta da conta está incompleta.' }, { status: 502, headers: privateHeaders });
  } catch (error) {
    response = accountError(error);
  }
  setSessionCookies(response.cookies, tokens);
  return response;
}

function accountError(error: unknown) {
  const status = axios.isAxiosError(error) && error.response ? error.response.status : 503;
  return NextResponse.json({ message: 'Não foi possível carregar os dados da conta.' }, { status, headers: privateHeaders });
}
