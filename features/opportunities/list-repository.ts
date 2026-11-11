import { getDemoBoard } from './board-repository';
import type { OpportunityListColumn, OpportunityListItemDto, OpportunityListQueryDto, OpportunityListResponseDto } from './board-types';

export const OPPORTUNITY_LIST_COLUMNS: OpportunityListColumn[] = ['name', 'assignee', 'stage', 'organizationName', 'municipality', 'publishedAt', 'deadline', 'internalDeadline', 'priority', 'officialStatus', 'compatibility', 'instruction', 'attention'];

function text(value: unknown): string | null { return typeof value === 'string' ? value : null; }
function compatibility(card: ReturnType<typeof getDemoBoard>['items'][number]) {
  const match = card.matchSnapshot;
  if (!match) return null;
  return text(match.compatibilityLevel) ?? text(match.eligibility);
}

function toListItem(card: ReturnType<typeof getDemoBoard>['items'][number]): OpportunityListItemDto {
  const snapshot = card.snapshot;
  return {
    id: card.id,
    savedOpportunityId: card.id,
    noticeId: card.procurementId,
    name: text(snapshot.title) ?? text(snapshot.name) ?? 'Edital sem título',
    stage: card.stage,
    assignee: card.assignee,
    organizationName: text(snapshot.organizationName) ?? text(snapshot.organization),
    municipality: text(snapshot.city) ?? text(snapshot.municipality),
    publishedAt: text(snapshot.publishedAt),
    deadline: text(snapshot.deadline) ?? card.dueAt,
    internalDeadline: text(snapshot.internalDeadline),
    priority: card.priority,
    status: card.status,
    officialStatus: text(snapshot.officialStatus) ?? text(snapshot.status),
    compatibility: compatibility(card),
    instruction: card.instruction,
    attention: card.attention,
  };
}

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${stable(item)}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}

export function listDemoOpportunities(query: OpportunityListQueryDto): OpportunityListResponseDto {
  const requestedColumns = query.columns?.length ? query.columns.filter((column) => OPPORTUNITY_LIST_COLUMNS.includes(column)) : OPPORTUNITY_LIST_COLUMNS;
  const columns = requestedColumns.length ? [...new Set(requestedColumns)] : [...OPPORTUNITY_LIST_COLUMNS];
  const filters = query.filters ?? {};
  const limit = Math.min(100, Math.max(1, query.limit ?? 30));
  const signature = stable({ filters, sort: query.sort ?? [], groupBy: query.groupBy ?? null, columns });
  const board = getDemoBoard();
  let items = board.items.filter((card) => card.status === 'ACTIVE').map(toListItem);
  const stageId = filters.stageId;
  const assigneeId = filters.assigneeUserId;
  const priority = filters.priority;
  const officialStatus = filters.officialStatus;
  const search = text(filters.search)?.trim().toLocaleLowerCase('pt-BR');
  if (typeof stageId === 'string') items = items.filter((item) => item.stage.id === stageId);
  if (assigneeId === 'unassigned') items = items.filter((item) => item.assignee === null);
  else if (typeof assigneeId === 'string') items = items.filter((item) => item.assignee?.id === assigneeId);
  if (typeof priority === 'string') items = items.filter((item) => item.priority === priority);
  if (typeof officialStatus === 'string') items = items.filter((item) => item.officialStatus?.toLowerCase() === officialStatus.toLowerCase());
  if (search) items = items.filter((item) => `${item.name} ${item.organizationName ?? ''} ${item.municipality ?? ''}`.toLocaleLowerCase('pt-BR').includes(search));

  for (const sort of [...(query.sort ?? [])].reverse()) {
    items.sort((left, right) => {
      const get = (item: OpportunityListItemDto): string | number => {
        switch (sort.field) {
          case 'createdAt': return item.publishedAt ?? '';
          case 'deadline': return item.deadline ?? '';
          case 'internalDeadline': return item.internalDeadline ?? '';
          case 'priority': return ({ URGENT: 4, HIGH: 3, NORMAL: 2, LOW: 1 } as Record<string, number>)[item.priority ?? ''] ?? 0;
          case 'stage': return item.stage.order;
          case 'assignee': return item.assignee?.name ?? '';
        }
      };
      const a = get(left); const b = get(right);
      const compared = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'pt-BR');
      return sort.direction === 'asc' ? compared : -compared;
    });
  }

  const total = items.length;
  const offsetFromCursor = (cursor: string | undefined) => {
    if (!cursor) return 0;
    try {
      const decoded = JSON.parse(atob(cursor)) as { signature?: string; offset?: number };
      return decoded.signature === signature && Number.isSafeInteger(decoded.offset) && (decoded.offset ?? -1) >= 0 ? decoded.offset! : -1;
    } catch { return -1; }
  };
  const offset = offsetFromCursor(query.cursor);
  if (offset < 0) throw new Error('O cursor não corresponde aos filtros, colunas e ordenação atuais.');
  const pageItems = items.slice(offset, offset + limit);
  const nextOffset = offset + pageItems.length;
  const nextCursor = nextOffset < total ? btoa(JSON.stringify({ signature, offset: nextOffset })) : null;
  const groups = board.stages.filter((stage) => stage.isActive).sort((a, b) => a.order - b.order).map((stage) => {
    const groupItems = pageItems.filter((item) => item.stage.id === stage.id);
    return { stage, items: groupItems, total: items.filter((item) => item.stage.id === stage.id).length };
  });
  const summary = {
    total,
    overdue: items.filter((item) => item.attention.overdue).length,
    unassigned: items.filter((item) => item.attention.unassigned).length,
    stalled: items.filter((item) => item.attention.stalled).length,
    blocked: items.filter((item) => item.attention.blocked).length,
  };
  return { ...(query.groupBy === 'stage' ? { groups } : { items: pageItems }), page: { nextCursor, total }, summary, columns };
}
