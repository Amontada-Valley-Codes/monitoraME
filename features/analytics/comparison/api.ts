'use client';

import { AnalyticsApiError, commitmentsHttp } from '../commitments/api';
import type { ComparisonQuery, ComparisonResponse } from './types';
import { comparisonQuerySchema } from './schema';

export async function fetchComparison(query: ComparisonQuery, signal?: AbortSignal): Promise<ComparisonResponse> {
  try {
    const parsed = comparisonQuerySchema.safeParse(query);
    if (!parsed.success) throw new AnalyticsApiError(400, 'Escolha de 2 a 4 municípios diferentes e um exercício.');
    // `commitmentsHttp` repete a chave para cada item: codigo_municipio_tce=010&codigo_municipio_tce=004.
    const response = await commitmentsHttp.get<ComparisonResponse>('/analytics/tce/comparisons', {
      params: parsed.data,
      signal,
    });
    return response.data;
  } catch (error) {
    if (error instanceof AnalyticsApiError) throw error;
    const candidate = error as { response?: { status?: number; data?: { error?: { code?: string; message?: string; request_id?: string } }; headers?: Record<string, string> }; message?: string };
    const payload = candidate.response?.data?.error;
    throw new AnalyticsApiError(
      candidate.response?.status ?? 0,
      payload?.message ?? candidate.message ?? 'Sem conexão.',
      payload?.code,
      candidate.response?.headers?.['x-request-id'] ?? payload?.request_id,
    );
  }
}
