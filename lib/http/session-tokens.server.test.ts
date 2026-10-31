import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isUsableAccessToken, rotateSessionTokens, setSessionCookies } from './session-tokens.server';
import { getBackendApiUrl } from './service-urls.server';

const mock = new MockAdapter(axios);
const REFRESH_URL = `${getBackendApiUrl()}/sessions/refresh`;
afterEach(() => mock.reset());

const pair = (n: number) => ({ accessToken: `access-${n}`, refreshToken: `refresh-${n}` });
const jwt = (exp: number) => `x.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.y`;

describe('renovação única da sessão', () => {
  it('faz uma só chamada ao backend para pedidos simultâneos com o mesmo refresh token', async () => {
    mock.onPost(REFRESH_URL).reply(200, pair(2));
    const results = await Promise.all([rotateSessionTokens('old-a'), rotateSessionTokens('old-a'), rotateSessionTokens('old-a')]);
    expect(results).toEqual([pair(2), pair(2), pair(2)]);
    expect(mock.history.post).toHaveLength(1);
    expect(JSON.parse(mock.history.post[0].data)).toEqual({ refreshToken: 'old-a' });
  });

  it('entrega o par novo a quem chega logo depois com o cookie antigo, sem reenviar o token já rotacionado', async () => {
    mock.onPost(REFRESH_URL).replyOnce(200, pair(3));
    await rotateSessionTokens('old-b');
    expect(await rotateSessionTokens('old-b')).toEqual(pair(3));
    expect(mock.history.post).toHaveLength(1);
  });

  it('volta a consultar o backend depois da janela curta', async () => {
    mock.onPost(REFRESH_URL).replyOnce(200, pair(4)).onPost(REFRESH_URL).replyOnce(401, {});
    await rotateSessionTokens('old-c');
    await expect(rotateSessionTokens('old-c', Date.now() + 31_000)).rejects.toMatchObject({ response: { status: 401 } });
    expect(mock.history.post).toHaveLength(2);
  });

  it('não guarda falhas: a próxima tentativa chama o backend de novo', async () => {
    mock.onPost(REFRESH_URL).networkErrorOnce().onPost(REFRESH_URL).replyOnce(200, pair(5));
    await expect(rotateSessionTokens('old-d')).rejects.toThrow();
    expect(await rotateSessionTokens('old-d')).toEqual(pair(5));
  });
});

describe('cookies da sessão', () => {
  it('substitui os dois cookies juntos pelo par novo', () => {
    const set = vi.fn();
    setSessionCookies({ set, delete: vi.fn() }, pair(6));
    expect(set).toHaveBeenCalledWith('access_token', 'access-6', expect.objectContaining({ httpOnly: true, path: '/', maxAge: 900 }));
    expect(set).toHaveBeenCalledWith('refresh_token', 'refresh-6', expect.objectContaining({ httpOnly: true, path: '/', maxAge: 604_800 }));
  });

  it('considera vencido o token que expira em poucos segundos ou que não é um JWT', () => {
    const now = Date.now();
    expect(isUsableAccessToken(jwt(Math.floor(now / 1000) + 600), now)).toBe(true);
    expect(isUsableAccessToken(jwt(Math.floor(now / 1000) + 2), now)).toBe(false);
    expect(isUsableAccessToken('opaco', now)).toBe(false);
    expect(isUsableAccessToken(undefined, now)).toBe(false);
  });
});
