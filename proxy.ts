import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { clearSessionCookies, isUsableAccessToken, rotateSessionTokens, setSessionCookies, type SessionTokens } from './lib/http/session-tokens.server';
import { isSessionRejected } from './shared/auth/refresh-failure';
import { isPublicOpportunitiesPath } from './features/opportunities/access';

type RenewedSession = { tokens: SessionTokens | null; rejected: boolean };

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const session = await renewSession(request);
  if (isPublicOpportunitiesPath(pathname) || pathname.startsWith('/analytics/') || pathname === '/analitico' || (pathname.startsWith('/analitico/') && !pathname.startsWith('/analitico/municipios'))) return forward(request, session);

  const accessToken = session.tokens?.accessToken ?? request.cookies.get('access_token')?.value;
  const hasSession = !session.rejected && Boolean(accessToken || request.cookies.has('refresh_token'));
  const returnTo = `${pathname}${request.nextUrl.search}`;

  if (hasSession) {
    const allowsLead = pathname === '/analitico/municipios' || pathname.startsWith('/analitico/municipios/');
    if (!allowsLead && readStatus(accessToken) === 'ONBOARDING') {
      const destination = new URL('/onboarding/complete', request.url);
      destination.searchParams.set('returnTo', returnTo);
      return withSession(NextResponse.redirect(destination), session);
    }
    return forward(request, session);
  }

  const destination = new URL('/', request.url);
  destination.searchParams.set('cta', 'lead');
  destination.searchParams.set('returnTo', returnTo);
  return withSession(NextResponse.redirect(destination), session);
}

/**
 * Renova a sessão uma única vez, antes de a página renderizar, quando o access token venceu. Layouts e Server
 * Components não conseguem gravar cookies; aqui o par novo segue para a página e para o navegador na mesma resposta.
 */
async function renewSession(request: NextRequest): Promise<RenewedSession> {
  const refreshToken = request.cookies.get('refresh_token')?.value;
  if (!refreshToken || isUsableAccessToken(request.cookies.get('access_token')?.value)) return { tokens: null, rejected: false };
  try {
    return { tokens: await rotateSessionTokens(refreshToken), rejected: false };
  } catch (error) {
    // Backend indisponível mantém os cookies; só a recusa do refresh token encerra a sessão.
    return { tokens: null, rejected: isSessionRejected(error) };
  }
}

/** Segue para a página já com os cookies da sessão renovada, para os layouts lerem o token novo. */
function forward(request: NextRequest, session: RenewedSession) {
  if (session.tokens) {
    request.cookies.set('access_token', session.tokens.accessToken);
    request.cookies.set('refresh_token', session.tokens.refreshToken);
  } else if (session.rejected) {
    request.cookies.delete('access_token');
    request.cookies.delete('refresh_token');
  }
  return withSession(NextResponse.next({ request: { headers: request.headers } }), session);
}

function withSession(response: NextResponse, session: RenewedSession) {
  if (session.tokens) setSessionCookies(response.cookies, session.tokens);
  else if (session.rejected) clearSessionCookies(response.cookies);
  return response;
}

function readStatus(token: string | undefined): string | null {
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const decoded = JSON.parse(atob(base64)) as { status?: unknown };
    return typeof decoded.status === 'string' ? decoded.status : null;
  } catch {
    return null;
  }
}

export const config = { matcher: ['/analitico/:path*', '/analytics/:path*', '/request-access/company/:path*', '/assinatura/:path*', '/oportunidades/:path*', '/home'] };
