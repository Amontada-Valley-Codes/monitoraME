'use client';

import { useQuery } from '@tanstack/react-query';
import { hasEntitlement } from './profiles';
import { SubscriptionApiError, subscriptionsApi } from './subscriptions-api';
import type { Entitlement, PlansCatalog } from './types';

export const SUBSCRIPTION_QUERY_KEY = ['subscriptions', 'me'] as const;

/** Planos ativos; falhas da API não substituem o catálogo por valores fictícios. */
export function usePlans() {
  return useQuery<PlansCatalog>({
    queryKey: ['subscriptions', 'plans'],
    queryFn: async () => {
      try {
        return { plans: await subscriptionsApi.listPlans(), source: 'api' };
      } catch (error) {
        const status = error instanceof SubscriptionApiError ? error.status : 0;
        return { plans: [], source: 'demo', status, message: error instanceof Error ? error.message : 'Planos indisponíveis.' };
      }
    },
  });
}

/**
 * Assinatura e permissões da conta, conforme o backend. Serve só para orientar a interface:
 * cada operação restrita continua sendo validada no servidor.
 */
export function useSubscription() {
  const query = useQuery({
    queryKey: SUBSCRIPTION_QUERY_KEY,
    queryFn: async () => {
      try {
        return await subscriptionsApi.current();
      } catch (error) {
        if (error instanceof SubscriptionApiError && error.status === 401) return null;
        throw error;
      }
    },
  });
  return {
    subscription: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    can: (entitlement: Entitlement) => hasEntitlement(query.data ?? null, entitlement),
  };
}
