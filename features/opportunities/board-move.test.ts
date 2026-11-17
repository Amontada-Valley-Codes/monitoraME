import { describe, expect, it } from 'vitest';
import { ApiClientError } from '../../lib/http/api-client';
import { confirmStageMove, moveFailureMessage, UnexpectedMoveResponseError } from './board-move';
import { visibleBoardCards } from './board-view';
import type { BoardCard, BoardColumn } from './saved-opportunities-board';

const origin = 'Novas';
const id = 'salvo-1';
const destination = 'preparo';
const response = { savedOpportunityId: id, stageId: destination, updatedAt: '2026-11-17T15:00:00.000Z', stage: { id: destination, name: 'Preparando' } };
const clientError = (status: number, code?: string) => new ApiClientError(status, 'Erro', 'req-1', code ? { code } : undefined);

describe('confirmação de movimentação', () => {
  it('aceita somente o edital e a etapa solicitados com versão válida', () => {
    expect(confirmStageMove(response, id, destination)).toEqual(response);
    for (const invalid of [undefined, null, {}, { ...response, savedOpportunityId: 'outro' }, { ...response, stageId: 'outra' }, { ...response, updatedAt: '' }, { ...response, stage: { id: 'outra' } }]) {
      expect(() => confirmStageMove(invalid, id, destination)).toThrow(UnexpectedMoveResponseError);
    }
  });

  it('usa a última confirmação depois de duas movimentações, mesmo se a segunda falhar', () => {
    const card: BoardCard = { savedOpportunityId: id, noticeId: 'pncp/2026', title: 'Edital', officialStatus: null, stageId: 'novas', deadline: null, overdue: false, blocked: false, blockReason: null, lastActivityAt: '2026-11-17T12:00:00.000Z' };
    const columns: BoardColumn[] = [
      { stage: { id: 'novas', name: 'Novas', order: 0, category: 'OPEN', isActive: true }, cards: [card], nextCursor: null },
      { stage: { id: destination, name: 'Preparando', order: 1, category: 'OPEN', isActive: true }, cards: [], nextCursor: null },
      { stage: { id: 'resultado', name: 'Resultado', order: 2, category: 'OPEN', isActive: true }, cards: [], nextCursor: null },
    ];
    const confirmed = { [id]: { ...card, stageId: confirmStageMove(response, id, destination).stageId, lastActivityAt: response.updatedAt } };
    expect(visibleBoardCards(columns, {}, { [id]: 'resultado' }, confirmed).forStage('resultado')).toHaveLength(1);
    const afterFailure = visibleBoardCards(columns, {}, {}, confirmed);
    expect(afterFailure.forStage(destination)[0].lastActivityAt).toBe(response.updatedAt);
    expect(afterFailure.forStage('novas')).toEqual([]);
  });
});

describe('mensagens de falha', () => {
  it.each([500, 503])('explica erro %s e permite nova tentativa', (status) => {
    expect(moveFailureMessage(clientError(status), origin)).toMatchObject({ message: expect.stringContaining('voltou para Novas'), retry: true });
  });
  it('distingue rede e timeout', () => {
    expect(moveFailureMessage(new TypeError('Failed to fetch'), origin).message).toMatch(/Sem conexão/);
    expect(moveFailureMessage(clientError(503, 'UPSTREAM_TIMEOUT'), origin).message).toMatch(/Sem conexão/);
  });
  it('trata 403, 404, 409 e resposta inesperada sem expor detalhes técnicos', () => {
    expect(moveFailureMessage(clientError(403), origin)).toMatchObject({ message: 'Você não tem permissão para mover editais.', retry: false });
    expect(moveFailureMessage(clientError(404), origin)).toMatchObject({ refetch: true, retry: false });
    expect(moveFailureMessage(clientError(409), origin)).toMatchObject({ refetch: true, retry: false });
    expect(moveFailureMessage(new UnexpectedMoveResponseError(), origin)).toMatchObject({ message: expect.stringContaining('resposta inesperada'), retry: true });
  });
});
