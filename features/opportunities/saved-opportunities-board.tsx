'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Archive, ArrowRightLeft, CalendarDays, Check, ChevronsLeft, ChevronsRight, GripVertical, Lock, LockOpen, MoreHorizontal, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger } from '@/components/ui/context-menu';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { apiRequest, ApiClientError } from '@/lib/http/api-client';
import { cn } from '@/lib/utils';
import { hasOpportunityPermission } from './access-policy';
import { visibleBoardCards } from './board-view';
import { confirmStageMove, moveFailureMessage } from './board-move';
import { useOpportunityAccess } from './use-opportunity-access';

export type BoardStage = { id: string; name: string; order: number; category: 'OPEN' | 'WON' | 'LOST' | 'ARCHIVED'; isActive: boolean };
export type BoardCard = {
  savedOpportunityId: string;
  noticeId: string;
  title: string;
  officialStatus: string | null;
  stageId: string;
  deadline: string | null;
  overdue: boolean;
  blocked: boolean;
  blockReason: string | null;
  lastActivityAt: string;
};
export type BoardColumn = { stage: BoardStage; cards: BoardCard[]; nextCursor: string | null };
export type BoardResponse = { columns: BoardColumn[]; summary: { total: number }; asOf: string };

const boardKey = ['opportunities', 'board'] as const;
const pageLimit = 30;
const readBoard = (cursor?: string) => apiRequest<BoardResponse>('/api/opportunities/board', { query: { limit: pageLimit, ...(cursor ? { cursor } : {}) } });
const dateLabel = (value: string | null) => value && !Number.isNaN(Date.parse(value))
  ? new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
  : null;

function boardError(error: unknown) {
  if (error instanceof ApiClientError) {
    if (error.status === 401) return 'Sua sessÃ£o expirou. Entre novamente para ver a carteira.';
    if (error.status === 402) return 'A carteira requer uma assinatura elegÃ­vel.';
    if (error.status === 403) return 'VocÃª nÃ£o tem permissÃ£o para consultar esta carteira.';
  }
  return 'NÃ£o foi possÃ­vel carregar a carteira da empresa.';
}

export default function SavedOpportunitiesBoard() {
  const queryClient = useQueryClient();
  const { access } = useOpportunityAccess();
  const canMove = hasOpportunityPermission(access, 'OPPORTUNITIES_STAGE_MOVE');
  const canBlock = hasOpportunityPermission(access, 'OPPORTUNITIES_BLOCK');
  const canArchive = hasOpportunityPermission(access, 'OPPORTUNITIES_ARCHIVE');
  const [pages, setPages] = useState<Record<string, { cards: BoardCard[]; nextCursor: string | null }>>({});
  const [optimistic, setOptimistic] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState<Record<string, BoardCard>>({});
  const [pendingCards, setPendingCards] = useState<Record<string, BoardCard>>({});
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [archivedIds, setArchivedIds] = useState<string[]>([]);
  const [blockTarget, setBlockTarget] = useState<BoardCard | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<BoardCard | null>(null);
  const [blockReason, setBlockReason] = useState('');
  const [blockError, setBlockError] = useState('');
  const pendingRef = useRef(new Set<string>());
  const confirmedRef = useRef<Record<string, BoardCard>>({});
  const cardRefs = useRef(new Map<string, HTMLElement>());
  const [revertedId, setRevertedId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<{ success: string; error: string }>({ success: '', error: '' });
  const [refreshing, setRefreshing] = useState(false);
  const [loadingStage, setLoadingStage] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropStage, setDropStage] = useState<string | null>(null);
  const [expandedEmpty, setExpandedEmpty] = useState<string[]>([]);
  const boardQuery = useQuery({ queryKey: boardKey, queryFn: () => readBoard(), retry: false, staleTime: 0 });
  const columns = [...(boardQuery.data?.columns ?? [])].filter((column) => column.stage.isActive).sort((a, b) => a.stage.order - b.stage.order);
  const { all: uniqueCards, forStage: cardsFor } = visibleBoardCards(columns, pages, optimistic, confirmed, pendingCards, new Set(archivedIds));

  const moveCard = async (card: BoardCard, stage: BoardStage) => {
    const currentCard = confirmedRef.current[card.savedOpportunityId] ?? card;
    if (!canMove || pendingRef.current.has(card.savedOpportunityId) || currentCard.stageId === stage.id) return;
    const origin = columns.find((column) => column.stage.id === currentCard.stageId)?.stage.name ?? 'a etapa anterior';
    pendingRef.current.add(card.savedOpportunityId);
    setPendingIds((ids) => [...ids, card.savedOpportunityId]);
    setPendingCards((current) => ({ ...current, [card.savedOpportunityId]: currentCard }));
    setOptimistic((current) => ({ ...current, [card.savedOpportunityId]: stage.id }));
    try {
      const response = await apiRequest<unknown>(`/api/opportunities/saved/${encodeURIComponent(card.savedOpportunityId)}/stage`, {
        method: 'PATCH',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: { targetStageId: stage.id, expectedUpdatedAt: currentCard.lastActivityAt },
      });
      const confirmation = confirmStageMove(response, card.savedOpportunityId, stage.id);
      const nextCard = { ...currentCard, stageId: confirmation.stageId, lastActivityAt: confirmation.updatedAt };
      confirmedRef.current[card.savedOpportunityId] = nextCard;
      setConfirmed((current) => ({ ...current, [card.savedOpportunityId]: nextCard }));
      setPages({});
      void boardQuery.refetch();
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: ['opportunities', 'saved'] }),
        queryClient.invalidateQueries({ queryKey: ['opportunities', 'list'] }),
        queryClient.invalidateQueries({ queryKey: ['opportunities', 'calendar'] }),
        queryClient.invalidateQueries({ queryKey: ['opportunities', 'activity'] }),
      ]);
      const message = `Movido para ${stage.name}`;
      setAnnouncement({ success: message, error: '' });
      toast.success(message);
    } catch (error) {
      const failure = moveFailureMessage(error, origin);
      if (error instanceof ApiClientError && [400, 404, 409, 422].includes(error.status)) {
        delete confirmedRef.current[card.savedOpportunityId];
        setConfirmed((current) => { const next = { ...current }; delete next[card.savedOpportunityId]; return next; });
        setPages({});
      }
      if (failure.refetch) void boardQuery.refetch();
      setRevertedId(card.savedOpportunityId);
      setAnnouncement({ success: '', error: failure.message });
      toast.error(failure.message, { duration: 9000, ...(failure.retry ? { action: { label: 'Tentar novamente', onClick: () => void moveCard(confirmedRef.current[card.savedOpportunityId] ?? card, stage) } } : {}) });
      window.setTimeout(() => { cardRefs.current.get(card.savedOpportunityId)?.focus(); setRevertedId((current) => current === card.savedOpportunityId ? null : current); }, 180);
    } finally {
      setOptimistic((current) => { const next = { ...current }; delete next[card.savedOpportunityId]; return next; });
      pendingRef.current.delete(card.savedOpportunityId);
      setPendingCards((current) => { const next = { ...current }; delete next[card.savedOpportunityId]; return next; });
      setPendingIds((ids) => ids.filter((id) => id !== card.savedOpportunityId));
    }
  };

  const invalidatePortfolio = () => {
    void boardQuery.refetch();
    for (const key of ['saved', 'list', 'calendar', 'activity']) void queryClient.invalidateQueries({ queryKey: ['opportunities', key] });
  };
  const actionError = (error: unknown, retry?: () => void) => {
    const status = error instanceof ApiClientError ? error.status : null;
    const message = status === 401 ? 'Sua sessÃ£o expirou. Entre novamente.'
      : status === 402 ? 'Sua assinatura nÃ£o inclui o mÃ³dulo de Oportunidades.'
        : status === 403 ? 'VocÃª nÃ£o tem permissÃ£o para esta aÃ§Ã£o.'
          : status === 404 ? 'Este edital nÃ£o estÃ¡ mais disponÃ­vel. Atualizamos o quadro.'
            : status === 422 ? 'Informe o motivo do bloqueio (atÃ© 500 caracteres).'
              : error instanceof TypeError ? 'Sem conexÃ£o com o servidor. Nada foi alterado.'
                : 'NÃ£o foi possÃ­vel concluir a aÃ§Ã£o. Nada foi alterado. Tente novamente.';
    setAnnouncement({ success: '', error: message });
    toast.error(message, { duration: 9000, ...(retry && status !== 401 && status !== 403 && status !== 404 ? { action: { label: 'Tentar novamente', onClick: retry } } : {}) });
    if (status === 404) invalidatePortfolio();
  };
  const blockCard = async (card: BoardCard, blocked: boolean, reason?: string, key = crypto.randomUUID()) => {
    if (!canBlock || pendingRef.current.has(card.savedOpportunityId)) return;
    const previous = confirmedRef.current[card.savedOpportunityId] ?? card;
    pendingRef.current.add(card.savedOpportunityId);
    setPendingIds((ids) => [...ids, card.savedOpportunityId]);
    setPendingCards((current) => ({ ...current, [card.savedOpportunityId]: previous }));
    setConfirmed((current) => ({ ...current, [card.savedOpportunityId]: { ...previous, blocked, blockReason: blocked ? reason ?? null : null } }));
    try {
      const result = await apiRequest<unknown>(`/api/opportunities/saved/${encodeURIComponent(card.savedOpportunityId)}/block`, { method: 'PATCH', headers: { 'Idempotency-Key': key }, body: blocked ? { blocked: true, reason } : { blocked: false } });
      if (!result || typeof result !== 'object' || (result as Record<string, unknown>).savedOpportunityId !== card.savedOpportunityId || (result as Record<string, unknown>).blocked !== blocked || typeof (result as Record<string, unknown>).updatedAt !== 'string') throw new Error('Resposta de bloqueio invÃ¡lida');
      const next = { ...previous, blocked, blockReason: blocked ? reason ?? null : null, lastActivityAt: (result as { updatedAt: string }).updatedAt };
      confirmedRef.current[card.savedOpportunityId] = next;
      setConfirmed((current) => ({ ...current, [card.savedOpportunityId]: next }));
      invalidatePortfolio();
      const message = blocked ? 'Edital bloqueado' : 'Edital desbloqueado';
      setAnnouncement({ success: message, error: '' });
      toast.success(message);
    } catch (error) {
      setConfirmed((current) => ({ ...current, [card.savedOpportunityId]: previous }));
      actionError(error, () => void blockCard(previous, blocked, reason, key));
    } finally {
      pendingRef.current.delete(card.savedOpportunityId);
      setPendingIds((ids) => ids.filter((id) => id !== card.savedOpportunityId));
      setPendingCards((current) => { const next = { ...current }; delete next[card.savedOpportunityId]; return next; });
    }
  };
  const archiveCard = async (card: BoardCard) => {
    if (!canArchive || pendingRef.current.has(card.savedOpportunityId)) return;
    pendingRef.current.add(card.savedOpportunityId);
    setArchivedIds((ids) => [...ids, card.savedOpportunityId]);
    try {
      const result = await apiRequest<unknown>(`/api/opportunities/opportunities/${encodeURIComponent(card.noticeId)}/save`, { method: 'DELETE' });
      if (result !== undefined) throw new Error('Resposta de arquivamento invÃ¡lida');
      invalidatePortfolio();
      setPages({});
      setAnnouncement({ success: 'Edital arquivado', error: '' });
      toast.success('Edital arquivado');
    } catch (error) {
      setArchivedIds((ids) => ids.filter((id) => id !== card.savedOpportunityId));
      actionError(error, () => void archiveCard(card));
    } finally {
      pendingRef.current.delete(card.savedOpportunityId);
    }
  };

  const refresh = async () => {
    if (pendingRef.current.size === 0) setRefreshing(true);
    setPages({});
    setPageError(null);
    try { await boardQuery.refetch(); }
    finally { setRefreshing(false); }
  };
  const loadMore = async (column: BoardColumn) => {
    const cursor = pages[column.stage.id]?.nextCursor ?? column.nextCursor;
    if (!cursor || loadingStage) return;
    setLoadingStage(column.stage.id);
    setPageError(null);
    try {
      const next = await readBoard(cursor);
      const nextColumn = next.columns.find((item) => item.stage.id === column.stage.id);
      if (!nextColumn) throw new Error('Coluna ausente na resposta.');
      setPages((current) => ({ ...current, [column.stage.id]: { cards: [...(current[column.stage.id]?.cards ?? []), ...nextColumn.cards], nextCursor: nextColumn.nextCursor } }));
    } catch {
      setPageError(`NÃ£o foi possÃ­vel carregar mais editais de ${column.stage.name}.`);
    } finally {
      setLoadingStage(null);
    }
  };

  const skeleton = <div role="status" className="flex gap-3 overflow-hidden" aria-label="Carregando carteira">{[1, 2, 3].map((item) => <div key={item} className="h-72 w-80 shrink-0 animate-pulse rounded-xl bg-muted/60 p-3"><div className="h-6 w-28 rounded-full bg-muted" /><div className="mt-5 h-32 rounded-lg bg-card" /></div>)}</div>;
  if (boardQuery.isPending) return skeleton;
  if (boardQuery.isError && !boardQuery.data) return <div role="alert" className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border p-6 text-center"><AlertCircle className="text-destructive" /><p>{boardError(boardQuery.error)}</p><Button variant="outline" onClick={() => void boardQuery.refetch()}><RefreshCw />Tentar novamente</Button></div>;

  const emptyIds = columns.filter((column) => cardsFor(column.stage.id).length === 0).map((column) => column.stage.id);
  const allEmptyExpanded = emptyIds.length > 0 && emptyIds.every((id) => expandedEmpty.includes(id));
  return <section aria-label="Kanban de editais salvos" className="flex h-full min-h-0 min-w-0 w-full flex-col gap-4 bg-background p-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-lg font-semibold">Carteira de editais salvos</h1><p className="text-xs text-muted-foreground">{boardQuery.data.summary.total} {boardQuery.data.summary.total === 1 ? 'edital Â· agrupado' : 'editais Â· agrupados'} por etapa</p></div>
      <div className="flex items-center gap-1">
        {emptyIds.length > 0 && <Button variant="ghost" size="sm" onClick={() => setExpandedEmpty(allEmptyExpanded ? [] : emptyIds)} aria-label={allEmptyExpanded ? 'Recolher colunas vazias' : 'Expandir colunas vazias'}>{allEmptyExpanded ? <ChevronsRight /> : <ChevronsLeft />}<span className="hidden sm:inline">{allEmptyExpanded ? 'Recolher vazias' : 'Expandir vazias'}</span></Button>}
        <Button variant="ghost" size="sm" onClick={() => void refresh()} disabled={boardQuery.isFetching}><RefreshCw className={boardQuery.isFetching ? 'animate-spin' : ''} />Atualizar</Button>
      </div>
    </header>
    {pageError && <p role="alert" className="text-sm text-destructive">{pageError}</p>}
    <p className="sr-only" aria-live="polite">{announcement.success}</p><p className="sr-only" aria-live="assertive">{announcement.error}</p>
    {refreshing ? skeleton : columns.length === 0 ? <p className="py-12 text-center text-sm text-muted-foreground">Nenhuma etapa ativa foi encontrada para esta empresa.</p> : boardQuery.data.summary.total === 0 ? <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center"><p className="text-sm text-muted-foreground">Nenhum edital salvo nesta carteira.</p><Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" href="/oportunidades">Explorar oportunidades</Link></div> :
      <div className="relative min-h-0 flex-1 overflow-hidden after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-5 after:bg-linear-to-l after:from-card after:to-transparent">
        <div className="flex h-full min-h-0 snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-color:var(--border)_transparent] scrollbar-thin" aria-label="Etapas da empresa">
          {columns.map((column) => {
            const cards = cardsFor(column.stage.id);
            const nextCursor = pages[column.stage.id]?.nextCursor ?? column.nextCursor;
            const collapsed = cards.length === 0 && !expandedEmpty.includes(column.stage.id);
            return collapsed ? <button key={column.stage.id} type="button" className="flex w-11 shrink-0 items-start justify-center rounded-xl bg-muted/50 py-3 text-xs text-muted-foreground transition-all duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setExpandedEmpty((ids) => [...ids, column.stage.id])} onDragOver={(event) => { if (canMove && draggedId) { event.preventDefault(); setDropStage(column.stage.id); } }} onDrop={(event) => { event.preventDefault(); const card = uniqueCards.find((item) => item.savedOpportunityId === draggedId); if (card) void moveCard(card, column.stage); setDraggedId(null); setDropStage(null); }} aria-label={`Expandir ${column.stage.name}, sem editais`}><span className="[writing-mode:vertical-rl]">{column.stage.name} Â· 0</span></button> :
              <div key={column.stage.id} className={cn('flex w-[min(84vw,20rem)] shrink-0 snap-start flex-col rounded-xl bg-muted/50 p-3 sm:w-80', dropStage === column.stage.id && 'ring-2 ring-primary/40')} onDragOver={(event) => { if (canMove && draggedId) { event.preventDefault(); setDropStage(column.stage.id); } }} onDragLeave={() => setDropStage(null)} onDrop={(event) => { event.preventDefault(); const card = uniqueCards.find((item) => item.savedOpportunityId === draggedId); if (card) void moveCard(card, column.stage); setDraggedId(null); setDropStage(null); }}>
                <div className="mb-3 flex items-center gap-2"><h2 className="max-w-60 truncate rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-primary" title={column.stage.name}>{column.stage.name}</h2><span className="text-xs tabular-nums text-muted-foreground">{cards.length}{nextCursor ? '+' : ''}</span>{cards.length === 0 && <button type="button" className="ml-auto text-xs text-muted-foreground hover:text-foreground" onClick={() => setExpandedEmpty((ids) => ids.filter((id) => id !== column.stage.id))} aria-label={`Recolher ${column.stage.name}`}><ChevronsLeft className="size-4" /></button>}</div>
                <div className="min-h-0 flex-1 space-y-2 overflow-y-auto [scrollbar-color:var(--border)_transparent] scrollbar-thin">
                  {cards.map((card) => <ContextMenu key={card.savedOpportunityId}><ContextMenuTrigger asChild><article ref={(element) => { if (element) cardRefs.current.set(card.savedOpportunityId, element); else cardRefs.current.delete(card.savedOpportunityId); }} tabIndex={0} aria-busy={pendingIds.includes(card.savedOpportunityId)} draggable={canMove && !pendingIds.includes(card.savedOpportunityId)} onDragStart={(event) => { event.dataTransfer.effectAllowed = 'move'; setDraggedId(card.savedOpportunityId); }} onDragEnd={() => { setDraggedId(null); setDropStage(null); }} className={cn('group rounded-[10px] border bg-card p-3 transition-all duration-150 motion-reduce:transition-none hover:border-primary/40 hover:shadow-sm focus-within:border-primary/40', pendingIds.includes(card.savedOpportunityId) && 'opacity-70', revertedId === card.savedOpportunityId && 'border-destructive/40 ring-2 ring-destructive/15', draggedId === card.savedOpportunityId && 'rotate-2 shadow-lg')}>
                    <div className="flex items-start gap-1"><GripVertical aria-hidden className={cn('mt-0.5 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100', !canMove && 'hidden')} /><Link href={`/oportunidades/edital/${card.noticeId.split('/').map(encodeURIComponent).join('/')}?retorno=kanban`} className="line-clamp-2 min-w-0 flex-1 text-sm font-medium leading-snug hover:underline focus-visible:rounded-sm" title={card.title}>{card.title || card.noticeId}</Link>{(canMove || canBlock || canArchive) && <Button size="icon-sm" variant="ghost" className="size-6 shrink-0" disabled={pendingIds.includes(card.savedOpportunityId)} aria-label={`OpÃ§Ãµes de ${card.title || card.noticeId}`} onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); cardRefs.current.get(card.savedOpportunityId)?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: rect.left, clientY: rect.bottom })); }}><MoreHorizontal className="size-4" /></Button>}</div>
                    <p className="mt-1 truncate text-xs text-muted-foreground" title={card.noticeId}>PNCP Â· {card.noticeId}</p>
                    <div className="mt-3 flex flex-wrap gap-1">{card.officialStatus && card.officialStatus !== 'UNKNOWN' && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">{card.officialStatus}</span>}{card.overdue && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">Prazo vencido</span>}{card.blocked && <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive" title={card.blockReason ?? undefined}><Lock className="size-3" aria-hidden />Bloqueado</span>}</div>
                    <p className={cn('mt-3 flex items-center gap-1.5 text-xs text-muted-foreground', card.overdue && 'text-destructive')}><CalendarDays className="size-3.5" aria-hidden />{dateLabel(card.deadline) ? `Prazo oficial: ${dateLabel(card.deadline)}` : 'Prazo oficial nÃ£o informado'}</p>
                  </article></ContextMenuTrigger>{(canMove || canBlock || canArchive) && <ContextMenuContent className="w-64 rounded-xl p-2 shadow-md">{canMove && <ContextMenuSub><ContextMenuSubTrigger disabled={pendingIds.includes(card.savedOpportunityId)} className="min-h-9 gap-3"><ArrowRightLeft className="size-4" aria-hidden />Mover para...</ContextMenuSubTrigger><ContextMenuSubContent className="max-h-80 w-64 overflow-y-auto">{columns.map((target) => <ContextMenuItem key={target.stage.id} disabled={target.stage.id === (optimistic[card.savedOpportunityId] ?? card.stageId)} onSelect={() => void moveCard(card, target.stage)}>{target.stage.id === (optimistic[card.savedOpportunityId] ?? card.stageId) ? <Check className="size-4" aria-hidden /> : <span className="size-4" />}{target.stage.name}</ContextMenuItem>)}</ContextMenuSubContent></ContextMenuSub>}{canMove && (canBlock || canArchive) && <ContextMenuSeparator />}{canBlock && <ContextMenuItem disabled={pendingIds.includes(card.savedOpportunityId)} className="min-h-9 gap-3" onSelect={() => { if (card.blocked) void blockCard(card, false); else { setBlockReason(''); setBlockError(''); setBlockTarget(card); } }}>{card.blocked ? <LockOpen className="size-4" aria-hidden /> : <Lock className="size-4" aria-hidden />}{card.blocked ? 'Desbloquear edital' : 'Bloquear edital'}</ContextMenuItem>}{canArchive && <><ContextMenuSeparator /><ContextMenuItem disabled={pendingIds.includes(card.savedOpportunityId)} className="min-h-9 gap-3 text-destructive" onSelect={() => setArchiveTarget(card)}><Archive className="size-4" aria-hidden />Arquivar</ContextMenuItem></>}</ContextMenuContent>}</ContextMenu>)}
                  {dropStage === column.stage.id && draggedId && <div aria-hidden className="h-16 rounded-lg border-2 border-dashed border-primary/40" />}
                  {!cards.length && <p className="px-1 py-4 text-xs text-muted-foreground">Nenhum edital nesta etapa</p>}
                  {nextCursor && <Button variant="ghost" className="w-full" size="sm" disabled={loadingStage !== null} onClick={() => void loadMore(column)}>{loadingStage === column.stage.id ? 'Carregando...' : 'Carregar mais editais'}</Button>}
                </div>
              </div>;
          })}
        </div>
      </div>}
    <Dialog open={blockTarget !== null} onOpenChange={(open) => { if (!open) setBlockTarget(null); }}><DialogContent><DialogHeader><DialogTitle>Bloquear edital</DialogTitle><DialogDescription>Informe o motivo do bloqueio.</DialogDescription></DialogHeader><label className="text-sm" htmlFor="block-reason">Motivo</label><Textarea id="block-reason" value={blockReason} maxLength={500} onChange={(event) => { setBlockReason(event.target.value); setBlockError(''); }} /><p className="text-xs text-muted-foreground">{blockReason.length}/500</p>{blockError && <p role="alert" className="text-sm text-destructive">{blockError}</p>}<DialogFooter><Button variant="outline" onClick={() => setBlockTarget(null)}>Cancelar</Button><Button onClick={() => { const reason = blockReason.trim(); if (!reason || reason.length > 500) { setBlockError('Informe o motivo do bloqueio (até 500 caracteres).'); return; } const target = blockTarget; setBlockTarget(null); if (target) void blockCard(target, true, reason); }}>Bloquear</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={archiveTarget !== null} onOpenChange={(open) => { if (!open) setArchiveTarget(null); }}><DialogContent><DialogHeader><DialogTitle>Arquivar edital?</DialogTitle><DialogDescription>O edital sairá do Kanban. O histórico é preservado.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setArchiveTarget(null)}>Cancelar</Button><Button variant="destructive" onClick={() => { const target = archiveTarget; setArchiveTarget(null); if (target) void archiveCard(target); }}>Arquivar</Button></DialogFooter></DialogContent></Dialog>
  </section>;
}
