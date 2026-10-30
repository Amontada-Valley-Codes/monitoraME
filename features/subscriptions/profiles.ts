import type { CurrentSubscription, Entitlement, SubscriptionPlan, SubscriptionPrice } from './types';

export type SubscriptionProfile = 'gestor' | 'empresa';

type ProfileConfig = {
  label: string;
  description: string;
  module: string;
  modulePath: string;
  entitlement: Entitlement;
  /** Códigos de plano oferecidos ao perfil, em ordem de preferência. */
  planCodes: string[];
};

/**
 * Perfil → módulo liberado (fluxograma do produto): gestor público recebe o Módulo Analítico
 * e empresa recebe o Módulo Oportunidades. Os códigos de plano devem acompanhar o catálogo do backend.
 */
export const SUBSCRIPTION_PROFILES: Record<SubscriptionProfile, ProfileConfig> = {
  gestor: {
    label: 'Gestor público',
    description: 'Para prefeituras e órgãos que acompanham indicadores de compras públicas do território.',
    module: 'Módulo Analítico',
    modulePath: '/analitico',
    entitlement: 'ANALYTICS',
    planCodes: ['ANALYTICS'],
  },
  empresa: {
    label: 'Empresa',
    description: 'Para empresas que buscam oportunidades de licitação compatíveis com seu negócio.',
    module: 'Módulo Oportunidades',
    modulePath: '/oportunidades',
    entitlement: 'OPPORTUNITIES',
    planCodes: ['OPPORTUNITIES'],
  },
};

export const isSubscriptionProfile = (value: unknown): value is SubscriptionProfile =>
  typeof value === 'string' && value in SUBSCRIPTION_PROFILES;

export const planForProfile = (plans: SubscriptionPlan[], profile: SubscriptionProfile) =>
  SUBSCRIPTION_PROFILES[profile].planCodes
    .map((code) => plans.find((plan) => plan.active && plan.code === code && chargedPrice(plan)))
    .find(Boolean) ?? null;

/** Preço que será cobrado: o checkout recebe só o código do plano, então vale o preço ativo (mensal, quando houver). */
export const chargedPrice = (plan: SubscriptionPlan): SubscriptionPrice | null => {
  const active = plan.prices.filter((price) => price.active);
  return active.find((price) => price.interval === 'month') ?? active[0] ?? null;
};

export const profileForPlanCode = (code: string): SubscriptionProfile | null =>
  (Object.keys(SUBSCRIPTION_PROFILES) as SubscriptionProfile[]).find((profile) => SUBSCRIPTION_PROFILES[profile].planCodes.includes(code)) ?? null;

export const hasEntitlement = (subscription: CurrentSubscription | null, entitlement: Entitlement) =>
  Boolean(subscription?.entitlements.includes(entitlement));
