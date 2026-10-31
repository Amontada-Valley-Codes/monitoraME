import { refreshSessionAcrossTabs, SessionRefreshError } from '../../shared/auth/refresh-lock';
import type { CheckoutResponse, CurrentSubscription, SubscriptionPlan } from './types';

export class SubscriptionApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

/**
 * Chama as rotas internas; em sessão expirada, renova uma vez e repete a chamada. A renovação é a compartilhada
 * entre abas: renovações paralelas reutilizariam o mesmo refresh token, e o backend encerra a sessão nesse caso.
 */
async function request<T>(input: string, init: RequestInit, fallback: string): Promise<T> {
  const send = () => fetch(input, { ...init, credentials: 'same-origin', cache: 'no-store' });
  let response = await send().catch(() => null);
  if (response?.status === 401) {
    try {
      await refreshSessionAcrossTabs();
      response = await send().catch(() => null);
    } catch (error) {
      // A sessão continua válida: só não foi possível renová-la porque o backend está fora do ar.
      const status = error instanceof SessionRefreshError ? error.status : 0;
      if (status === 0 || status >= 500) throw new SubscriptionApiError(503, 'Serviço temporariamente indisponível. Tente novamente em instantes.');
    }
  }
  if (!response) throw new SubscriptionApiError(0, 'Sem conexão. Verifique a internet e tente novamente.');
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new SubscriptionApiError(response.status, typeof body.message === 'string' ? body.message : fallback, typeof body.code === 'string' ? body.code : undefined);
  }
  return body as T;
}

export const subscriptionsApi = {
  async listPlans() {
    const body = await request<{ plans: SubscriptionPlan[] }>('/api/subscriptions/plans', { method: 'GET' }, 'Não foi possível carregar os planos.');
    return body.plans;
  },

  async current() {
    const body = await request<{ subscription: CurrentSubscription | null }>('/api/subscriptions/me', { method: 'GET' }, 'Não foi possível consultar a assinatura.');
    return body.subscription;
  },

  /** Renova o token para que ele passe a trazer as permissões da assinatura confirmada. */
  async refreshSession() {
    const response = await fetch('/api/subscriptions/session', { method: 'POST', credentials: 'same-origin', cache: 'no-store' }).catch(() => null);
    return Boolean(response?.ok);
  },

  /** A rota interna só responde com sucesso quando o backend devolve o clientSecret. */
  checkout(planCode: string, idempotencyKey: string) {
    return request<CheckoutResponse & { clientSecret: string }>(
      '/api/subscriptions/checkout',
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey }, body: JSON.stringify({ planCode }) },
      'Não foi possível iniciar o pagamento.',
    );
  },
};

const checkoutKey = (planCode: string) => `subscriptions:checkout:${planCode}`;

/** Mantém a mesma chave enquanto a tentativa de pagamento do plano não for concluída, evitando cobranças duplicadas. */
export function checkoutIdempotencyKey(planCode: string) {
  try {
    const stored = sessionStorage.getItem(checkoutKey(planCode));
    if (stored) return stored;
    const key = crypto.randomUUID();
    sessionStorage.setItem(checkoutKey(planCode), key);
    return key;
  } catch {
    return crypto.randomUUID();
  }
}

export function clearCheckoutIdempotencyKey(planCode: string) {
  try {
    sessionStorage.removeItem(checkoutKey(planCode));
  } catch {
    // Sem armazenamento, cada tentativa já usa uma chave nova.
  }
}
