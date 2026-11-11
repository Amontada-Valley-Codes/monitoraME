import axios from 'axios';
import { getBackendApiUrl } from './service-urls.server';
import { SessionTokensSchema } from '../../features/auth/types';

export type SessionTokens = { accessToken: string; refreshToken: string };
type CookieWriter = { set: (name: string, value: string, options: Record<string, unknown>) => unknown; delete: (name: string) => unknown };

const ACCESS_TOKEN_MAX_AGE = 60 * 15;
const REFRESH_TOKEN_MAX_AGE = 60 * 60 * 24 * 7;
/** Tempo em que pedidos atrasados, ainda com o cookie antigo, recebem o par já renovado. */
const ROTATION_GRACE_MS = 30_000;

const inFlight = new Map<string, Promise<SessionTokens>>();
const rotated = new Map<string, { tokens: SessionTokens; expiresAt: number }>();

/**
 * Troca o refresh token por um novo par, uma única vez. O backend rotaciona o refresh token e encerra a sessão
 * quando o mesmo token chega de novo; por isso pedidos simultâneos, ou que chegam logo depois com o cookie antigo,
 * recebem o mesmo par novo em vez de reenviar o token já usado. O par fica em memória só durante a janela curta
 * e o token antigo nunca volta ao navegador: os cookies são sempre substituídos pelo par novo.
 */
export function rotateSessionTokens(refreshToken: string, now = Date.now()): Promise<SessionTokens> {
  for (const [token, entry] of rotated) if (entry.expiresAt <= now) rotated.delete(token);

  const recent = rotated.get(refreshToken);
  if (recent) return Promise.resolve(recent.tokens);

  const pending = inFlight.get(refreshToken);
  if (pending) return pending;

  const request = axios
    .post<unknown>(`${getBackendApiUrl()}/sessions/refresh`, { refreshToken }, { timeout: 15_000 })
    .then(({ data }) => {
      const tokens = SessionTokensSchema.parse(data);
      rotated.set(refreshToken, { tokens, expiresAt: Date.now() + ROTATION_GRACE_MS });
      return tokens;
    })
    .finally(() => inFlight.delete(refreshToken));
  inFlight.set(refreshToken, request);
  return request;
}

/** Substitui os dois cookies juntos, para o navegador nunca ficar com o refresh token já rotacionado. */
export function setSessionCookies(cookies: CookieWriter, tokens: SessionTokens) {
  const secure = process.env.NODE_ENV === 'production';
  cookies.set('access_token', tokens.accessToken, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: ACCESS_TOKEN_MAX_AGE });
  cookies.set('refresh_token', tokens.refreshToken, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: REFRESH_TOKEN_MAX_AGE });
}

export function clearSessionCookies(cookies: CookieWriter) {
  cookies.delete('access_token');
  cookies.delete('refresh_token');
}

/** O access token ainda vale por mais alguns segundos; tokens opacos ou malformados contam como vencidos. */
export function isUsableAccessToken(token: string | undefined, now = Date.now()) {
  if (!token) return false;
  try {
    const payload = token.split('.')[1];
    if (!payload) return false;
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { exp?: unknown };
    return typeof claims.exp === 'number' && claims.exp * 1000 > now + 5_000;
  } catch {
    return false;
  }
}
