import { describe, expect, it } from 'vitest';
import { getDemoBoard, moveDemoBoardCard, pageDemoBoard, resetDemoBoard } from './board-repository';
import { listDemoOpportunities } from './list-repository';

describe('listDemoOpportunities', () => {
  it('returns only saved active opportunities and supports stage groups', () => {
    const result = listDemoOpportunities({ groupBy: 'stage', limit: 100 });
    expect(result.groups?.length).toBeGreaterThan(0);
    expect(result.groups?.flatMap((group) => group.items).every((item) => item.status === 'ACTIVE')).toBe(true);
    expect(result.groups?.some((group) => group.total === 0)).toBe(true);
    expect(result.page.total).toBe(result.summary.total);
  });

  it('sorts and pages without duplicate ids', () => {
    const first = listDemoOpportunities({ limit: 2, sort: [{ field: 'deadline', direction: 'asc' }] });
    expect(first.page.nextCursor).toBeTruthy();
    const second = listDemoOpportunities({ limit: 2, sort: [{ field: 'deadline', direction: 'asc' }], cursor: first.page.nextCursor! });
    const ids = [...(first.items ?? []), ...(second.items ?? [])].map((item) => item.savedOpportunityId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('rejects a cursor when filters or sort change', () => {
    const first = listDemoOpportunities({ limit: 1, filters: { search: '' }, sort: [{ field: 'deadline', direction: 'asc' }] });
    expect(() => listDemoOpportunities({ limit: 1, filters: { search: 'prefeitura' }, sort: [{ field: 'deadline', direction: 'asc' }], cursor: first.page.nextCursor! })).toThrow(/cursor/i);
  });

  it('returns only permitted requested columns', () => {
    const result = listDemoOpportunities({ columns: ['name', 'attention', 'invented' as never] });
    expect(result.columns).toEqual(['name', 'attention']);
  });

  it('persists board mutations between demo API requests', () => {
    const initial = getDemoBoard();
    const card = initial.items[0];
    const nextStage = initial.stages.find((stage) => stage.id !== card.stageId)!;
    try {
      moveDemoBoardCard(card.id, nextStage.id, card.updatedAt ?? undefined);
      expect(getDemoBoard().items.find((item) => item.id === card.id)?.stageId).toBe(nextStage.id);
    } finally {
      resetDemoBoard();
    }
  });

  it('paginates each active Kanban stage with its own filter-bound cursor', () => {
    resetDemoBoard();
    const initialBody = pageDemoBoard(1);
    expect(initialBody.stages.every((stage) => stage.isActive)).toBe(true);
    expect(initialBody.items.some((card) => card.stageId === 'stage-preparing')).toBe(true);
    const cursor = initialBody.cursorsByStage?.['stage-preparing'];
    expect(cursor).toBeTruthy();

    const next = pageDemoBoard(1, { stageId: 'stage-preparing' }, cursor);
    expect(next.items).toHaveLength(1);
    expect(next.items[0].stageId).toBe('stage-preparing');
    expect(next.items[0].id).not.toBe(initialBody.items.find((card) => card.stageId === 'stage-preparing')?.id);

    expect(() => pageDemoBoard(1, { stageId: 'stage-analysis' }, cursor)).toThrow(/cursor/i);
    resetDemoBoard();
  });

  it('keeps internal deadline empty when a saved opportunity has no internal deadline', () => {
    const savedWithoutInternalDeadline = getDemoBoard().items.find((item) => !item.snapshot.internalDeadline);
    expect(savedWithoutInternalDeadline).toBeDefined();
    const result = listDemoOpportunities({ limit: 100 });
    expect(result.items?.find((item) => item.savedOpportunityId === savedWithoutInternalDeadline?.id)?.internalDeadline).toBeNull();
  });
});
