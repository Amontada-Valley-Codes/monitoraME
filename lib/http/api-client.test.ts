import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, ApiClientError, serializeQuery } from './api-client';

afterEach(() => vi.unstubAllGlobals());

describe('cliente HTTP do frontend', () => {
  it('serializa query sem enviar valores nulos', () => {
    expect(serializeQuery({ page: 2, active: true, empty: null, q: 'Ceará & obras' }))
      .toBe('?page=2&active=true&q=Cear%C3%A1+%26+obras');
  });

  it('classifica erros de autenticação, assinatura, permissão e conflito', () => {
    expect(new ApiClientError(401, 'unauthorized', 'r1').category).toBe('session');
    expect(new ApiClientError(402, 'payment required', 'r2').category).toBe('subscription');
    expect(new ApiClientError(403, 'forbidden', 'r3').category).toBe('forbidden');
    expect(new ApiClientError(409, 'conflict', 'r4').category).toBe('conflict');
  });

  it('renova após 401 e repete a chamada protegida apenas uma vez', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'expired' }), { status: 401, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ refreshed: true }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ value: 'ok' }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    const requestLock = vi.fn(async (_name: string, callback: () => Promise<void>) => callback());
    vi.stubGlobal('window', { dispatchEvent: vi.fn() });
    vi.stubGlobal('localStorage', { setItem: vi.fn() });
    vi.stubGlobal('BroadcastChannel', class { postMessage() {} close() {} });
    vi.stubGlobal('navigator', { locks: { request: requestLock } });
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest<{ value: string }>('/api/private/resource')).resolves.toEqual({ value: 'ok' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1][0]).toBe('/api/session/refresh');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/private/resource');
  });
});
