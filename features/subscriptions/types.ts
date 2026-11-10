/** Respostas de /subscriptions/* (formato confirmado no mapeamento do backend). */
export type SubscriptionInterval = 'month' | 'year';
export type Entitlement = 'ANALYTICS' | 'OPPORTUNITIES';

export type SubscriptionPrice = {
  id: string;
  productId: string;
  stripePriceId: string;
  amountInCents: number;
  currency: 'BRL';
  interval: SubscriptionInterval;
  active: boolean;
};

export type SubscriptionPlan = {
  id: string;
  code: string;
  stripeProductId: string;
  name: string;
  description: string;
  active: boolean;
  /** Limite de contas da empresa, incluindo o proprietário; `null` quando não há limite definido. */
  userLimit: number | null;
  prices: SubscriptionPrice[];
};

/** Catálogo da API; `demo` sinaliza falha e não contém preços de contratação. */
export type PlansCatalog =
  | { plans: SubscriptionPlan[]; source: 'api' }

  | { plans: SubscriptionPlan[]; source: 'demo'; status: number; message: string };

/** POST /subscriptions/checkout — o status inicial é sempre PENDING; quem ativa a assinatura é o webhook. */
export type CheckoutResponse = {
  subscriptionId?: string;
  paymentAttemptId: string;
  status: string;
  clientSecret: string | null;
};

/** GET /subscriptions/me — a rota interna devolve `null` quando a conta ainda não tem assinatura. */
export type CurrentSubscription = {
  planCode: string;
  entitlements: string[];
  userLimit: number | null;
};
