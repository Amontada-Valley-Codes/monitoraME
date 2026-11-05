import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPlanRestrictedFeature } from '../../shared/config/access';
import { BACKEND_URL } from '../company-access/infrastructure/backend.server';
import { resolveEntitlementAccess } from './entitlement-access';
import { chargedPrice, hasEntitlement, planAvailability, planForProfile, planName, profileForPlanCode } from './profiles';
import { checkoutHandler, currentSubscriptionHandler, listPlansHandler, refreshSubscriptionSessionHandler } from './subscription-routes.server';
import { SubscriptionApiError, subscriptionsApi } from './subscriptions-api';
import type { SubscriptionPlan, SubscriptionPrice } from './types';

const mock = new MockAdapter(axios);
afterEach(() => mock.reset());

const session = 'access_token=token-1; refresh_token=refresh-1';
const get = (path: string, cookie = session) => new NextRequest(`http://localhost${path}`, { headers: { cookie } });
const checkout = (body: unknown, cookie = session) =>
  new NextRequest('http://localhost/api/subscriptions/checkout', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { cookie, 'content-type': 'application/json', 'idempotency-key': 'chave-1' },
  });

const price = (id: string, amountInCents: number, interval: SubscriptionPrice['interval'] = 'month', active = true): SubscriptionPrice => ({
  id, productId: 'product', stripePriceId: `price_${id}`, amountInCents, currency: 'BRL', interval, active,
});
const plan = (code: string, prices: SubscriptionPrice[], active = true): SubscriptionPlan => ({
  id: code, code, stripeProductId: `prod_${code}`, name: code, description: '', active, userLimit: 5, prices,
});

describe('planos por perfil', () => {
  const plans = [plan('ANALYTICS', [price('a1', 9900, 'year'), price('a2', 4990)]), plan('OPPORTUNITIES', [price('o1', 7990, 'month', false)])];

  it('associa gestor ao plano analítico e cobra o preço mensal ativo', () => {
    const gestor = planForProfile(plans, 'gestor');
    expect(gestor?.code).toBe('ANALYTICS');
    expect(chargedPrice(gestor!)?.amountInCents).toBe(4990);
  });

  it('não oferece plano sem preço ativo nem plano arquivado', () => {
    expect(planForProfile(plans, 'empresa')).toBeNull();
    expect(planForProfile([plan('OPPORTUNITIES', [price('o2', 7990)], false)], 'empresa')).toBeNull();
  });

  it('identifica o perfil pelo código e as permissões pela assinatura', () => {
    expect(profileForPlanCode('OPPORTUNITIES')).toBe('empresa');
    expect(profileForPlanCode('OUTRO')).toBeNull();
    expect(hasEntitlement({ planCode: 'BUNDLE', entitlements: ['ANALYTICS', 'OPPORTUNITIES'], userLimit: 10 }, 'OPPORTUNITIES')).toBe(true);
    expect(hasEntitlement(null, 'ANALYTICS')).toBe(false);
  });
});

describe('permissões das áreas pagas', () => {
  const base = { sessionStatus: 'authenticated' as const, accountRole: 'COMPANY_OWNER', subscription: null, subscriptionLoading: false, subscriptionError: false };
  const opportunities = { planCode: 'OPPORTUNITIES', entitlements: ['OPPORTUNITIES'], userLimit: 5 };

  it('libera a área só com a permissão confirmada pelo backend', () => {
    expect(resolveEntitlementAccess({ ...base, subscription: opportunities }, 'OPPORTUNITIES')).toBe('granted');
    expect(resolveEntitlementAccess({ ...base, subscription: opportunities }, 'ANALYTICS')).toBe('locked');
    expect(resolveEntitlementAccess(base, 'OPPORTUNITIES')).toBe('locked');
  });

  it('aguarda a sessão e a assinatura antes de decidir', () => {
    expect(resolveEntitlementAccess({ ...base, sessionStatus: 'loading' }, 'ANALYTICS')).toBe('loading');
    expect(resolveEntitlementAccess({ ...base, subscriptionLoading: true }, 'ANALYTICS')).toBe('loading');
  });

  it('não bloqueia por engano quando a consulta falha e libera administradores', () => {
    expect(resolveEntitlementAccess({ ...base, subscriptionError: true }, 'ANALYTICS')).toBe('error');
    expect(resolveEntitlementAccess({ ...base, accountRole: 'ADMIN', subscriptionLoading: true }, 'ANALYTICS')).toBe('granted');
  });

  it('exige assinatura só nas áreas restritas do Módulo Analítico, inclusive nos caminhos equivalentes', () => {
    expect(getPlanRestrictedFeature('/analitico')).toBeNull();
    expect(getPlanRestrictedFeature('/analitico/municipios/2304400')).toBeNull();
    expect(getPlanRestrictedFeature('/analitico/despesas')?.name).toBe('Despesas');
    expect(getPlanRestrictedFeature('/analitico/empenhos/abc')?.name).toBe('Despesas');
    expect(getPlanRestrictedFeature('/analytics/empenhos/abc')?.name).toBe('Despesas');
    expect(getPlanRestrictedFeature('/analitico/territorio')?.name).toBe('Análise territorial');
    expect(getPlanRestrictedFeature('/analytics/comparacao')?.name).toBe('Comparação de resultados');
    expect(getPlanRestrictedFeature('/analitico/comparar-falso')).toBeNull();
  });
});

describe('estado da listagem de planos', () => {
  const catalog = { plans: [plan('ANALYTICS', [price('a1', 4990)])], source: 'api' as const };

  it('aguarda o catálogo e oferece o plano com preço ativo', () => {
    expect(planAvailability(undefined, 'gestor')).toEqual({ status: 'loading' });
    expect(planAvailability(catalog, 'gestor')).toMatchObject({ status: 'available', price: { amountInCents: 4990 } });
  });

  it('indica plano indisponível quando o catálogo não tem o perfil ou está vazio', () => {
    expect(planAvailability(catalog, 'empresa')).toEqual({ status: 'unavailable' });
    expect(planAvailability({ plans: [], source: 'api' }, 'gestor')).toEqual({ status: 'unavailable' });
  });

  it('não oferece contratação com o catálogo demonstrativo usado após falha da API', () => {
    expect(planAvailability({ ...catalog, source: 'demo', status: 503, message: 'Serviço indisponível.' }, 'gestor')).toEqual({ status: 'error' });
  });

  it('permite selecionar planos fictícios somente no catálogo de apresentação', () => {
    expect(planAvailability({ ...catalog, source: 'presentation' }, 'gestor')).toMatchObject({ status: 'available', plan: { code: 'ANALYTICS' } });
    expect(hasEntitlement(null, 'ANALYTICS')).toBe(false);
  });

  it('exibe o nome do plano atual e usa o código quando ele não está no catálogo', () => {
    expect(planName({ plans: [{ ...plan('ANALYTICS', []), name: 'Módulo Analítico' }], source: 'api' }, 'ANALYTICS')).toBe('Módulo Analítico');
    expect(planName(catalog, 'BUNDLE')).toBe('BUNDLE');
    expect(planName(undefined, 'ANALYTICS')).toBe('ANALYTICS');
  });
});

describe('chamadas do navegador com sessão a renovar', () => {
  afterEach(() => vi.unstubAllGlobals());

  const stubFetch = (refresh: number) => {
    const fetchMock = vi.fn(async (input: string) =>
      input === '/api/session/refresh'
        ? new Response('{}', { status: refresh })
        : new Response(JSON.stringify({ message: 'Sua sessão expirou.' }), { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };

  it('informa indisponibilidade, e não sessão expirada, quando o backend não renova por estar fora do ar', async () => {
    stubFetch(503);
    await expect(subscriptionsApi.listPlans()).rejects.toMatchObject({ status: 503, message: expect.stringMatching(/indisponível/) });
  });

  it('mantém a sessão expirada quando a renovação é recusada', async () => {
    const fetchMock = stubFetch(401);
    const error = await subscriptionsApi.listPlans().catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(SubscriptionApiError);
    expect(error).toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('rotas internas de assinatura', () => {
  it('exigem sessão autenticada', async () => {
    expect((await listPlansHandler(get('/api/subscriptions/plans', ''))).status).toBe(401);
    expect((await currentSubscriptionHandler(get('/api/subscriptions/me', ''))).status).toBe(401);
    expect((await checkoutHandler(checkout({ planCode: 'ANALYTICS' }, ''))).status).toBe(401);
    expect(mock.history.get).toHaveLength(0);
  });

  it('lista os planos com o token da sessão e sem cache compartilhado', async () => {
    mock.onGet(`${BACKEND_URL}/subscriptions/plans`).reply(200, [plan('ANALYTICS', [price('a1', 4990)])]);
    const response = await listPlansHandler(get('/api/subscriptions/plans'));
    expect(response.status).toBe(200);
    expect((await response.json()).plans[0].code).toBe('ANALYTICS');
    expect(mock.history.get[0].headers?.Authorization).toBe('Bearer token-1');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it('retorna a assinatura atual e trata ausência como nula', async () => {
    mock.onGet(`${BACKEND_URL}/subscriptions/me`).replyOnce(200, { planCode: 'BUNDLE', entitlements: ['ANALYTICS'], userLimit: 10 });
    expect(await (await currentSubscriptionHandler(get('/api/subscriptions/me'))).json()).toEqual({ subscription: { planCode: 'BUNDLE', entitlements: ['ANALYTICS'], userLimit: 10 } });
    mock.onGet(`${BACKEND_URL}/subscriptions/me`).replyOnce(200, { planCode: null, entitlements: [], userLimit: null });
    expect(await (await currentSubscriptionHandler(get('/api/subscriptions/me'))).json()).toEqual({ subscription: null });
    mock.onGet(`${BACKEND_URL}/subscriptions/me`).replyOnce(404, {});
    expect(await (await currentSubscriptionHandler(get('/api/subscriptions/me'))).json()).toEqual({ subscription: null });
  });

  it('trata conta que ainda não é responsável por empresa como sem assinatura', async () => {
    mock.onGet(`${BACKEND_URL}/subscriptions/me`).replyOnce(403, { message: 'Forbidden' });
    const response = await currentSubscriptionHandler(get('/api/subscriptions/me'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ subscription: null });
  });

  it('orienta o cadastro da empresa quando a conta não tem empresa vinculada', async () => {
    mock.onPost(`${BACKEND_URL}/subscriptions/checkout`).replyOnce(400, { statusCode: 400, message: 'Account is not linked to a company' });
    const response = await checkoutHandler(checkout({ planCode: 'ANALYTICS' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: 'COMPANY_REQUIRED', message: expect.stringMatching(/Cadastre a empresa/) });
  });

  it('não conclui o checkout sem clientSecret', async () => {
    mock.onPost(`${BACKEND_URL}/subscriptions/checkout`).replyOnce(200, { paymentAttemptId: 'attempt-1', status: 'PENDING', clientSecret: null });
    expect((await checkoutHandler(checkout({ planCode: 'ANALYTICS' }))).status).toBe(502);
  });

  it('renova a sessão para trazer as permissões da assinatura', async () => {
    mock.onPost(`${BACKEND_URL}/sessions/refresh`).replyOnce(200, { accessToken: 'token-2', refreshToken: 'refresh-2' });
    const response = await refreshSubscriptionSessionHandler(get('/api/subscriptions/session'));
    expect(response.status).toBe(200);
    expect(response.cookies.get('access_token')?.value).toBe('token-2');
    expect((await refreshSubscriptionSessionHandler(get('/api/subscriptions/session', ''))).status).toBe(401);
  });

  it('inicia o checkout com o código do plano e a chave de idempotência', async () => {
    mock.onPost(`${BACKEND_URL}/subscriptions/checkout`).reply(200, { paymentAttemptId: 'attempt-1', status: 'PENDING', clientSecret: 'pi_1_secret_2' });
    const response = await checkoutHandler(checkout({ planCode: 'ANALYTICS' }));
    expect(response.status).toBe(200);
    expect((await response.json()).clientSecret).toBe('pi_1_secret_2');
    const sent = mock.history.post[0];
    expect(JSON.parse(sent.data)).toEqual({ planCode: 'ANALYTICS' });
    expect(sent.headers?.['Idempotency-Key']).toBe('chave-1');
  });

  it('valida o plano antes de chamar o backend', async () => {
    expect((await checkoutHandler(checkout({ planCode: '../admin' }))).status).toBe(422);
    expect(mock.history.post).toHaveLength(0);
  });

  it('explica a recusa para quem não é responsável e a indisponibilidade', async () => {
    mock.onPost(`${BACKEND_URL}/subscriptions/checkout`).replyOnce(403, { message: 'Forbidden' });
    const forbidden = await checkoutHandler(checkout({ planCode: 'OPPORTUNITIES' }));
    expect(forbidden.status).toBe(403);
    expect((await forbidden.json()).message).toMatch(/responsável/);
    mock.onPost(`${BACKEND_URL}/subscriptions/checkout`).networkErrorOnce();
    expect((await checkoutHandler(checkout({ planCode: 'OPPORTUNITIES' }))).status).toBe(503);
  });
});
