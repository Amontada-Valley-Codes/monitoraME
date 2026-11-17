import { describe, expect, it } from 'vitest';
import { visibleBoardCards } from './board-view';
import type { BoardCard, BoardColumn } from './saved-opportunities-board';

const card = (id: string, stageId: string): BoardCard => ({ savedOpportunityId: id, noticeId: `${id}/2026`, title: id, officialStatus: null, stageId, deadline: null, overdue: false, blocked: false, blockReason: null, lastActivityAt: '2026-11-17T12:00:00.000Z' });
const columns: BoardColumn[] = [
  { stage: { id: 'nova', name: 'Novas', order: 0, category: 'OPEN', isActive: true }, cards: [card('um', 'nova')], nextCursor: 'cursor' },
  { stage: { id: 'preparo', name: 'Preparando', order: 1, category: 'OPEN', isActive: true }, cards: [card('dois', 'preparo')], nextCursor: null },
];

describe('projeção do quadro', () => {
  it('agrupa as páginas por etapa sem duplicar cartões', () => {
    const view = visibleBoardCards(columns, { nova: { cards: [card('um', 'nova'), card('tres', 'nova')] } }, {});
    expect(view.forStage('nova').map((item) => item.savedOpportunityId)).toEqual(['um', 'tres']);
    expect(view.forStage('preparo').map((item) => item.savedOpportunityId)).toEqual(['dois']);
  });

  it('move imediatamente e volta à etapa original quando a projeção é removida', () => {
    const moved = visibleBoardCards(columns, {}, { um: 'preparo' });
    expect(moved.forStage('nova')).toEqual([]);
    expect(moved.forStage('preparo').map((item) => item.savedOpportunityId)).toEqual(['um', 'dois']);
    const reverted = visibleBoardCards(columns, {}, {});
    expect(reverted.forStage('nova').map((item) => item.savedOpportunityId)).toEqual(['um']);
  });

  it('não inventa etapa para cartão sem etapa válida', () => {
    const view = visibleBoardCards(columns, { nova: { cards: [card('sem-etapa', 'desconhecida')] } }, {});
    expect(view.forStage('nova').map((item) => item.savedOpportunityId)).toEqual(['um']);
    expect(view.forStage('preparo').map((item) => item.savedOpportunityId)).toEqual(['dois']);
  });

  it('mantém o cartão pendente durante um refetch que ainda não o trouxe', () => {
    const refreshed: BoardColumn[] = columns.map((column) => ({ ...column, cards: [] }));
    const pending = { um: card('um', 'nova') };
    expect(visibleBoardCards(refreshed, {}, { um: 'preparo' }, {}, pending).forStage('preparo').map((item) => item.savedOpportunityId)).toEqual(['um']);
  });
});
