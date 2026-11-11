import { companyDemoFixture } from './demo-fixture';
import type { Opportunity } from './types';
import type { CompanyStageDto, OpportunityBoardDto, SavedOpportunityCardDto } from './board-types';

const stages: CompanyStageDto[] = [
  { id: 'stage-analysis', name: 'Em análise', order: 0, category: 'OPEN', isActive: true },
  { id: 'stage-interested', name: 'Interessada', order: 1, category: 'OPEN', isActive: true },
  { id: 'stage-preparing', name: 'Preparando documentação', order: 2, category: 'OPEN', isActive: true },
  { id: 'stage-confirmed', name: 'Participação confirmada', order: 3, category: 'OPEN', isActive: true },
  { id: 'stage-submitted', name: 'Proposta enviada (registro manual)', order: 4, category: 'OPEN', isActive: true },
  { id: 'stage-awaiting', name: 'Aguardando resultado', order: 5, category: 'OPEN', isActive: true },
  { id: 'stage-won', name: 'Vencedora', order: 6, category: 'WON', isActive: true },
  { id: 'stage-lost', name: 'Não vencedora', order: 7, category: 'LOST', isActive: true },
  { id: 'stage-archived', name: 'Encerrada internamente', order: 8, category: 'ARCHIVED', isActive: true },
];

const opportunityById = new Map<string, Opportunity>(companyDemoFixture.opportunities.map((item) => [item.id, item]));
const memberById = new Map(companyDemoFixture.people.map((member) => [member.id, member]));
const stageByLegacyId: Record<string, string> = {
  analysis: 'stage-analysis', interested: 'stage-interested', preparing: 'stage-preparing', confirmed: 'stage-confirmed',
  submitted: 'stage-submitted', awaiting: 'stage-awaiting', won: 'stage-won', partial: 'stage-won', lost: 'stage-lost',
  discarded: 'stage-archived', unconfirmed: 'stage-archived',
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function savedCard(item: (typeof companyDemoFixture.portfolio)[number]): SavedOpportunityCardDto | null {
  const opportunity = opportunityById.get(item.opportunityId);
  const stage = stages.find((candidate) => candidate.id === stageByLegacyId[item.stage]);
  if (!opportunity || !stage) return null;
  const assignee = item.assigneeId ? memberById.get(item.assigneeId) : undefined;
  const dueAt = item.internalDeadline ? `${item.internalDeadline}T17:00:00-03:00` : opportunity.closingDate;
  const updatedAt = item.history[0]?.at ?? null;
  const overdue = Boolean(dueAt && new Date(dueAt).getTime() < Date.now());
  const stalled = Boolean(updatedAt && Date.now() - new Date(updatedAt).getTime() > 14 * 24 * 60 * 60 * 1000);
  return {
    id: item.id,
    procurementId: opportunity.id,
    snapshot: { ...opportunity, deadline: opportunity.closingDate, organizationName: opportunity.organization, internalDeadline: item.internalDeadline },
    matchSnapshot: { eligibility: 'ELIGIBLE', compatibilityLevel: opportunity.matchScore >= 85 ? 'HIGH' : 'MEDIUM', score: opportunity.matchScore },
    status: item.archived ? 'ARCHIVED' : 'ACTIVE',
    stageId: stage.id,
    stage,
    assignee: assignee ? { id: assignee.id, name: assignee.name } : null,
    instruction: item.note?.text ?? null,
    dueAt,
    priority: item.id === 'pf-fortaleza' ? 'URGENT' : item.id === 'pf-caucaia' ? 'HIGH' : 'NORMAL',
    blocked: item.opportunityId === 'servidores-legado-2026',
    blockReason: item.opportunityId === 'servidores-legado-2026' ? 'Edital cancelado; revisar atualização oficial antes de qualquer ação.' : null,
    attention: { overdue, unassigned: !assignee, stalled, blocked: item.opportunityId === 'servidores-legado-2026' },
    updatedAt,
  };
}

const initialCards = companyDemoFixture.portfolio.map(savedCard).filter((item): item is SavedOpportunityCardDto => item !== null && item.status === 'ACTIVE');
const DEMO_BOARD_STORAGE_KEY = 'monitorame:demo-opportunities-board';
const DEMO_BOARD_GLOBAL_KEY = '__monitorameDemoOpportunityBoard';

type BoardGlobal = typeof globalThis & { [DEMO_BOARD_GLOBAL_KEY]?: SavedOpportunityCardDto[] };

function currentItems(): SavedOpportunityCardDto[] {
  try {
    if (typeof window === 'undefined') return ((globalThis as BoardGlobal)[DEMO_BOARD_GLOBAL_KEY] ?? initialCards).map((item) => ({ ...item }));
    const raw = window.localStorage.getItem(DEMO_BOARD_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : initialCards;
    return Array.isArray(parsed) ? parsed as SavedOpportunityCardDto[] : initialCards;
  } catch {
    return initialCards;
  }
}

function persistItems(next: SavedOpportunityCardDto[]) {
  if (typeof window !== 'undefined') window.localStorage.setItem(DEMO_BOARD_STORAGE_KEY, JSON.stringify(next));
  else (globalThis as BoardGlobal)[DEMO_BOARD_GLOBAL_KEY] = next.map((item) => ({ ...item }));
}

export function resetDemoBoard() {
  if (typeof window !== 'undefined') window.localStorage.removeItem(DEMO_BOARD_STORAGE_KEY);
  else delete (globalThis as BoardGlobal)[DEMO_BOARD_GLOBAL_KEY];
}

export const DEMO_BOARD_JSON: OpportunityBoardDto = { stages, items: initialCards, nextCursor: null };

export function getDemoBoard(): OpportunityBoardDto {
  return { stages: stages.filter((stage) => stage.isActive).map((stage) => ({ ...stage })), items: currentItems().map((item) => ({ ...item })), nextCursor: null };
}

function stableFilters(filters: Record<string, unknown>) {
  return JSON.stringify(Object.fromEntries(Object.entries(filters).sort(([left], [right]) => left.localeCompare(right))));
}

export function pageDemoBoard(limit: number, filters: Record<string, unknown> = {}, cursor?: string | null): OpportunityBoardDto {
  const board = getDemoBoard();
  let items = board.items.filter((item) => item.status === 'ACTIVE');
  const stageId = filters.stageId;
  const assigneeUserId = filters.assigneeUserId;
  const priority = filters.priority;
  if (typeof stageId === 'string') items = items.filter((item) => item.stageId === stageId);
  if (assigneeUserId === 'unassigned') items = items.filter((item) => item.assignee === null);
  else if (typeof assigneeUserId === 'string') items = items.filter((item) => item.assignee?.id === assigneeUserId);
  if (typeof priority === 'string') items = items.filter((item) => item.priority === priority);

  const signature = stableFilters(filters);
  const encodeCursor = (cursorStageId: string, offset: number, cursorSignature = signature) => btoa(JSON.stringify({ stageId: cursorStageId, offset, signature: cursorSignature }));
  if (typeof stageId === 'string') {
    let offset = 0;
    if (cursor) {
      try {
        const decoded = JSON.parse(atob(cursor)) as { stageId?: unknown; offset?: unknown; signature?: unknown };
        if (decoded.stageId !== stageId || decoded.signature !== signature || !Number.isSafeInteger(decoded.offset) || Number(decoded.offset) < 0 || Number(decoded.offset) > items.length) throw new Error();
        offset = Number(decoded.offset);
      } catch {
        throw new Error('Cursor incompatÃ­vel com a etapa ou os filtros atuais.');
      }
    }
    const page = items.slice(offset, offset + limit);
    const nextOffset = offset + page.length;
    const nextCursor = nextOffset < items.length ? encodeCursor(stageId, nextOffset) : null;
    return { ...board, items: page, nextCursor, cursorsByStage: { [stageId]: nextCursor }, totalsByStage: { [stageId]: items.length } };
  }

  if (cursor) throw new Error('Informe a etapa para continuar a paginaÃ§Ã£o do Kanban.');
  const activeStages = board.stages.filter((stage) => stage.isActive).sort((left, right) => left.order - right.order);
  const itemsByStage = Object.fromEntries(activeStages.map((stage) => [stage.id, items.filter((item) => item.stageId === stage.id)]));
  const cursorsByStage = Object.fromEntries(activeStages.map((stage) => [stage.id, itemsByStage[stage.id].length > limit ? encodeCursor(stage.id, limit, stableFilters({ ...filters, stageId: stage.id })) : null]));
  const totalsByStage = Object.fromEntries(activeStages.map((stage) => [stage.id, itemsByStage[stage.id].length]));
  const page = activeStages.flatMap((stage) => itemsByStage[stage.id].slice(0, limit));
  return { ...board, items: page, nextCursor: null, cursorsByStage, totalsByStage };
}

export function moveDemoBoardCard(id: string, targetStageId: string, expectedUpdatedAt?: string) {
  const items = currentItems();
  const current = items.find((item) => item.id === id);
  if (!current) return { conflict: true as const, board: getDemoBoard() };
  if (expectedUpdatedAt && current.updatedAt && expectedUpdatedAt !== current.updatedAt) return { conflict: true as const, board: getDemoBoard() };
  const stage = stages.find((candidate) => candidate.id === targetStageId && candidate.isActive);
  if (!stage) throw new Error('A etapa selecionada não está disponível.');
  const updatedAt = new Date().toISOString();
  persistItems(items.map((item) => item.id === id ? { ...item, stageId: stage.id, stage, updatedAt } : item));
  return { conflict: false as const, board: getDemoBoard() };
}

export function blockDemoBoardCard(id: string, blocked: boolean, reason?: string | null) {
  const items = currentItems();
  const current = items.find((item) => item.id === id);
  if (!current) return { conflict: true as const, board: getDemoBoard() };
  persistItems(items.map((item) => item.id === id ? {
    ...item,
    blocked,
    blockReason: blocked ? reason ?? current.blockReason : null,
    attention: { ...item.attention, blocked },
    updatedAt: new Date().toISOString(),
  } : item));
  return { conflict: false as const, board: getDemoBoard() };
}

export function opportunityFromBoardCard(card: SavedOpportunityCardDto): Opportunity | null {
  const candidate = record(card.snapshot);
  if (typeof candidate.id !== 'string' || typeof candidate.title !== 'string' || typeof candidate.organization !== 'string') return null;
  return candidate as unknown as Opportunity;
}
