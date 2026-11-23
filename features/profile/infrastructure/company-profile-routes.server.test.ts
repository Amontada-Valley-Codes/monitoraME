import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import { getBackendApiUrl } from '../../../lib/http/service-urls.server';
import { companyProfileRequest } from './company-profile-routes.server';

const mock = new MockAdapter(axios);
const backend = getBackendApiUrl();
const url = `${backend}/companies/me/matching-profile`;
const cookie = 'access_token=token-empresa';

afterEach(() => mock.reset());

describe('proxy do perfil de matching', () => {
  it('preserva campos de validação do Backend no PATCH', async () => {
    mock.onPatch(url).reply(400, { message: 'Ofertas duplicadas', fields: ['productsAndServices'] });
    const response = await companyProfileRequest(new NextRequest('http://localhost/api/companies/me/matching-profile', {
      method: 'PATCH', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify({ description: 'Teste' }),
    }), 'matching-profile', 'PATCH');
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: 'Ofertas duplicadas', fields: ['productsAndServices'] });
  });
  it('serializa o objeto PATCH como JSON antes do transporte Axios', async () => {
    mock.onPatch(url).reply((config) => {
      expect(typeof config.data).toBe('string');
      expect(JSON.parse(config.data as string)).toEqual({ description: 'Fornecedor de tecnologia' });
      return [200, { description: 'Fornecedor de tecnologia' }];
    });
    const request = new NextRequest('http://localhost/api/companies/me/matching-profile', {
      method: 'PATCH',
      headers: { cookie, 'content-type': 'application/json', 'x-request-id': 'req-patch-1' },
      body: JSON.stringify({ description: 'Fornecedor de tecnologia' }),
    });

    const response = await companyProfileRequest(request, 'matching-profile', 'PATCH');

    expect(response.status).toBe(200);
    expect(response.headers.get('X-Request-ID')).toBe('req-patch-1');
    expect(mock.history.patch[0].headers?.Authorization).toBe('Bearer token-empresa');
  });

  it('repassa status, mensagem segura e request id de erro HTTP do Backend', async () => {
    mock.onGet(url).reply(403, { message: 'Permissão MATCHING_READ necessária.' });
    const request = new NextRequest('http://localhost/api/companies/me/matching-profile', {
      headers: { cookie, 'x-request-id': 'req-get-403' },
    });

    const response = await companyProfileRequest(request, 'matching-profile', 'GET');

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ message: 'Permissão MATCHING_READ necessária.' });
    expect(response.headers.get('X-Request-ID')).toBe('req-get-403');
  });

  it('distingue timeout sem resposta HTTP', async () => {
    mock.onGet(url).timeoutOnce();
    const response = await companyProfileRequest(
      new NextRequest('http://localhost/api/companies/me/matching-profile', { headers: { cookie } }),
      'matching-profile',
      'GET',
    );

    expect(response.status).toBe(504);
    expect(await response.json()).toMatchObject({ message: 'O Backend demorou para responder. Tente novamente.' });
    expect(mock.history.get).toHaveLength(1);
  });
});
