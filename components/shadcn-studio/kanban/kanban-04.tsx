'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertTriangle, Ban, CalendarClock, Check, CircleAlert, Clock3, Columns3, GripVertical, List, LockKeyhole, RefreshCw, UserRound, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiRequest, ApiClientError } from '@/lib/http/api-client';
import { cn } from '@/lib/utils';
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanItem, KanbanItemHandle, KanbanOverlay } from '@/components/ui/kanban';
import type { BlockRequestDto, CompanyStageDto, MoveStageRequestDto, OpportunityBoardDto, OpportunityListColumn, OpportunityListItemDto, OpportunityListQueryDto, OpportunityListResponseDto, OpportunityListSort, SavedOpportunityCardDto } from '@/features/opportunities/board-types';
import { OPPORTUNITY_LIST_COLUMNS } from '@/features/opportunities/list-repository';
import { opportunityFromBoardCard } from '@/features/opportunities/board-repository';

const BOARD_KEY = ['opportunities', 'board'] as const;
const BOARD_INVALIDATION_KEYS = [BOARD_KEY, ['opportunities', 'list'], ['opportunities', 'calendar'], ['opportunities', 'history']] as const;
type BoardView = 'list' | 'kanban';
type Columns = Record<string, SavedOpportunityCardDto[]>;
const DEFAULT_LIST_COLUMNS: OpportunityListColumn[] = ['name', 'stage', 'officialStatus', 'compatibility', 'assignee', 'deadline', 'priority', 'attention'];
const COLUMN_LABELS: Record<OpportunityListColumn, string> = { name: 'Oportunidade', assignee: 'ResponsÃ¡vel', stage: 'Etapa interna', organizationName: 'Ã“rgÃ£o', municipality: 'MunicÃ­pio', publishedAt: 'PublicaÃ§Ã£o', deadline: 'Prazo oficial', internalDeadline: 'Prazo interno', priority: 'Prioridade', officialStatus: 'Status PNCP', compatibility: 'Compatibilidade', instruction: 'InstruÃ§Ã£o', attention: 'AtenÃ§Ã£o' };

function listQueryString(query: OpportunityListQueryDto) {
  const params = new URLSearchParams();
  params.set('limit', String(query.limit ?? 30));
  params.set('columns', (query.columns ?? DEFAULT_LIST_COLUMNS).join(','));
  if (query.filters && Object.keys(query.filters).length) params.set('filters', JSON.stringify(query.filters));
  if (query.sort?.length) params.set('sort', JSON.stringify(query.sort));
  if (query.groupBy) params.set('groupBy', query.groupBy);
  if (query.cursor) params.set('cursor', query.cursor);
  return params.toString();
}

function displayListValue(column: OpportunityListColumn, item: OpportunityListItemDto) {
  switch (column) {
    case 'name': return item.name;
    case 'assignee': return item.assignee?.name ?? 'Sem responsÃ¡vel';
    case 'stage': return item.stage.name;
    case 'organizationName': return item.organizationName ?? 'NÃ£o informado';
    case 'municipality': return item.municipality ?? 'NÃ£o informado';
    case 'publishedAt': return dateLabel(item.publishedAt);
    case 'deadline': return dateLabel(item.deadline);
    case 'internalDeadline': return dateLabel(item.internalDeadline);
    case 'priority': return item.priority ?? 'NÃ£o definida';
    case 'officialStatus': return item.officialStatus ?? 'NÃ£o informada';
    case 'compatibility': return item.compatibility ?? 'NÃ£o informada';
    case 'instruction': return item.instruction ?? 'â€”';
    case 'attention': return [item.attention.overdue && 'Prazo vencido', item.attention.unassigned && 'Sem responsÃ¡vel', item.attention.blocked && 'Bloqueada', item.attention.stalled && 'Parada'].filter(Boolean).join(' Â· ') || 'Sem alertas';
  }
}

function columnsFromBoard(board: OpportunityBoardDto): Columns {
  const columns: Columns = Object.fromEntries(board.stages.filter((stage) => stage.isActive).sort((a, b) => a.order - b.order).map((stage) => [stage.id, []]));
  for (const item of board.items) if (item.status === 'ACTIVE' && columns[item.stageId]) columns[item.stageId].push(item);
  return columns;
}

function idempotencyKey() {
  return crypto.randomUUID();
}

function titleOf(card: SavedOpportunityCardDto) {
  const snapshot = card.snapshot;
  return typeof snapshot.title === 'string' ? snapshot.title : typeof snapshot.name === 'string' ? snapshot.name : 'Edital sem tÃ­tulo';
}

function organizationOf(card: SavedOpportunityCardDto) {
  const snapshot = card.snapshot;
  return typeof snapshot.organizationName === 'string' ? snapshot.organizationName : typeof snapshot.organization === 'string' ? snapshot.organization : 'Ã“rgÃ£o nÃ£o informado';
}

function matchOf(card: SavedOpportunityCardDto) {
  const match = card.matchSnapshot;
  if (!match) return 'NÃ£o informada';
  if (typeof match.compatibilityLevel === 'string') return ({ HIGH: 'Alta', MEDIUM: 'MÃ©dia', LOW: 'Baixa' } as Record<string, string>)[match.compatibilityLevel] ?? match.compatibilityLevel;
  if (typeof match.eligibility === 'string') return ({ ELIGIBLE: 'ElegÃ­vel', INELIGIBLE: 'NÃ£o elegÃ­vel', NOT_CONFIRMED: 'NÃ£o confirmada' } as Record<string, string>)[match.eligibility] ?? match.eligibility;
  return 'NÃ£o informada';
}

function dateLabel(value: string | null) {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Sem prazo';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: value.includes('T') ? 'short' : undefined }).format(new Date(value));
}

function stageIsAllowed(card: SavedOpportunityCardDto, stage: CompanyStageDto) {
  const status = card.snapshot.status;
  if (status === 'revoked' || status === 'cancelled') return stage.category === 'LOST' || stage.category === 'ARCHIVED';
  if (status === 'suspended') return stage.category !== 'WON';
  return true;
}

function AttentionBadges({ card }: { card: SavedOpportunityCardDto }) {
  const markers = ([
    card.attention.overdue && { label: 'Prazo vencido', icon: AlertTriangle, className: 'border-destructive/25 bg-destructive/10 text-destructive' },
    card.attention.unassigned && { label: 'Sem responsÃ¡vel', icon: UserRound, className: 'border-warning/30 bg-warning-soft text-warning' },
    card.attention.stalled && { label: 'Parado hÃ¡ mais de 14 dias', icon: Clock3, className: 'border-warning/30 bg-warning-soft text-warning' },
    card.blocked && { label: 'Bloqueado', icon: LockKeyhole, className: 'border-destructive/25 bg-destructive/10 text-destructive' },
  ].filter(Boolean)) as { label: string; icon: typeof AlertTriangle; className: string }[];
  if (!markers.length) return <span className="inline-flex items-center gap-1 text-[11px] text-success"><Check className="size-3.5" />Sem alertas</span>;
  return <div className="flex flex-wrap gap-1">{markers.map(({ label, icon: Icon, className }) => <Badge key={label} variant="outline" className={cn('gap-1 px-1.5 py-0.5 text-[10px]', className)}><Icon className="size-3" aria-hidden="true" />{label}</Badge>)}</div>;
}

function BoardCard({ card, stages, overlay = false, onOpen, onBlock, onMove }: { card: SavedOpportunityCardDto; stages: CompanyStageDto[]; overlay?: boolean; onOpen?: (card: SavedOpportunityCardDto) => void; onBlock?: (card: SavedOpportunityCardDto) => void; onMove?: (card: SavedOpportunityCardDto, stageId: string) => void }) {
  const [showAllStages, setShowAllStages] = useState(false);
  const currentStage = stages.find((stage) => stage.id === card.stageId);
  const allowedStages = stages.filter((stage) => stage.isActive && stageIsAllowed(card, stage));
  return <KanbanItem value={card.id} className="min-w-0">
    <article className={cn('relative rounded-xl border bg-card p-3 shadow-xs transition-[border-color,box-shadow] focus-within:border-brand/30', !overlay && 'hover:shadow-sm', card.blocked && 'border-destructive/30')}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1"><Badge variant="secondary" className="text-[10px]">Etapa: {currentStage?.name ?? 'IndisponÃ­vel'}</Badge><Badge variant="outline" className="text-[10px]">Oficial: {String(card.snapshot.officialStatus ?? card.snapshot.status ?? 'NÃ£o informado')}</Badge></div>
        {!overlay && <KanbanItemHandle><button type="button" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Arrastar ${titleOf(card)}`}><GripVertical className="size-4" aria-hidden="true" /></button></KanbanItemHandle>}
      </div>
      <button type="button" disabled={overlay} onClick={() => onOpen?.(card)} className="mt-2 block w-full rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{titleOf(card)}</h3><p className="mt-1 truncate text-xs text-muted-foreground">{organizationOf(card)}</p>
      </button>
      <div className="mt-3 space-y-2 border-t pt-3 text-xs">
        <p className="flex items-center gap-2 text-muted-foreground"><CalendarClock className="size-3.5 shrink-0" /><span>Prazo: <time dateTime={card.dueAt ?? undefined} className={card.attention.overdue ? 'font-semibold text-destructive' : ''}>{dateLabel(card.dueAt)}</time></span></p>
        <p className="flex items-center gap-2 text-muted-foreground"><UserRound className="size-3.5 shrink-0" /><span>{card.assignee?.name ?? 'Sem responsÃ¡vel'}</span></p>
        <p className="text-muted-foreground">Prioridade: <span className="font-medium text-foreground">{card.priority ? ({ LOW: 'Baixa', NORMAL: 'Normal', HIGH: 'Alta', URGENT: 'Urgente' } as const)[card.priority] : 'NÃ£o definida'}</span></p>
        {card.instruction && <p className="line-clamp-2 text-muted-foreground" title={card.instruction}>InstruÃ§Ã£o: <span className="text-foreground">{card.instruction}</span></p>}
        {card.blockReason && <p className="line-clamp-2 text-destructive">Motivo: {card.blockReason}</p>}
        <AttentionBadges card={card} />
        <p className="text-muted-foreground">Compatibilidade: <span className="font-medium text-foreground">{matchOf(card)}</span></p>
      </div>
      {!overlay && <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
        <Button type="button" size="sm" variant="outline" className="h-8" onClick={() => setShowAllStages((value) => !value)} aria-expanded={showAllStages}>Mover</Button>
        <Button type="button" size="sm" variant={card.blocked ? 'secondary' : 'outline'} className="h-8" onClick={() => onBlock?.(card)}>{card.blocked ? <><X className="size-3.5" />Desbloquear</> : <><Ban className="size-3.5" />Bloquear</>}</Button>
        <Button asChild type="button" size="sm" variant="ghost" className="ml-auto h-8"><Link href={`/oportunidades/${encodeURIComponent(card.procurementId)}`}>Ver edital</Link></Button>
      </div>}
      {showAllStages && <div className="mt-2 space-y-1 rounded-lg bg-muted/40 p-2" aria-label="Etapas permitidas">
        {allowedStages.filter((stage) => stage.id !== card.stageId).map((stage) => <Button key={stage.id} type="button" variant="ghost" size="sm" className="h-8 w-full justify-start" onClick={() => { setShowAllStages(false); onMove?.(card, stage.id); }}>{stage.name}</Button>)}
        {allowedStages.length <= 1 && <p className="px-2 py-1 text-xs text-muted-foreground">Nenhuma outra etapa permitida pelo status oficial.</p>}
      </div>}
    </article>
  </KanbanItem>;
}

function StageColumn({ stage, cards, stages, overlay = false, onOpen, onBlock, onMove }: { stage: CompanyStageDto; cards: SavedOpportunityCardDto[]; stages: CompanyStageDto[]; overlay?: boolean; onOpen?: (card: SavedOpportunityCardDto) => void; onBlock?: (card: SavedOpportunityCardDto) => void; onMove?: (card: SavedOpportunityCardDto, stageId: string) => void }) {
  return <KanbanColumn value={stage.id} className="min-w-0 snap-start">
    <section className="flex min-h-[28rem] flex-col rounded-xl border bg-muted/35 p-2">
      <header className="rounded-lg bg-card p-3 shadow-xs"><div className="flex items-center justify-between gap-2"><h2 className="truncate text-sm font-semibold" title={stage.name}>{stage.name}</h2><Badge variant="secondary" className="tabular-nums">{cards.length}</Badge></div><p className="mt-1 text-[11px] text-muted-foreground">Etapa interna Â· {stage.category}</p></header>
      <KanbanColumnContent value={stage.id} className="mt-2 flex flex-1 flex-col gap-2">
        {cards.map((card) => <BoardCard key={card.id} card={card} stages={stages} overlay={overlay} onOpen={onOpen} onBlock={onBlock} onMove={onMove} />)}
        {!cards.length && !overlay && <div className="flex min-h-28 flex-1 items-center justify-center rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">Nenhuma oportunidade nesta etapa</div>}
      </KanbanColumnContent>
    </section>
  </KanbanColumn>;
}

function OpportunityListTable({ loading, error, result, items, groups, columns, grouped, sort, onSort, onColumnsChange, onGroupChange, onLoadMore, loadingMore, onRetry, onReset, onOpen }: {
  loading: boolean; error: string | null; result: OpportunityListResponseDto | null; items: OpportunityListItemDto[]; groups: OpportunityListResponseDto['groups']; columns: OpportunityListColumn[]; grouped: boolean; sort: OpportunityListSort[]; onSort: (field: OpportunityListSort['field']) => void; onColumnsChange: (columns: OpportunityListColumn[]) => void; onGroupChange: (grouped: boolean) => void; onLoadMore: () => void; loadingMore: boolean; onRetry: () => void; onReset: () => void; onOpen: (item: OpportunityListItemDto) => void;
}) {
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const renderRow = (item: OpportunityListItemDto) => <tr key={item.savedOpportunityId} className={cn('border-t transition-colors hover:bg-muted/30', item.attention.overdue && 'bg-destructive/[0.035]')}>
    {columns.map((column) => <td key={column} className="max-w-64 px-3 py-3 align-top">{column === 'name' ? <button type="button" className="block max-w-64 text-left font-medium hover:underline" onClick={() => onOpen(item)}>{displayListValue(column, item)}</button> : column === 'attention' ? <AttentionBadges card={{ attention: item.attention, blocked: item.attention.blocked } as SavedOpportunityCardDto} /> : <span className={cn((column === 'deadline' || column === 'internalDeadline') && item.attention.overdue && 'font-semibold text-destructive')}>{displayListValue(column, item)}</span>}</td>)}
  </tr>;
  const renderTable = (rows: OpportunityListItemDto[]) => <div className="overflow-x-auto"><table className="w-full min-w-max text-left text-xs"><thead className="sticky top-0 bg-muted/50"><tr>{columns.map((column) => <th key={column} className="whitespace-nowrap px-3 py-2.5 font-semibold">{['deadline', 'internalDeadline', 'priority', 'stage', 'assignee'].includes(column) ? <button type="button" className="inline-flex items-center gap-1 hover:text-brand" onClick={() => onSort(({ deadline: 'deadline', internalDeadline: 'internalDeadline', priority: 'priority', stage: 'stage', assignee: 'assignee' } as const)[column as 'deadline' | 'internalDeadline' | 'priority' | 'stage' | 'assignee'])}>{COLUMN_LABELS[column]}{sort[0]?.field === column ? sort[0].direction === 'asc' ? ' â†‘' : ' â†“' : ''}</button> : COLUMN_LABELS[column]}</th>)}</tr></thead><tbody>{rows.map(renderRow)}</tbody></table>{!rows.length && <p className="px-4 py-8 text-center text-sm text-muted-foreground">Nenhuma oportunidade neste grupo.</p>}</div>;
  if (loading && !result) return <div className="space-y-3 rounded-xl border p-4" role="status" aria-label="Carregando lista"><div className="h-8 animate-pulse rounded bg-muted" /><div className="h-48 animate-pulse rounded bg-muted" /></div>;
  if (error && !result) return <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center"><CircleAlert className="size-8 text-destructive" /><p className="text-sm">{error}</p><div className="flex gap-2"><Button type="button" variant="outline" onClick={onRetry}>Tentar novamente</Button><Button type="button" variant="ghost" onClick={onReset}>Limpar filtros</Button></div></div>;
  const total = result?.summary.total ?? 0;
  const summary = result?.summary;
  return <section className="space-y-3" aria-label="Lista da carteira de oportunidades">
    {summary && <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[
      ['Prazo vencido', summary.overdue, 'text-destructive'], ['Sem responsÃ¡vel', summary.unassigned, 'text-warning'], ['Bloqueadas', summary.blocked, 'text-destructive'], ['Paradas', summary.stalled, 'text-warning'],
    ].map(([label, value, tone]) => <div key={String(label)} className="rounded-lg border bg-card px-3 py-2"><p className="text-[11px] text-muted-foreground">{label}</p><p className={cn('text-lg font-semibold tabular-nums', tone)}>{value}</p></div>)}</div>}
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-2"><p className="px-2 text-xs text-muted-foreground">{items.length} de {total} oportunidades salvas</p><div className="flex flex-wrap gap-2"><Button type="button" variant={grouped ? 'secondary' : 'outline'} size="sm" aria-pressed={grouped} onClick={() => onGroupChange(!grouped)}>Agrupar por etapa</Button><Button type="button" variant="outline" size="sm" aria-expanded={columnsOpen} onClick={() => setColumnsOpen((value) => !value)}>Colunas</Button><Button type="button" variant="outline" size="sm" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((value) => !value)}>Filtros</Button></div></div>
    {columnsOpen && <fieldset className="rounded-xl border bg-card p-3"><legend className="px-1 text-xs font-semibold">Colunas visÃ­veis</legend><div className="flex flex-wrap gap-x-4 gap-y-2">{OPPORTUNITY_LIST_COLUMNS.map((column) => <label key={column} className="inline-flex items-center gap-2 text-xs"><input type="checkbox" checked={columns.includes(column)} onChange={(event) => onColumnsChange(event.target.checked ? [...columns, column] : columns.filter((item) => item !== column))} />{COLUMN_LABELS[column]}</label>)}</div></fieldset>}
    {filtersOpen && <p className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">Filtros ativos sÃ£o preservados: pesquisa por tÃ­tulo/Ã³rgÃ£o, responsÃ¡vel e prioridade. A ordenaÃ§Ã£o tambÃ©m acompanha a paginaÃ§Ã£o.</p>}
    {error && <div role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-xs text-destructive">{error}<Button type="button" size="sm" variant="ghost" className="ml-2" onClick={onRetry}>Tentar novamente</Button></div>}
    {total === 0 ? <div className="rounded-xl border border-dashed px-4 py-12 text-center"><p className="font-medium">Nenhuma oportunidade encontrada</p><p className="mt-1 text-sm text-muted-foreground">Ajuste os filtros ou limpe a pesquisa para consultar a carteira.</p><Button type="button" variant="outline" size="sm" className="mt-3" onClick={onReset}>Limpar filtros</Button></div> : grouped ? <div className="space-y-3">{(groups ?? []).map((group) => <section key={group.stage.id} className="overflow-hidden rounded-xl border bg-card"><header className="flex items-center justify-between gap-2 bg-muted/40 px-3 py-2.5"><h2 className="text-sm font-semibold">{group.stage.name}<span className="ml-2 text-[10px] font-normal text-muted-foreground">Etapa interna</span></h2><Badge variant="secondary">{group.total}</Badge></header>{renderTable(group.items)}</section>)}</div> : <div className="overflow-hidden rounded-xl border bg-card">{renderTable(items)}</div>}
    {result?.page.nextCursor && <div className="flex justify-center"><Button type="button" variant="outline" disabled={loadingMore} onClick={onLoadMore}>{loadingMore ? 'Carregandoâ€¦' : 'Carregar mais'}</Button></div>}
  </section>;
}

export default function SavedOpportunitiesKanban() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<BoardView>('kanban');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [blockTarget, setBlockTarget] = useState<SavedOpportunityCardDto | null>(null);
  const [blockReason, setBlockReason] = useState('');
  const [search, setSearch] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [groupByStage, setGroupByStage] = useState(false);
  const [listColumns, setListColumns] = useState<OpportunityListColumn[]>(DEFAULT_LIST_COLUMNS);
  const [sort, setSort] = useState<OpportunityListSort[]>([{ field: 'deadline', direction: 'asc' }]);
  const [listCursor, setListCursor] = useState<string | null>(null);
  const [listPages, setListPages] = useState<OpportunityListResponseDto[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [stageCursors, setStageCursors] = useState<Record<string, string | null>>({});
  const [loadingStage, setLoadingStage] = useState<string | null>(null);
  const boardQuery = useQuery({ queryKey: BOARD_KEY, queryFn: () => apiRequest<OpportunityBoardDto>('/api/opportunities/board', { query: { limit: 30 } }), staleTime: 0 });
  const board = boardQuery.data;
  const listFilters = useMemo(() => ({ ...(search.trim() ? { search: search.trim() } : {}), ...(assigneeFilter !== 'all' ? { assigneeUserId: assigneeFilter } : {}), ...(priorityFilter !== 'all' ? { priority: priorityFilter } : {}) }), [search, assigneeFilter, priorityFilter]);
  const listRequest = useMemo<OpportunityListQueryDto>(() => ({ filters: listFilters, sort, columns: listColumns, ...(groupByStage ? { groupBy: 'stage' as const } : {}), limit: 30 }), [listFilters, sort, listColumns, groupByStage]);
  const listSignature = useMemo(() => listQueryString(listRequest), [listRequest]);
  const [appliedListSignature, setAppliedListSignature] = useState(listSignature);
  const listQuery = useQuery({
    queryKey: ['opportunities', 'list', listSignature],
    queryFn: () => apiRequest<OpportunityListResponseDto>('/api/opportunities/list', { query: new URLSearchParams(listQueryString(listRequest)) }),
    enabled: view === 'list',
  });
  const listResults = listQuery.data ? [listQuery.data, ...listPages] : listPages;
  const listItems = listResults.flatMap((result) => result.items ?? result.groups?.flatMap((group) => group.items) ?? []);
  const listGroups = [...new Map(listResults.flatMap((result) => result.groups ?? []).map((group) => [group.stage.id, group] as const))]
    .map(([stageId, latestGroup]) => ({
      ...latestGroup,
      items: listResults.flatMap((result) => result.groups?.find((group) => group.stage.id === stageId)?.items ?? [])
        .filter((item, index, items) => items.findIndex((candidate) => candidate.savedOpportunityId === item.savedOpportunityId) === index),
    }))
    .sort((left, right) => left.stage.order - right.stage.order);
  const activeListCursor = listPages.length ? listCursor : listQuery.data?.page.nextCursor ?? listCursor;
  if (appliedListSignature !== listSignature) {
    setAppliedListSignature(listSignature);
    setListCursor(null);
    setListPages([]);
    setListError(null);
  }
  const filteredBoard = useMemo(() => {
    if (!board) return null;
    const query = search.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
    const matches = (card: SavedOpportunityCardDto) => {
      const content = `${titleOf(card)} ${organizationOf(card)}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
      return (!query || content.includes(query))
        && (assigneeFilter === 'all' || (assigneeFilter === 'unassigned' ? card.assignee === null : card.assignee?.id === assigneeFilter))
        && (priorityFilter === 'all' || card.priority === priorityFilter);
    };
    return { ...board, items: board.items.filter(matches) };
  }, [board, search, assigneeFilter, priorityFilter]);
  const columns = useMemo(() => filteredBoard ? columnsFromBoard(filteredBoard) : {}, [filteredBoard]);
  const cards = useMemo(() => Object.values(columns).flat(), [columns]);
  const selected = cards.find((card) => card.id === selectedId) ?? null;
  const conflict = (error: unknown) => error instanceof ApiClientError && error.status === 409;
  const refreshAfterMutation = async (next: OpportunityBoardDto) => {
    queryClient.setQueryData(BOARD_KEY, next);
    setStageCursors(next.cursorsByStage ?? {});
    setListPages([]);
    setListCursor(null);
    setListError(null);
    await Promise.all(BOARD_INVALIDATION_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  };
  const moveMutation = useMutation({
    mutationFn: ({ card, targetStageId }: { card: SavedOpportunityCardDto; targetStageId: string }) => apiRequest<{ board: OpportunityBoardDto }>('/api/opportunities/saved/' + encodeURIComponent(card.id) + '/stage', {
      method: 'PATCH', headers: { 'Idempotency-Key': idempotencyKey() }, body: { targetStageId, ...(card.updatedAt ? { expectedUpdatedAt: card.updatedAt } : {}) } satisfies MoveStageRequestDto,
    }),
    onSuccess: async ({ board: next }) => { await refreshAfterMutation(next); toast.success('Etapa atualizada.'); },
    onError: async (error) => {
      if (conflict(error)) { await boardQuery.refetch(); toast.error('Este cartÃ£o mudou em outra atualizaÃ§Ã£o. O quadro foi recarregado.'); }
      else toast.error('NÃ£o foi possÃ­vel mover o cartÃ£o. Tente novamente.');
    },
  });
  const blockMutation = useMutation({
    mutationFn: ({ card, body }: { card: SavedOpportunityCardDto; body: BlockRequestDto }) => apiRequest<{ board: OpportunityBoardDto }>('/api/opportunities/saved/' + encodeURIComponent(card.id) + '/block', {
      method: 'PATCH', headers: { 'Idempotency-Key': idempotencyKey() }, body,
    }),
    onSuccess: async ({ board: next }) => { await refreshAfterMutation(next); setBlockTarget(null); setBlockReason(''); toast.success('Bloqueio atualizado.'); },
    onError: async (error) => {
      if (conflict(error)) { await boardQuery.refetch(); toast.error('Este cartÃ£o mudou em outra atualizaÃ§Ã£o. O quadro foi recarregado.'); }
      else toast.error('NÃ£o foi possÃ­vel atualizar o bloqueio. Tente novamente.');
    },
  });
  const performMove = (card: SavedOpportunityCardDto, stageId: string) => {
    const stage = board?.stages.find((candidate) => candidate.id === stageId);
    if (!stage || !stageIsAllowed(card, stage) || card.stageId === stageId) return;
    moveMutation.mutate({ card, targetStageId: stage.id });
  };
  const onDragChange = (next: Columns) => {
    const moved = Object.entries(next).flatMap(([stageId, column]) => column.filter((card) => card.stageId !== stageId).map((card) => ({ card, stageId })))[0];
    if (moved) performMove(moved.card, moved.stageId);
  };
  const stageForCard = (card: SavedOpportunityCardDto) => board?.stages.find((stage) => stage.id === card.stageId);
  const loadMore = async (stage: CompanyStageDto) => {
    const cursor = stageCursors[stage.id] ?? board?.cursorsByStage?.[stage.id] ?? null;
    if (!cursor) return;
    setLoadingStage(stage.id);
    try {
      const next = await apiRequest<OpportunityBoardDto>('/api/opportunities/board', { query: { limit: 30, cursor, filters: JSON.stringify({ stageId: stage.id }) } });
      queryClient.setQueryData<OpportunityBoardDto>(BOARD_KEY, (current) => current ? {
        ...current,
        items: [...current.items, ...next.items.filter((item) => item.stageId === stage.id && !current.items.some((existing) => existing.id === item.id))],
        cursorsByStage: { ...(current.cursorsByStage ?? {}), [stage.id]: next.nextCursor },
      } : next);
      setStageCursors((current) => ({ ...current, [stage.id]: next.nextCursor }));
    } catch { toast.error('NÃ£o foi possÃ­vel carregar mais cartÃµes desta etapa.'); }
    finally { setLoadingStage(null); }
  };
  const fetchListPage = async (cursor: string) => {
    if (listLoading) return;
    setListLoading(true); setListError(null);
    try {
      const result = await apiRequest<OpportunityListResponseDto>('/api/opportunities/list', { query: new URLSearchParams(listQueryString({ ...listRequest, cursor })) });
      setListPages((pages) => [...pages, result]);
      setListCursor(result.page.nextCursor);
    } catch (error) {
      setListError(error instanceof Error ? error.message : 'NÃ£o foi possÃ­vel carregar mais oportunidades.');
    } finally { setListLoading(false); }
  };
  const changeListCriteria = (change: () => void) => { change(); };
  const toggleSort = (field: OpportunityListSort['field']) => changeListCriteria(() => setSort((current) => [{ field, direction: current[0]?.field === field && current[0].direction === 'asc' ? 'desc' : 'asc' }]));
  const selectedOpportunity = selected ? opportunityFromBoardCard(selected) : null;

  if (boardQuery.isLoading) return <div className="space-y-3" role="status" aria-label="Carregando carteira"><div className="h-10 animate-pulse rounded-lg bg-muted" /><div className="flex gap-3 overflow-hidden">{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-96 min-w-64 animate-pulse rounded-xl bg-muted" />)}</div></div>;
  if (boardQuery.isError || !board) return <div className="mx-auto flex min-h-80 max-w-lg flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center"><CircleAlert className="size-8 text-destructive" aria-hidden="true" /><h2 className="font-semibold">NÃ£o foi possÃ­vel carregar a carteira</h2><p className="text-sm text-muted-foreground">Confira sua conexÃ£o e tente carregar o quadro novamente.</p><Button type="button" variant="outline" onClick={() => void boardQuery.refetch()}><RefreshCw />Tentar novamente</Button></div>;

  return <>
    <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><p className="text-xs text-muted-foreground">{cards.length} oportunidades salvas Â· dados demonstrativos, sem conexÃ£o ao backend</p><div className="flex flex-wrap items-end gap-2"><label className="text-xs text-muted-foreground">Buscar<input value={search} onChange={(event) => setSearch(event.target.value)} className="mt-1 block h-9 w-44 rounded-md border bg-background px-3 text-sm text-foreground" placeholder="TÃ­tulo ou Ã³rgÃ£o" /></label><label className="text-xs text-muted-foreground">ResponsÃ¡vel<select value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)} className="mt-1 block h-9 rounded-md border bg-background px-2 text-sm text-foreground"><option value="all">Todos</option><option value="unassigned">Sem responsÃ¡vel</option>{[...new Map(board.items.flatMap((card) => card.assignee ? [[card.assignee.id, card.assignee.name] as const] : [])).entries()].map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label><label className="text-xs text-muted-foreground">Prioridade<select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} className="mt-1 block h-9 rounded-md border bg-background px-2 text-sm text-foreground"><option value="all">Todas</option>{(['URGENT', 'HIGH', 'NORMAL', 'LOW'] as const).map((priority) => <option key={priority} value={priority}>{priority}</option>)}</select></label><div className="inline-flex rounded-lg border bg-background p-0.5" role="group" aria-label="VisualizaÃ§Ã£o das oportunidades salvas"><Button type="button" size="sm" className="h-8 min-h-8! gap-1.5 px-2.5" variant={view === 'list' ? 'secondary' : 'ghost'} aria-pressed={view === 'list'} onClick={() => setView('list')}><List className="size-4" aria-hidden="true" />Lista</Button><Button type="button" size="sm" className="h-8 min-h-8! gap-1.5 px-2.5" variant={view === 'kanban' ? 'secondary' : 'ghost'} aria-pressed={view === 'kanban'} onClick={() => setView('kanban')}><Columns3 className="size-4" aria-hidden="true" />Kanban</Button></div></div></div>
    {view === 'list' ? <OpportunityListTable loading={listQuery.isLoading} error={listError ?? (listQuery.isError ? 'NÃ£o foi possÃ­vel carregar a lista da carteira.' : null)} result={listResults.at(-1) ?? null} items={listItems} groups={listGroups} columns={listColumns} grouped={groupByStage} sort={sort} onSort={toggleSort} onColumnsChange={setListColumns} onGroupChange={setGroupByStage} onLoadMore={() => activeListCursor && void fetchListPage(activeListCursor)} loadingMore={listLoading} onRetry={() => listError && activeListCursor ? void fetchListPage(activeListCursor) : void listQuery.refetch()} onReset={() => { setSearch(''); setAssigneeFilter('all'); setPriorityFilter('all'); setListCursor(null); setListPages([]); setListError(null); }} onOpen={(item) => { const matching = cards.find((card) => card.id === item.savedOpportunityId); if (matching) setSelectedId(matching.id); }} /> : !cards.length ? <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/20 px-6 text-center"><span className="flex size-12 items-center justify-center rounded-full bg-secondary"><List className="size-5" /></span><h2 className="mt-4 font-semibold">{board.items.length ? 'Nenhum edital corresponde aos filtros' : 'Nenhum edital salvo'}</h2><p className="mt-1 max-w-sm text-sm text-muted-foreground">{board.items.length ? 'Ajuste ou limpe os filtros para ver os cartÃµes da carteira.' : 'Salve uma oportunidade para comeÃ§ar a organizÃ¡-la neste quadro.'}</p>{!board.items.length && <Button asChild className="mt-5"><Link href="/oportunidades">Explorar oportunidades</Link></Button>}</div> : <Kanban value={columns} onValueChange={onDragChange} getItemValue={(item) => item.id} className="saved-kanban snap-x snap-mandatory overflow-x-auto overscroll-x-contain pb-4"><KanbanBoard className="saved-kanban-board grid w-max grid-flow-col gap-2 sm:w-max sm:grid-flow-col sm:gap-3">{board.stages.filter((stage) => stage.isActive).sort((a, b) => a.order - b.order).map((stage) => <div key={stage.id} className="flex w-72 shrink-0 flex-col gap-2"><StageColumn stage={stage} cards={columns[stage.id] ?? []} stages={board.stages} onOpen={(card) => setSelectedId(card.id)} onBlock={(card) => { setBlockTarget(card); setBlockReason(card.blockReason ?? ''); }} onMove={performMove} />{(stageCursors[stage.id] ?? board.cursorsByStage?.[stage.id]) && <Button type="button" variant="outline" size="sm" disabled={loadingStage === stage.id} onClick={() => void loadMore(stage)}>{loadingStage === stage.id ? 'Carregandoâ€¦' : 'Carregar mais desta etapa'}</Button>}</div>)}</KanbanBoard><KanbanOverlay>{({ value, variant }) => { if (variant === 'column') { const stage = board.stages.find((item) => item.id === String(value)); return stage ? <StageColumn stage={stage} cards={columns[stage.id] ?? []} stages={board.stages} overlay /> : null; } const card = cards.find((item) => item.id === String(value)); return card ? <BoardCard card={card} stages={board.stages} overlay /> : null; }}</KanbanOverlay></Kanban>}
    {selectedOpportunity && selected && <div className="mt-3 rounded-xl border bg-card p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">{organizationOf(selected)}</p><h2 className="font-semibold">{selectedOpportunity.title}</h2><p className="mt-1 text-xs text-muted-foreground">Etapa interna: {stageForCard(selected)?.name} Â· Status oficial: {String(selected.snapshot.status ?? 'NÃ£o informado')} Â· Compatibilidade: {matchOf(selected)}</p></div><Button type="button" variant="ghost" onClick={() => setSelectedId(null)} aria-label="Fechar detalhes"><X className="size-4" /></Button></div><p className="mt-3 text-sm text-muted-foreground">{selectedOpportunity.description || 'DescriÃ§Ã£o nÃ£o informada no snapshot.'}</p><div className="mt-3 flex flex-wrap gap-2"><Button asChild variant="outline" size="sm"><Link href={`/oportunidades/${encodeURIComponent(selected.procurementId)}`}>Abrir detalhes completos</Link></Button>{selectedOpportunity.officialUrl && <Button asChild variant="outline" size="sm"><a href={selectedOpportunity.officialUrl} target="_blank" rel="noreferrer">PublicaÃ§Ã£o oficial</a></Button>}</div></div>}
    <Dialog open={blockTarget !== null} onOpenChange={(open) => { if (!open) { setBlockTarget(null); setBlockReason(''); } }}><DialogContent><DialogHeader><DialogTitle>{blockTarget?.blocked ? 'Desbloquear oportunidade' : 'Bloquear oportunidade'}</DialogTitle><DialogDescription>{blockTarget && titleOf(blockTarget)}</DialogDescription></DialogHeader>{blockTarget && !blockTarget.blocked && <div className="space-y-2"><Label htmlFor="board-block-reason">Motivo do bloqueio</Label><Textarea id="board-block-reason" value={blockReason} onChange={(event) => setBlockReason(event.target.value)} placeholder="Explique o que estÃ¡ impedindo o avanÃ§o" maxLength={500} /></div>}<DialogFooter><Button type="button" variant="outline" onClick={() => setBlockTarget(null)}>Cancelar</Button><Button type="button" disabled={blockMutation.isPending || Boolean(blockTarget && !blockTarget.blocked && !blockReason.trim())} onClick={() => blockTarget && blockMutation.mutate({ card: blockTarget, body: blockTarget.blocked ? { blocked: false } : { blocked: true, reason: blockReason.trim() } })}>{blockTarget?.blocked ? 'Desbloquear' : 'Bloquear'}</Button></DialogFooter></DialogContent></Dialog>
  </>;
}
