import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { clearSessionCookies, isUsableAccessToken, rotateSessionTokens, setSessionCookies } from '../../../../lib/http/session-tokens.server';
import { isSessionRejected } from '@/shared/auth/refresh-failure';

const privateHeaders = { 'cache-control': 'private, no-store' };

export async function POST(request: Request) {
  const store = await cookies();
  const force = request.headers.get('x-force-refresh') === 'true';
  if (!force && isUsableAccessToken(store.get('access_token')?.value)) return NextResponse.json({ refreshed: false }, { headers: privateHeaders });
  const refreshToken = store.get('refresh_token')?.value;
  if (!refreshToken) return NextResponse.json({ message: 'Sessão ausente.' }, { status: 401 });
  try {
    const tokens = await rotateSessionTokens(refreshToken);
    const response = NextResponse.json({ refreshed: true }, { headers: privateHeaders });
    setSessionCookies(response.cookies, tokens);
    return response;
  } catch (error) {
    if (!isSessionRejected(error)) {
      return NextResponse.json({ message: 'Serviço temporariamente indisponível.' }, { status: 503, headers: privateHeaders });
    }
    const response = NextResponse.json({ message: 'Sessão expirada.' }, { status: 401, headers: privateHeaders });
    clearSessionCookies(response.cookies);
    return response;
  }
}
