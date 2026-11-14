import type { EditaisQuery, ListarEditaisResponse } from '../types';

export class ListarEditaisError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly requestId: string | null,
  ) {
    super(message);
    this.name = 'ListarEditaisError';
  }
}

function validarQuery(query: EditaisQuery) {
  if (!Number.isInteger(query.pagina) || query.pagina < 1) throw new Error('A página deve ser um inteiro a partir de 1.');
  if (!Number.isInteger(query.tamanho_pagina) || query.tamanho_pagina < 1 || query.tamanho_pagina > 100) throw new Error('O tamanho da página deve estar entre 1 e 100.');
  const busca = query.busca.trim();
  if (busca.length > 200 || (busca.length > 0 && busca.length < 1)) throw new Error('A busca deve ter até 200 caracteres.');
  for (const ano of [query.ano_publicacao, query.ano_compra]) {
    if (ano !== undefined && (!Number.isInteger(ano) || ano < 2000 || ano > 2100)) throw new Error('O ano deve estar entre 2000 e 2100.');
  }
}

export async function listarEditais(query: EditaisQuery, options: { signal: AbortSignal; forceRefresh?: boolean }): Promise<ListarEditaisResponse> {
  validarQuery(query);
  const params = new URLSearchParams({ pagina: String(query.pagina), tamanho_pagina: String(query.tamanho_pagina) });
  const busca = query.busca.trim();
  if (busca) params.set('busca', busca);
  if (query.ano_publicacao !== undefined) params.set('ano_publicacao', String(query.ano_publicacao));
  if (query.ano_compra !== undefined) params.set('ano_compra', String(query.ano_compra));

  const response = await fetch(`/api/editais?${params.toString()}`, {
    method: 'GET',
    signal: options.signal,
    cache: 'no-store',
    headers: options.forceRefresh ? { 'X-Refresh-Force': 'true' } : undefined,
  });
  if (!response.ok) {
    const requestId = response.headers.get('X-Request-ID');
    const message = response.status === 503
      ? 'Serviço temporariamente indisponível.'
      : response.status === 422
        ? 'O serviço não aceitou esta consulta.'
        : `Não foi possível listar os editais (HTTP ${response.status}).`;
    throw new ListarEditaisError(message, response.status, requestId);
  }
  return await response.json() as ListarEditaisResponse;
}
