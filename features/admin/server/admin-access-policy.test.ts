import { describe, expect, it } from 'vitest';
import { readRoleClaim, resolveAdminAccess } from './admin-access-policy';

const token = (role: string) => `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.y`;

describe('readRoleClaim', () => {
  it('reads a string role from a token payload', () => {
    expect(readRoleClaim(token('ADMIN'))).toBe('ADMIN');
  });

  it('returns null for missing or malformed tokens and non-string roles', () => {
    expect(readRoleClaim(undefined)).toBeNull();
    expect(readRoleClaim('not-a-token')).toBeNull();
    expect(readRoleClaim(`x.${Buffer.from('{"role":3}').toString('base64url')}.y`)).toBeNull();
  });
});

describe('resolveAdminAccess', () => {
  it.each(['ADMIN', 'MONITOR'])('grants a real %s role in production', (role) => {
    expect(resolveAdminAccess({
      accessToken: token(role),
      environment: 'production',
      demoRole: 'company',
    })).toEqual({
      status: 'granted',
      role: role.toLowerCase(),
      demo: false,
    });
  });

  it('forbids authenticated profiles without an administrative role', () => {
    expect(resolveAdminAccess({
      accessToken: token('PERSON'),
      environment: 'production',
      demoRole: 'admin',
    })).toEqual({ status: 'forbidden', demo: false });
  });

  it('does not fall back to a demo profile when a real session exists in development', () => {
    expect(resolveAdminAccess({
      accessToken: token('PERSON'),
      environment: 'development',
    })).toEqual({ status: 'forbidden', demo: false });

    expect(resolveAdminAccess({
      refreshToken: 'refresh-session',
      environment: 'development',
    })).toEqual({ status: 'forbidden', demo: false });
  });

  it('ignores the demo role cookie for an anonymous production visitor', () => {
    expect(resolveAdminAccess({
      demoRole: 'admin',
      environment: 'production',
    })).toEqual({ status: 'unauthenticated' });
  });

  it('uses the default demo administrator only in development', () => {
    expect(resolveAdminAccess({ environment: 'development' })).toEqual({
      status: 'granted',
      role: 'admin',
      demo: true,
    });
  });

  it('uses an allowed demo profile and rejects unsupported demo profiles', () => {
    expect(resolveAdminAccess({
      demoRole: 'monitor',
      environment: 'development',
    })).toEqual({ status: 'granted', role: 'monitor', demo: true });

    expect(resolveAdminAccess({
      demoRole: 'company',
      environment: 'development',
    })).toEqual({ status: 'forbidden', demo: true });
  });

  it('fails closed when the environment is missing', () => {
    expect(resolveAdminAccess({})).toEqual({ status: 'unauthenticated' });
  });
});
