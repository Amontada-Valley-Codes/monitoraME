import axios, { type Method } from 'axios';
import { NextResponse, type NextRequest } from 'next/server';
import type { z } from 'zod';
import { getBackendApiUrl } from '../../../lib/http/service-urls.server';
import { canManageCompanies, parseAdminRole } from '../rules';
import { readRoleClaim } from '../server/admin-access';
import {
  billingIdSchema,
  createPriceBodySchema,
  createProductBodySchema,
  replacePriceBodySchema,
  updateProductSchema,
} from './schemas';

const BACKEND_URL = getBackendApiUrl();
const headers = { 'cache-control': 'private, no-store' };

const fail = (status: number, message: string, fields?: { path: string; message: string }[]) =>
  NextResponse.json({ message, ...(fields ? { fields } : {}) }, { status, headers });

/** Bloqueia no servidor quem não é administrador. O backend continua validando cada operação. */
function requireAdmin(request: NextRequest): { token: string } | NextResponse {
  const token = request.cookies.get('access_token')?.value;
  if (!token) return fail(401, 'Sua sessão expirou. Entre novamente para continuar.');
  if (!canManageCompanies(parseAdminRole(readRoleClaim(token)))) return fail(403, 'Operação restrita a administradores.');
  return { token };
}

function validId(id: string) {
  return billingIdSchema.safeParse(id).success ? null : fail(400, 'Identificador inválido.');
}

async function readBody<T>(request: NextRequest, schema: z.ZodType<T>): Promise<{ data: T } | NextResponse> {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (parsed.success) return { data: parsed.data };
  return fail(422, 'Revise os campos destacados.', parsed.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })));
}

function translate(error: unknown) {
  if (!axios.isAxiosError(error) || !error.response) return fail(503, 'Serviço de billing indisponível. Tente novamente em instantes.');
  const { status, data } = error.response as { status: number; data?: { message?: unknown } };
  const message = Array.isArray(data?.message) ? data.message.join(' ') : typeof data?.message === 'string' ? data.message : null;
  if (status === 401) return fail(401, 'Sua sessão expirou. Entre novamente para continuar.');
  if (status === 403) return fail(403, 'Operação restrita a administradores.');
  if (status === 404) return fail(404, 'Produto ou preço não encontrado. Atualize a lista.');
  if (status === 409) return fail(409, message ?? 'Já existe um produto com este código.');
  if (status === 400 || status === 422) return fail(status, message ?? 'Dados recusados pela API. Revise os campos.');
  return fail(502, 'O serviço de billing não conseguiu concluir a operação.');
}

async function forward(request: NextRequest, method: Method, path: string, body?: unknown) {
  const auth = requireAdmin(request);
  if (auth instanceof NextResponse) return auth;
  try {
    const response = await axios.request({ method, url: `${BACKEND_URL}${path}`, data: body, timeout: 20_000, headers: { Authorization: `Bearer ${auth.token}` } });
    return NextResponse.json(response.data ?? null, { status: response.status === 204 ? 200 : response.status, headers });
  } catch (error) {
    return translate(error);
  }
}

const id = (value: string) => encodeURIComponent(value);

export const billingHandlers = {
  /** Não há listagem administrativa: o catálogo vem de GET /subscriptions/plans (somente produtos ativos). */
  list: (request: NextRequest) => forward(request, 'GET', '/subscriptions/plans'),
  listArchived: (request: NextRequest) => forward(request, 'GET', '/admin/billing/products/archived'),

  async createProduct(request: NextRequest) {
    const auth = requireAdmin(request);
    if (auth instanceof NextResponse) return auth;
    const body = await readBody(request, createProductBodySchema);
    return body instanceof NextResponse ? body : forward(request, 'POST', '/admin/billing/products', body.data);
  },

  async createPrice(request: NextRequest, productId: string) {
    const blocked = guard(request, productId);
    if (blocked) return blocked;
    const body = await readBody(request, createPriceBodySchema);
    return body instanceof NextResponse ? body : forward(request, 'POST', `/admin/billing/products/${id(productId)}/prices`, body.data);
  },

  async updateProduct(request: NextRequest, productId: string) {
    const blocked = guard(request, productId);
    if (blocked) return blocked;
    const body = await readBody(request, updateProductSchema);
    return body instanceof NextResponse ? body : forward(request, 'PATCH', `/admin/billing/products/${id(productId)}`, body.data);
  },

  /** A API arquiva (active=false); a interface nunca trata como exclusão definitiva. */
  archiveProduct(request: NextRequest, productId: string) {
    return guard(request, productId) ?? forward(request, 'DELETE', `/admin/billing/products/${id(productId)}`);
  },

  restoreProduct(request: NextRequest, productId: string) {
    return guard(request, productId) ?? forward(request, 'PATCH', `/admin/billing/products/${id(productId)}/restore`);
  },

  permanentlyDeleteProduct(request: NextRequest, productId: string) {
    return guard(request, productId) ?? forward(request, 'DELETE', `/admin/billing/products/${id(productId)}/permanent`);
  },

  async replacePrice(request: NextRequest, priceId: string) {
    const blocked = guard(request, priceId);
    if (blocked) return blocked;
    const body = await readBody(request, replacePriceBodySchema);
    return body instanceof NextResponse ? body : forward(request, 'PATCH', `/admin/billing/prices/${id(priceId)}`, body.data);
  },
};

/** Primeiro a permissão, depois o identificador da rota. */
function guard(request: NextRequest, value: string) {
  const auth = requireAdmin(request);
  return auth instanceof NextResponse ? auth : validId(value);
}
