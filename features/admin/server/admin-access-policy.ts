import { parseAdminRole } from '../rules';
import type { AdminRole } from '../types';

export type AdminAccess =
  | { status: 'granted'; role: AdminRole; demo: boolean }
  | { status: 'forbidden'; demo: boolean }
  | { status: 'unauthenticated' };

export type StrictAdminAccess =
  | { status: 'granted'; role: AdminRole }
  | { status: 'forbidden' }
  | { status: 'unauthenticated' };

export interface AdminAccessInput {
  accessToken?: string;
  refreshToken?: string;
  demoRole?: string;
  environment?: string;
}

export function readRoleClaim(token: string | undefined): string | null {
  if (!token) return null;

  try {
    const payload = token.split('.')[1];
    if (!payload) return null;

    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: unknown;
    };

    return typeof claims.role === 'string' ? claims.role : null;
  } catch {
    return null;
  }
}

/**
 * Resolves only the UI gate. Session authorization and protected operations remain backend duties.
 * A real session without an allowed role is forbidden and never falls back to a demo profile.
 */
export function resolveAdminAccess({
  accessToken,
  refreshToken,
  demoRole,
  environment,
}: AdminAccessInput): AdminAccess {
  const role = parseAdminRole(readRoleClaim(accessToken));
  if (role) return { status: 'granted', role, demo: false };

  if (accessToken || refreshToken) {
    return { status: 'forbidden', demo: false };
  }

  if (environment !== 'development') {
    return { status: 'unauthenticated' };
  }

  const demoAccessRole = parseAdminRole(demoRole ?? 'admin');
  return demoAccessRole
    ? { status: 'granted', role: demoAccessRole, demo: true }
    : { status: 'forbidden', demo: true };
}

export function resolveStrictAdminAccess({
  accessToken,
  refreshToken,
}: {
  accessToken?: string;
  refreshToken?: string;
}): StrictAdminAccess {
  const role = parseAdminRole(readRoleClaim(accessToken));
  
  if (role) {
    return { status: 'granted', role };
  }

  if (accessToken || refreshToken) {
    return { status: 'forbidden' };
  }

  return { status: 'unauthenticated' };
}