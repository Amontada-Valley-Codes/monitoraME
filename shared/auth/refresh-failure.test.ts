import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { afterEach, describe, expect, it } from 'vitest';
import { isSessionRejected } from './refresh-failure';

const mock = new MockAdapter(axios);
afterEach(() => mock.reset());

const failure = async () => {
  try {
    await axios.post('http://backend/sessions/refresh');
  } catch (error) {
    return error;
  }
};

describe('falha ao renovar a sessão', () => {
  it('invalida a sessão quando o backend recusa o token de renovação', async () => {
    mock.onPost('http://backend/sessions/refresh').replyOnce(401, {});
    expect(isSessionRejected(await failure())).toBe(true);
  });

  it('mantém a sessão quando o backend está fora do ar ou com erro interno', async () => {
    mock.onPost('http://backend/sessions/refresh').networkErrorOnce();
    expect(isSessionRejected(await failure())).toBe(false);
    mock.onPost('http://backend/sessions/refresh').replyOnce(502, {});
    expect(isSessionRejected(await failure())).toBe(false);
    expect(isSessionRejected(new Error('timeout'))).toBe(false);
  });
});
