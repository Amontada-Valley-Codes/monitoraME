import type { AdminDirectoryPage, AdminDirectoryResource, AdminDirectorySubscription } from './types';

export class AdminDirectoryApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function listAdminDirectory<T>(
  resource: AdminDirectoryResource,
  params: { page: number; perPage: number; subscription?: AdminDirectorySubscription },
  signal?: AbortSignal,
): Promise<AdminDirectoryPage<T>> {
  const query = new URLSearchParams({ page: String(params.page), perPage: String(params.perPage) });
  if (resource === 'companies') query.set('subscription', params.subscription ?? 'all');

  const response = await fetch(`/api/admin/${resource}?${query}`, {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
  }).catch((error: unknown) => {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new AdminDirectoryApiError(0, 'Sem conexão. Verifique a internet e tente novamente.');
  });
  const result = await response.json().catch(() => null) as { data?: unknown; meta?: unknown; message?: unknown } | null;
  if (!response.ok) {
    const message = typeof result?.message === 'string' ? result.message : 'Não foi possível carregar os dados administrativos.';
    throw new AdminDirectoryApiError(response.status, message);
  }
  if (!Array.isArray(result?.data) || !result.meta || typeof result.meta !== 'object') {
    throw new AdminDirectoryApiError(502, 'A API retornou uma página em formato inesperado.');
  }
  const meta = result.meta as Record<string, unknown>;
  if (['page', 'perPage', 'total', 'totalPages'].some((key) => typeof meta[key] !== 'number' || !Number.isInteger(meta[key]) || (meta[key] as number) < 0)
    || Number(meta.page) < 1 || Number(meta.perPage) < 1) {
    throw new AdminDirectoryApiError(502, 'A API retornou metadados de paginação inválidos.');
  }
  return result as AdminDirectoryPage<T>;
}
