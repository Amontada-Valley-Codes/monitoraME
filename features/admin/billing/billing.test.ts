import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import { billingHandlers } from './billing-routes.server';
import { createDemoBillingRepository } from './demo-billing';
import { createProductSchema, parseBrlToCents } from './schemas';
import type { BillingProduct } from './types';
import { applyReplacedPrice, archiveLocally } from './use-billing';

const BACKEND = 'http://localhost:3333';
const PRODUCT_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const PRICE_ID = '7a2d3b21-2c3d-4e4f-9a51-2b3c4d5e6f03';
const mock = new MockAdapter(axios);
afterEach(() => mock.reset());

const token = (role: string) => `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.y`;
const request = (method: string, body?: unknown, role = 'ADMIN') =>
  new NextRequest('http://localhost/api/admin/billing', {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { cookie: role ? `access_token=${token(role)}` : '', 'content-type': 'application/json' },
  });

const product: BillingProduct = {
  id: PRODUCT_ID, code: 'ANALYTICS', stripeProductId: 'prod_123', name: 'Analytics', description: 'Acesso aos indicadores e análises do TCE-CE', active: true,
  prices: [{ id: PRICE_ID, productId: PRODUCT_ID, stripePriceId: 'price_123', amountInCents: 4990, currency: 'BRL', interval: 'month', active: true }],
};

describe('as cinco operações de billing', () => {
  it('lista o catálogo por GET /subscriptions/plans, já que não há listagem administrativa', async () => {
    mock.onGet(`${BACKEND}/subscriptions/plans`).reply(200, [{ ...product, userLimit: null }]);
    const response = await billingHandlers.list(request('GET'));
    expect(response.status).toBe(200);
    expect(mock.history.get[0].url).toBe(`${BACKEND}/subscriptions/plans`);
    expect(mock.history.get[0].headers?.Authorization).toBe(`Bearer ${token('ADMIN')}`);
  });

  it('POST /admin/billing/products cria produto e primeiro preço', async () => {
    mock.onPost(`${BACKEND}/admin/billing/products`).reply(201, product);
    const body = { code: 'ANALYTICS', name: 'Analytics', description: 'Acesso aos indicadores e análises do TCE-CE', amountInCents: 4990 };
    const response = await billingHandlers.createProduct(request('POST', body));
    expect(response.status).toBe(201);
    expect(JSON.parse(mock.history.post[0].data)).toEqual(body);
    expect(mock.history.post[0].headers?.Authorization).toBe(`Bearer ${token('ADMIN')}`);
  });

  it('POST /admin/billing/products/{id}/prices cria preço', async () => {
    mock.onPost(`${BACKEND}/admin/billing/products/${PRODUCT_ID}/prices`).reply(201, product.prices[0]);
    const response = await billingHandlers.createPrice(request('POST', { amountInCents: 49900 }), PRODUCT_ID);
    expect(response.status).toBe(201);
    expect(JSON.parse(mock.history.post[0].data)).toEqual({ amountInCents: 49900 });
  });

  it('PATCH /admin/billing/products/{id} atualiza produto', async () => {
    mock.onPatch(`${BACKEND}/admin/billing/products/${PRODUCT_ID}`).reply(200, { ...product, name: 'Analytics Pro' });
    const response = await billingHandlers.updateProduct(request('PATCH', { name: 'Analytics Pro', description: 'Indicadores completos do TCE-CE' }), PRODUCT_ID);
    expect(response.status).toBe(200);
    expect(JSON.parse(mock.history.patch[0].data)).toEqual({ name: 'Analytics Pro', description: 'Indicadores completos do TCE-CE' });
  });

  it('DELETE /admin/billing/products/{id} arquiva produto', async () => {
    mock.onDelete(`${BACKEND}/admin/billing/products/${PRODUCT_ID}`).reply(200, { ...product, active: false });
    const response = await billingHandlers.archiveProduct(request('DELETE'), PRODUCT_ID);
    expect(response.status).toBe(200);
    expect((await response.json()).active).toBe(false);
    expect(mock.history.delete).toHaveLength(1);
  });

  it('PATCH /admin/billing/prices/{id} substitui o valor', async () => {
    mock.onPatch(`${BACKEND}/admin/billing/prices/${PRICE_ID}`).reply(200, { ...product.prices[0], amountInCents: 5990 });
    const response = await billingHandlers.replacePrice(request('PATCH', { amountInCents: 5990 }), PRICE_ID);
    expect(response.status).toBe(200);
    expect(JSON.parse(mock.history.patch[0].data)).toEqual({ amountInCents: 5990 });
  });
});

describe('proteção e erros', () => {
  it('bloqueia sem sessão e perfis não administradores, sem chamar o backend', async () => {
    expect((await billingHandlers.list(request('GET', undefined, ''))).status).toBe(401);
    expect((await billingHandlers.list(request('GET', undefined, 'MONITOR'))).status).toBe(403);
    expect((await billingHandlers.archiveProduct(request('DELETE', undefined, 'PERSON'), PRODUCT_ID)).status).toBe(403);
    expect(mock.history.get.length + mock.history.delete.length).toBe(0);
  });

  it('valida identificadores e corpo antes de chamar o backend', async () => {
    expect((await billingHandlers.archiveProduct(request('DELETE'), 'abc')).status).toBe(400);
    const invalidProduct = await billingHandlers.createProduct(request('POST', { code: 'ANALYTICS2', name: 'Analytics 2', description: 'Acesso aos indicadores', amountInCents: 4990 }));
    expect(invalidProduct.status).toBe(422);
    const invalid = await billingHandlers.createPrice(request('POST', { amountInCents: -10 }), PRODUCT_ID);
    expect(invalid.status).toBe(422);
    expect((await invalid.json()).fields.map((field: { path: string }) => field.path)).toEqual(expect.arrayContaining(['amountInCents']));
    expect(mock.history.post).toHaveLength(0);
  });

  it('traduz erros da API em mensagens compreensíveis', async () => {
    mock.onPost(`${BACKEND}/admin/billing/products`).reply(409, {});
    const body = { code: 'ANALYTICS', name: 'Analytics', description: 'Acesso aos indicadores', amountInCents: 4990 };
    expect(await (await billingHandlers.createProduct(request('POST', body))).json()).toMatchObject({ message: 'Já existe um produto com este código.' });
    mock.onPatch(`${BACKEND}/admin/billing/prices/${PRICE_ID}`).reply(400, { message: ['amountInCents must be a positive number'] });
    expect(await (await billingHandlers.replacePrice(request('PATCH', { amountInCents: 5990 }), PRICE_ID)).json()).toMatchObject({ message: 'amountInCents must be a positive number' });
    mock.onDelete(`${BACKEND}/admin/billing/products/${PRODUCT_ID}`).networkError();
    expect((await billingHandlers.archiveProduct(request('DELETE'), PRODUCT_ID)).status).toBe(503);
  });
});

describe('formulários e tela', () => {
  it('converte reais em centavos', () => {
    expect(parseBrlToCents('49,90')).toBe(4990);
    expect(parseBrlToCents('R$ 1.299,00')).toBe(129900);
    expect(parseBrlToCents('49.9')).toBe(4990);
    expect(parseBrlToCents('abc')).toBeNaN();
  });

  it('valida os campos do produto e converte reais em centavos', () => {
    const parsed = createProductSchema.parse({ code: 'analytics', name: 'Analytics', description: 'Acesso aos indicadores', amountInCents: '49,90' });
    expect(parsed).toMatchObject({ code: 'ANALYTICS', amountInCents: 4990 });
    expect(createProductSchema.safeParse({ ...parsed, code: 'ANALYTICS2' }).success).toBe(false);
    expect(createProductSchema.safeParse({ ...parsed, code: 'com espaço', amountInCents: '0' }).success).toBe(false);
  });

  it('aplica a substituição de preço nos dois formatos de resposta', () => {
    const sameId = applyReplacedPrice([product], PRICE_ID, { ...product.prices[0], amountInCents: 5990 });
    expect(sameId[0].prices).toEqual([expect.objectContaining({ id: PRICE_ID, amountInCents: 5990, active: true })]);
    const newId = applyReplacedPrice([product], PRICE_ID, { ...product.prices[0], id: 'novo', amountInCents: 5990 });
    expect(newId[0].prices.map((price) => [price.id, price.active])).toEqual([[PRICE_ID, false], ['novo', true]]);
  });

  it('arquiva sem remover o produto da lista', async () => {
    expect(archiveLocally([product], PRODUCT_ID, null)).toEqual([{
      ...product,
      active: false,
      prices: product.prices.map((price) => ({ ...price, active: false })),
    }]);
    const demo = createDemoBillingRepository(0);
    const [first] = await demo.listProducts();
    await demo.archiveProduct(first.id);
    const after = await demo.listProducts();
    expect(after.find((item) => item.id === first.id)).toMatchObject({ active: false });
    expect(after).toHaveLength(4);
  });
});
