import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import { BACKEND_URL } from './backend.server';
import { createCompanyHandler, submitCnpjCardHandler } from './company-routes.server';
import { lookupCompanyRoute } from './company-lookup-route.server';

const mock = new MockAdapter(axios);
afterEach(() => mock.reset());

const session = 'access_token=token-1; refresh_token=refresh-1';
const validBody = {
  cnpj: '00.000.000/0001-91',
  legalName: 'Nordeste Soluções e Suprimentos Ltda.',
  tradeName: 'Nordeste Conecta',
  companySize: 'ME',
  primaryCnae: '6201-5/01',
  phone: '(85) 3000-0000',
  email: 'contato@nordeste-conecta.example',
  address: { street: 'Avenida Beira Mar', number: '1000', neighborhood: 'Meireles', city: 'Fortaleza', state: 'CE', zipCode: '60165-121', municipalityCode: '2304400' },
};

const createRequest = (body: unknown, cookie = session) =>
  new NextRequest('http://localhost/api/companies', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { cookie, 'content-type': 'application/json', 'idempotency-key': 'chave-1' },
  });

const createMultipartRequest = (body: unknown, file: File | null) => {
  const form = new FormData();
  form.append('company', JSON.stringify(body));
  if (file) form.append('file', file);
  return new NextRequest('http://localhost/api/companies', { method: 'POST', body: form, headers: { cookie: session, 'idempotency-key': 'chave-1' } });
};

describe('criação e vínculo da empresa', () => {
  it('exige sessão autenticada', async () => {
    expect((await createCompanyHandler(createRequest(validBody, ''))).status).toBe(401);
  });

  it('valida os dados no servidor antes de chamar o backend', async () => {
    const response = await createCompanyHandler(createRequest({ ...validBody, cnpj: '00000000000192' }));
    expect(response.status).toBe(422);
    expect((await response.json()).fields).toEqual(expect.arrayContaining([expect.objectContaining({ path: 'cnpj' })]));
    expect(mock.history.post).toHaveLength(0);
  });

  it('cria com o token da sessão e a chave de idempotência, e renova a sessão', async () => {
    mock.onPost(`${BACKEND_URL}/companies`).reply(201, { id: 'company-1', status: 'ONBOARDING' });
    mock.onPost(`${BACKEND_URL}/sessions/refresh`).reply(200, { accessToken: 'token-2', refreshToken: 'refresh-2' });
    const response = await createCompanyHandler(createRequest(validBody));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ company: { id: 'company-1', status: 'ONBOARDING' } });
    const sent = mock.history.post[0];
    expect(sent.headers?.Authorization).toBe('Bearer token-1');
    expect(sent.headers?.['Idempotency-Key']).toBe('chave-1');
    expect(JSON.parse(sent.data)).toMatchObject({ cnpj: '00000000000191', phone: '8530000000', address: { zipCode: '60165121' } });
    expect(response.cookies.get('access_token')?.value).toBe('token-2');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it('informa duplicidade de CNPJ sem expor detalhes do backend', async () => {
    mock.onPost(`${BACKEND_URL}/companies`).reply(409, { message: 'unique constraint companies_cnpj_key' });
    const response = await createCompanyHandler(createRequest(validBody));
    expect(response.status).toBe(409);
    expect((await response.json()).message).toMatch(/já está cadastrado/);
  });

  it('responde indisponibilidade quando o backend não responde', async () => {
    mock.onPost(`${BACKEND_URL}/companies`).networkError();
    expect((await createCompanyHandler(createRequest(validBody))).status).toBe(503);
  });

  it('valida o cartão antes de criar e envia dados e arquivo na mesma chamada do navegador', async () => {
    expect((await createCompanyHandler(createMultipartRequest(validBody, null))).status).toBe(422);
    expect(mock.history.post).toHaveLength(0);
    mock.onPost(`${BACKEND_URL}/companies`).reply(201, { id: 'company-1', status: 'ONBOARDING' });
    mock.onPost(`${BACKEND_URL}/sessions/refresh`).reply(200, { accessToken: 'token-2', refreshToken: 'refresh-2' });
    mock.onPost(`${BACKEND_URL}/companies/me/access-requests/me`).reply(201, { id: 'request-1' });
    const response = await createCompanyHandler(createMultipartRequest(validBody, pdf()));
    expect(response.status).toBe(201);
    expect((await response.json()).company).toMatchObject({ id: 'company-1', documentUploaded: true });
    expect(mock.history.post[0].headers?.Authorization).toBe('Bearer token-1');
    expect(mock.history.post[1].headers?.Authorization).toBe('Bearer token-2');
    expect((mock.history.post[1].data as FormData).get('simplifiedBoardCertificate')).toBeInstanceOf(File);
  });

  it('retorna o id da empresa quando apenas o upload falha', async () => {
    mock.onPost(`${BACKEND_URL}/companies`).reply(201, { id: 'company-1', status: 'ONBOARDING' });
    mock.onPost(`${BACKEND_URL}/sessions/refresh`).reply(200, { accessToken: 'token-2', refreshToken: 'refresh-2' });
    mock.onPost(`${BACKEND_URL}/companies/me/access-requests/me`).reply(503, {});
    const response = await createCompanyHandler(createMultipartRequest(validBody, pdf()));
    expect(response.status).toBe(201);
    expect((await response.json()).company).toMatchObject({ id: 'company-1', documentUploaded: false });
  });
});

describe('consulta autenticada de CNPJ', () => {
  const request = () => new NextRequest('http://localhost/api/companies/cnpj/00000000000191', { headers: { cookie: session } });

  it('preenche CNAEs secundários e preserva os nomes do contrato', async () => {
    mock.onGet(`${BACKEND_URL}/companies/cnpj/00000000000191`).reply(200, {
      cnpj: '00000000000191', legalName: 'Empresa Exemplo', tradeName: null, registrationStatus: 'ATIVA', companySize: null,
      primaryCnae: '6201501', secondaryCnaes: ['6202300'], email: null, phone: null,
      address: { street: null, number: null, complement: null, neighborhood: null, city: null, state: null, zipCode: null, municipalityCode: null },
    });
    const response = await lookupCompanyRoute(request(), '00.000.000/0001-91');
    expect(response.status).toBe(200);
    expect((await response.json()).registration).toMatchObject({ companySize: '', secondaryCnaes: ['6202300'] });
    expect(mock.history.get[0].headers?.Authorization).toBe('Bearer token-1');
  });

  it.each([404, 429, 503])('repassa o status %i da consulta', async (status) => {
    mock.onGet(`${BACKEND_URL}/companies/cnpj/00000000000191`).reply(status, { message: `Erro ${status}` }, status === 429 ? { 'Retry-After': '30' } : {});
    const response = await lookupCompanyRoute(request(), '00000000000191');
    expect(response.status).toBe(status);
    if (status === 429) expect(response.headers.get('retry-after')).toBe('30');
  });
});

const uploadRequest = (file: File | null, cookie = session) => {
  const form = new FormData();
  if (file) form.append('file', file);
  return new NextRequest('http://localhost/api/companies/me/access-requests/me', { method: 'POST', body: form, headers: { cookie } });
};
const pdf = () => new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])], 'cartao-cnpj.pdf', { type: 'application/pdf' });

describe('envio do cartão CNPJ', () => {
  it('repassa o arquivo no campo esperado pelo porte, com o token da sessão', async () => {
    mock.onPost(`${BACKEND_URL}/companies/me/access-requests/me`).reply(201, { id: 'request-1' });
    const response = await submitCnpjCardHandler(uploadRequest(pdf()), 'me');
    expect(response.status).toBe(201);
    const sent = mock.history.post[0];
    expect(sent.headers?.Authorization).toBe('Bearer token-1');
    expect((sent.data as FormData).get('simplifiedBoardCertificate')).toBeInstanceOf(File);
  });

  it('recusa arquivo com conteúdo diferente do formato, porte inválido e sessão ausente', async () => {
    const fake = new File([new Uint8Array([0x4d, 0x5a, 0x90, 0x00])], 'cartao.pdf', { type: 'application/pdf' });
    expect((await submitCnpjCardHandler(uploadRequest(fake), 'me')).status).toBe(422);
    expect((await submitCnpjCardHandler(uploadRequest(pdf()), 'xyz')).status).toBe(400);
    expect((await submitCnpjCardHandler(uploadRequest(pdf(), ''), 'me')).status).toBe(401);
    expect(mock.history.post).toHaveLength(0);
  });

  it('trata reenvio do cartão já registrado', async () => {
    mock.onPost(`${BACKEND_URL}/companies/me/access-requests/me`).reply(409, {});
    const response = await submitCnpjCardHandler(uploadRequest(pdf()), 'me');
    expect(response.status).toBe(409);
    expect((await response.json()).message).toMatch(/já foi enviado/);
  });
});
