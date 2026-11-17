import { ApiClientError } from '../../lib/http/api-client';

export type MoveConfirmation = {
  savedOpportunityId: string;
  stageId: string;
  updatedAt: string;
  stage?: { id: string; name: string };
};

export class UnexpectedMoveResponseError extends Error {}

export function confirmStageMove(value: unknown, savedOpportunityId: string, targetStageId: string): MoveConfirmation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new UnexpectedMoveResponseError();
  const result = value as Record<string, unknown>;
  if (result.savedOpportunityId !== savedOpportunityId || result.stageId !== targetStageId || typeof result.updatedAt !== 'string' || Number.isNaN(Date.parse(result.updatedAt))) {
    throw new UnexpectedMoveResponseError();
  }
  if (result.stage !== undefined && (!result.stage || typeof result.stage !== 'object' || (result.stage as Record<string, unknown>).id !== targetStageId)) {
    throw new UnexpectedMoveResponseError();
  }
  return result as MoveConfirmation;
}

export function moveFailureMessage(error: unknown, origin: string): { message: string; refetch: boolean; retry: boolean } {
  if (error instanceof UnexpectedMoveResponseError) return { message: 'Recebemos uma resposta inesperada. Por segurança, desfizemos a mudança.', refetch: false, retry: true };
  if (error instanceof ApiClientError) {
    if (error.status === 403) return { message: 'Você não tem permissão para mover editais.', refetch: false, retry: false };
    if (error.status === 404) return { message: 'Este edital não está mais disponível. Atualizamos a lista.', refetch: true, retry: false };
    if (error.status === 409 || error.status === 400 || error.status === 422) return { message: 'A etapa deste edital mudou. Atualizamos o quadro.', refetch: true, retry: false };
    if (error.status === 401) return { message: 'Sua sessão expirou. Entre novamente.', refetch: false, retry: false };
    const code = error.details && typeof error.details === 'object' ? (error.details as Record<string, unknown>).code : null;
    if (code === 'UPSTREAM_TIMEOUT' || code === 'UPSTREAM_UNAVAILABLE') return { message: `Sem conexão com o servidor. O edital voltou para ${origin}.`, refetch: false, retry: true };
  }
  if (error instanceof TypeError) return { message: `Sem conexão com o servidor. O edital voltou para ${origin}.`, refetch: false, retry: true };
  return { message: `Não foi possível mover o edital. Ele voltou para ${origin}. Tente novamente.`, refetch: false, retry: true };
}
