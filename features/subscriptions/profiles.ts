import type { CurrentSubscription, Entitlement, PlansCatalog, SubscriptionPlan, SubscriptionPrice } from './types';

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

export type PlanAvailability =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'unavailable' }
  | { status: 'available'; plan: SubscriptionPlan; price: SubscriptionPrice };

/** Estado do card de um perfil. O catálogo demonstrativo indica falha na API, então não oferece contratação. */
export const planAvailability = (catalog: PlansCatalog | undefined, profile: SubscriptionProfile): PlanAvailability => {
  if (!catalog) return { status: 'loading' };
  if (catalog.source === 'demo') return { status: 'error' };
  const plan = planForProfile(catalog.plans, profile);
  const price = plan ? chargedPrice(plan) : null;
  return plan && price ? { status: 'available', plan, price } : { status: 'unavailable' };
};

/** Nome do plano atual para exibição; usa o código quando o plano não está no catálogo ativo. */
export const planName = (catalog: PlansCatalog | undefined, code: string) =>
  (catalog?.source === 'api' ? catalog.plans.find((plan) => plan.code === code)?.name : undefined) ?? code;

export const profileForPlanCode =(code: string): SubscriptionProfile | null =>
  (Object.keys(SUBSCRIPTION_PROFILES) as SubscriptionProfile[]).find((profile) => SUBSCRIPTION_PROFILES[profile].planCodes.includes(code)) ?? null;

export const hasEntitlement = (subscription: CurrentSubscription | null, entitlement: Entitlement) =>
  Boolean(subscription?.entitlements.includes(entitlement));
