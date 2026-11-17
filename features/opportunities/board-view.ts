import type { BoardCard, BoardColumn } from './saved-opportunities-board';

export function visibleBoardCards(
  columns: BoardColumn[],
  pages: Record<string, { cards: BoardCard[] }>,
  optimistic: Record<string, string>,
  confirmed: Record<string, BoardCard> = {},
  pending: Record<string, BoardCard> = {},
  archived: ReadonlySet<string> = new Set(),
) {
  const all = [...columns.flatMap((column) => [...column.cards, ...(pages[column.stage.id]?.cards ?? [])]), ...Object.values(confirmed), ...Object.values(pending)];
  const unique = all.filter((card, index) => all.findIndex((candidate) => candidate.savedOpportunityId === card.savedOpportunityId) === index)
    .map((card) => confirmed[card.savedOpportunityId] ?? pending[card.savedOpportunityId] ?? card);
  return {
    all: unique,
    forStage: (stageId: string) => unique.filter((card) => !archived.has(card.savedOpportunityId) && (optimistic[card.savedOpportunityId] ?? card.stageId) === stageId),
  };
}
