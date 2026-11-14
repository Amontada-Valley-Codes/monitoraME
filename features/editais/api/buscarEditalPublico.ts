import type { EditalResumo } from '../types';
import { ListarEditaisError } from './listarEditais';

export async function buscarEditalPublico(externalId: string, signal: AbortSignal): Promise<EditalResumo> {
  const query = new URLSearchParams({ external_id: externalId });
  const response = await fetch(`/api/editais/detalhe?${query.toString()}`, { signal, cache: 'no-store' });
  if (!response.ok) {
    const message = response.status === 404 ? 'Este edital não foi encontrado.' : response.status === 503 ? 'Serviço temporariamente indisponível.' : `Não foi possível carregar o edital (HTTP ${response.status}).`;
    throw new ListarEditaisError(message, response.status, response.headers.get('X-Request-ID'));
  }
  return await response.json() as EditalResumo;
}
