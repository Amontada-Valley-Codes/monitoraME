import { cookies } from 'next/headers';
import { ADMIN_DEMO_ROLE_COOKIE } from '../rules';
import {
  resolveAdminAccess,
  resolveStrictAdminAccess,
  type StrictAdminAccess,
  type AdminAccess,
} from './admin-access-policy';

export { readRoleClaim, resolveAdminAccess } from './admin-access-policy';
export type { AdminAccess, AdminAccessInput } from './admin-access-policy';

/** Reads request cookies and delegates access decisions to the pure policy. */
export async function getAdminAccess(): Promise<AdminAccess> {
  const store = await cookies();

  return resolveAdminAccess({
    accessToken: store.get('access_token')?.value,
    refreshToken: store.get('refresh_token')?.value,
    demoRole: store.get(ADMIN_DEMO_ROLE_COOKIE)?.value,
    environment: process.env['NODE_ENV'],
  });
}

export async function getStrictAdminAccess(): Promise<StrictAdminAccess> {
  const store = await cookies();

  return resolveStrictAdminAccess({
    accessToken: store.get('access_token')?.value,
    refreshToken: store.get('refresh_token')?.value,
  });
}