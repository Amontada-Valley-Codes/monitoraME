import { afterEach, describe, expect, it, vi } from 'vitest';

const { cookieValues } = vi.hoisted(() => ({
  cookieValues: new Map<string, string>(),
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieValues.get(name);
      return value === undefined ? undefined : { name, value };
    },
  }),
}));

import { getAdminAccess } from './admin-access';

const token = (role: string) => `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.y`;

describe.sequential('getAdminAccess cookie adapter', () => {
  afterEach(() => {
    cookieValues.clear();
    vi.unstubAllEnvs();
  });

  it('passes the request session to the access policy', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    cookieValues.set('access_token', token('MONITOR'));
    expect(await getAdminAccess()).toEqual({ status: 'granted', role: 'monitor', demo: false });

    cookieValues.set('access_token', token('PERSON'));
    expect(await getAdminAccess()).toEqual({ status: 'forbidden', demo: false });

    cookieValues.clear();
    cookieValues.set('monitorame_demo_admin_role', 'admin');
    expect(await getAdminAccess()).toEqual({ status: 'unauthenticated' });
  });
});
