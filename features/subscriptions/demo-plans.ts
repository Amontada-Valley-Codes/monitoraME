import type { SubscriptionPlan } from './types';

/** Catálogo demonstrativo, exibido apenas quando a API de planos não responde. Não permite contratação. */
export const demoPlans: SubscriptionPlan[] = [
  {
    id: 'demo-analytics', code: 'ANALYTICS', stripeProductId: 'prod_demo_analytics', name: 'Analítico', active: true, userLimit: 5,
    description: 'Indicadores de despesas empenhadas, recortes municipais e comparação territorial.',
    prices: [{ id: 'demo-analytics-month', productId: 'demo-analytics', stripePriceId: 'price_demo_analytics', amountInCents: 4990, currency: 'BRL', interval: 'month', active: true }],
  },
  {
    id: 'demo-opportunities', code: 'OPPORTUNITIES', stripeProductId: 'prod_demo_opportunities', name: 'Oportunidades', active: true, userLimit: 5,
    description: 'Radar de editais do PNCP com compatibilidade, alertas e carteira de oportunidades.',
    prices: [{ id: 'demo-opportunities-month', productId: 'demo-opportunities', stripePriceId: 'price_demo_opportunities', amountInCents: 7990, currency: 'BRL', interval: 'month', active: true }],
  },
];
