import axios from 'axios';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { BACKEND_URL, accessTokenFrom, backendError, jsonError, privateHeaders, refreshSessionCookies } from '../company-access/infrastructure/backend.server';
import type { CheckoutResponse, CurrentSubscription, SubscriptionPlan } from './types';

const SESSION_EXPIRED = 'Sua sessão expirou. Entre novamente para continuar.';
const checkoutSchema = z.object({ planCode: z.string().trim().regex(/^[A-Z][A-Z0-9_]{1,39}$/, 'Plano inválido.') });

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

/** GET /subscriptions/plans — planos ativos do catálogo. */
export async function listPlansHandler(request: NextRequest) {
  const token = accessTokenFrom(request);
  if (!token) return jsonError(401, SESSION_EXPIRED);
  try {
    const { data } = await axios.get<SubscriptionPlan[]>(`${BACKEND_URL}/subscriptions/plans`, { timeout: 15_000, headers: auth(token) });
    return NextResponse.json({ plans: Array.isArray(data) ? data : [] }, { headers: privateHeaders });
  } catch (error) {
    return backendError(error, 'Não foi possível carregar os planos.');
  }
}

/** GET /subscriptions/me — assinatura e permissões da empresa. Sem plano (`planCode: null`) vira `null`. */
export async function currentSubscriptionHandler(request: NextRequest) {
  const token = accessTokenFrom(request);
  if (!token) return jsonError(401, SESSION_EXPIRED);
  try {
    const { data } = await axios.get<{ planCode: string | null; entitlements: string[]; userLimit: number | null } | null>(`${BACKEND_URL}/subscriptions/me`, { timeout: 15_000, headers: auth(token) });
    const subscription: CurrentSubscription | null = data?.planCode && Array.isArray(data.entitlements)
      ? { planCode: data.planCode, entitlements: data.entitlements, userLimit: data.userLimit ?? null }
      : null;
    return NextResponse.json({ subscription }, { headers: privateHeaders });
  } catch (error) {
    // 403: a conta ainda não é responsável por empresa; 404: empresa sem assinatura.
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status === 403 || status === 404) return NextResponse.json({ subscription: null }, { headers: privateHeaders });
    return backendError(error, 'Não foi possível consultar a assinatura.');
  }
}

/** Renova os tokens após a confirmação, para que a sessão passe a trazer as permissões da assinatura. */
export async function refreshSubscriptionSessionHandler(request: NextRequest) {
  const response = NextResponse.json({ refreshed: true }, { headers: privateHeaders });
  if (await refreshSessionCookies(request, response)) return response;
  return jsonError(401, SESSION_EXPIRED);
}

/**
 * POST /subscriptions/checkout — inicia o pagamento da conta autenticada e devolve o clientSecret do Stripe.
 * O retorno não ativa nada: a assinatura só muda de estado pelo webhook processado no backend.
 */
export async function checkoutHandler(request: NextRequest) {
  const token = accessTokenFrom(request);
  if (!token) return jsonError(401, SESSION_EXPIRED);

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(422, 'Selecione um plano válido.');

  const idempotencyKey = request.headers.get('idempotency-key');
  try {
    const { data, status } = await axios.post<CheckoutResponse>(`${BACKEND_URL}/subscriptions/checkout`, parsed.data, {
      timeout: 20_000,
      headers: { ...auth(token), ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}) },
    });
    if (!data?.clientSecret) return jsonError(502, 'O pagamento não pôde ser iniciado. Tente novamente em instantes.');
    return NextResponse.json(data, { status, headers: privateHeaders });
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    const detail = axios.isAxiosError(error) ? JSON.stringify(error.response?.data ?? '') : '';
    if (status === 400 && /company/i.test(detail)) {
      return jsonError(400, 'Cadastre a empresa vinculada à sua conta antes de assinar.', { code: 'COMPANY_REQUIRED' });
    }
    if (status === 403) return jsonError(403, 'Somente o responsável pela empresa pode contratar a assinatura.');
    if (status === 404) return jsonError(404, 'Este plano não está disponível no momento.');
    if (status === 409) return jsonError(409, 'Já existe uma assinatura ativa ou um pagamento em andamento para esta empresa.');
    if (status === 400 || status === 422) return jsonError(status, 'O pagamento não pôde ser iniciado. Tente novamente em instantes.');
    return backendError(error, 'Não foi possível iniciar o pagamento.');
  }
}
