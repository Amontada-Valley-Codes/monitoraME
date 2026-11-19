import { isValidReturnTo } from '../../../shared/auth/return-to';

type LoginClaims = {
  role?: unknown;
  subscriptionPlan?: unknown;
  entitlements?: unknown;
};

function readClaims(accessToken: string): LoginClaims {
  try {
    const payload = accessToken.split('.')[1];
    if (!payload) return {};
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as LoginClaims;
  } catch {
    return {};
  }
}

/** O backend concede permissões; esta decisão apenas escolhe a primeira tela após o login. */
export function postLoginDestination(accessToken: string, returnTo: unknown): string {
  const claims = readClaims(accessToken);
  if (claims.role === 'ADMIN') return '/admin';
  if (isValidReturnTo(returnTo)) return returnTo;

  const entitlements = Array.isArray(claims.entitlements) ? claims.entitlements : [];
  if (entitlements.includes('OPPORTUNITIES')) return '/oportunidades';
  if (entitlements.includes('ANALYTICS')) return '/analitico';
  return '/assinatura';
}
