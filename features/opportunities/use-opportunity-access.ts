'use client';

import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/http/api-client';
import type { OpportunityAccessDto } from './access-types';

export const OPPORTUNITY_ACCESS_QUERY_KEY = ['opportunities', 'access'] as const;

export function useOpportunityAccess(enabled = true) {
  const query = useQuery({
    queryKey: OPPORTUNITY_ACCESS_QUERY_KEY,
    queryFn: () => apiRequest<OpportunityAccessDto>('/api/opportunities/access'),
    staleTime: 30_000,
    retry: false,
    enabled,
  });

  return {
    access: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
