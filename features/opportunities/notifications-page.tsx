'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AlarmClock, BellRing, CalendarDays, CheckCheck, ChevronLeft, ChevronRight, Clock3, FileText, Filter, RefreshCw, Search, Target, Trash2, UserRound, UsersRound, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { EmptyState, ErrorState, LoadingState } from '@/shared/components/states';
import { cn } from '@/lib/utils';
import type { NotificationItem } from './demo-fixture';
import { useNotifications } from './notification-context';
import type { DemoScenario } from './notification-repository';
import { OpportunityDemoNotice, OpportunityPage, OpportunityPageContent, OpportunityPageHeader, OpportunitySurface } from './components/opportunity-ui';

const PAGE_SIZE = 8;
const DAY = 86_400_000;
type InboxCategory = 'all' | 'opportunities' | 'deadlines';
type DateRange = 'all' | 'week' | 'month';

const iconByType = { match: Target, closing: CalendarDays, official_update: FileText, date_change: CalendarDays, document_expiry: AlarmClock, cancelled: AlarmClock, internal_deadline: Clock3, result: UsersRound, assignee: UserRound } as const;
const opportunityTypes = new Set(['match', 'official_update', 'date_change', 'cancelled', 'result']);
const deadlineTypes = new Set(['closing', 'document_expiry', 'internal_deadline']);
const formatDate = (value: string) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(value));

export default function NotificationsPage() {
  const { notifications, unreadCount, markAllRead, markRead, deleteMany } = useNotifications();
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState<InboxCategory>('all');
  const [query, setQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [scenario, setScenario] = useState<DemoScenario>('success');
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const referenceDate = useMemo(() => Math.max(...notifications.map((item) => new Date(item.createdAt).getTime())), [notifications]);
  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR');
    const period = dateRange === 'week' ? 7 * DAY : dateRange === 'month' ? 30 * DAY : null;
    return notifications.filter((item) => {
      const matchesTitle = !normalizedQuery || item.title.toLocaleLowerCase('pt-BR').includes(normalizedQuery);
      const matchesDate = period === null || referenceDate - new Date(item.createdAt).getTime() <= period;
      const matchesCategory = category === 'all' || (category === 'opportunities' && opportunityTypes.has(item.type)) || (category === 'deadlines' && deadlineTypes.has(item.type));
      return matchesTitle && matchesDate && matchesCategory;
    });
  }, [category, dateRange, notifications, query, referenceDate]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const items = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const allPageItemsChecked = items.length > 0 && items.every((item) => checkedIds.has(item.id));
  const firstResult = filtered.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const lastResult = Math.min(page * PAGE_SIZE, filtered.length);

  const changeCategory = (value: InboxCategory) => { setCategory(value); setPage(1); };
  const toggleChecked = (id: string) => setCheckedIds((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const togglePage = () => setCheckedIds((current) => { const next = new Set(current); if (allPageItemsChecked) items.forEach((item) => next.delete(item.id)); else items.forEach((item) => next.add(item.id)); return next; });
  const deleteSelected = () => { deleteMany([...checkedIds]); setCheckedIds(new Set()); };

  return <OpportunityPage className="bg-background px-3 py-4 sm:px-6 lg:px-8">
    <OpportunityPageHeader
      title="Central de notificações"
      description="Acompanhe alertas de editais e da operação da sua empresa."
      className="mb-4 hidden sm:flex sm:[&_h1]:text-2xl sm:[&_p]:text-sm"
    />
    <OpportunityPageContent>
      <div className="mb-3 flex min-w-0 items-center gap-2">
        <NotificationSearchField value={query} onChange={(value) => { setQuery(value); setPage(1); }} />
        <NotificationFilters dateRange={dateRange} scenario={scenario} resultCount={filtered.length} onDateRangeChange={(value) => { setDateRange(value); setPage(1); }} onScenarioChange={(value) => { setScenario(value); setPage(1); }} />
      </div>

      <OpportunitySurface className="rounded-xl shadow-none">
        <div className="flex min-h-12 items-center gap-1 border-b px-3">
          <Checkbox checked={allPageItemsChecked} onCheckedChange={togglePage} aria-label="Selecionar notificações desta página" />
          <Button variant="ghost" size="icon-sm" onClick={markAllRead} disabled={!unreadCount} aria-label="Marcar todas como lidas"><CheckCheck /></Button>
          <Button variant="ghost" size="icon-sm" onClick={() => setPage(1)} aria-label="Atualizar lista"><RefreshCw /></Button>
          {checkedIds.size > 0 && <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" onClick={deleteSelected} aria-label={`Excluir ${checkedIds.size} notificações`}><Trash2 /></Button>}
          <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">{checkedIds.size ? `${checkedIds.size} selecionada${checkedIds.size > 1 ? 's' : ''}` : `${unreadCount} não lidas`}</span>
          <span className="ml-auto text-xs tabular-nums text-muted-foreground">{firstResult}–{lastResult} de {filtered.length}</span>
          <Button variant="ghost" size="icon-sm" disabled={page === 1} onClick={() => setPage((value) => value - 1)} aria-label="Página anterior"><ChevronLeft /></Button>
          <Button variant="ghost" size="icon-sm" disabled={page === totalPages} onClick={() => setPage((value) => value + 1)} aria-label="Próxima página"><ChevronRight /></Button>
        </div>
        <nav className="grid grid-cols-3 border-b" aria-label="Categorias de notificações">
          <CategoryTab active={category === 'all'} onClick={() => changeCategory('all')} icon={BellRing} label="Todas" count={notifications.length} />
          <CategoryTab active={category === 'opportunities'} onClick={() => changeCategory('opportunities')} icon={Target} label="Oportunidades" count={notifications.filter((item) => opportunityTypes.has(item.type)).length} />
          <CategoryTab active={category === 'deadlines'} onClick={() => changeCategory('deadlines')} icon={AlarmClock} label="Prazos" count={notifications.filter((item) => deadlineTypes.has(item.type)).length} />
        </nav>
        {scenario === 'loading' && <LoadingState label="Carregando notificações" />}
        {scenario === 'error' && <div className="p-6"><ErrorState onRetry={() => setScenario('success')} /></div>}
        {scenario === 'blocked' && <div className="p-10 text-center"><h2 className="font-semibold">Central disponível no plano Equipe</h2><p className="mt-2 text-sm text-muted-foreground">O acesso está bloqueado neste cenário demonstrativo.</p><Button asChild className="mt-4" variant="outline"><Link href="/analitico/planos">Conhecer planos</Link></Button></div>}
        {(scenario === 'empty' || (scenario === 'success' && items.length === 0)) && <div className="p-6"><EmptyState title="Nenhuma notificação encontrada" description={query || dateRange !== 'all' ? 'Tente ajustar a pesquisa ou o período selecionado.' : 'Novos alertas relevantes aparecerão nesta central.'} /></div>}
        {scenario === 'success' && items.length > 0 && <div>{items.map((item) => <NotificationInboxRow key={item.id} item={item} checked={checkedIds.has(item.id)} onToggleChecked={() => toggleChecked(item.id)} onRead={() => markRead(item.id)} />)}</div>}
      </OpportunitySurface>
    </OpportunityPageContent>
    <OpportunityDemoNotice className="mx-auto mt-4 max-w-[1480px]">Ambiente demonstrativo · dados oficiais devem manter proveniência e data de atualização</OpportunityDemoNotice>
  </OpportunityPage>;
}

function NotificationSearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mobileOpen) mobileInputRef.current?.focus();
  }, [mobileOpen]);

  return <>
    <div className="hidden h-10 min-w-0 flex-1 items-center rounded-lg bg-muted/80 ring-1 ring-border/50 focus-within:ring-2 focus-within:ring-ring sm:flex">
      <Search className="ml-3 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <Input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder="Pesquisar títulos de notificações" aria-label="Pesquisar títulos de notificações" className="h-10 min-w-0 flex-1 border-0 bg-transparent px-3 shadow-none focus-visible:ring-0" />
      {value && <Button type="button" variant="ghost" size="icon-sm" className="mr-1" onClick={() => onChange('')} aria-label="Limpar pesquisa"><X /></Button>}
    </div>

    {mobileOpen ? (
      <div className="flex h-10 min-w-0 flex-1 items-center rounded-lg bg-muted/80 ring-1 ring-border/50 focus-within:ring-2 focus-within:ring-ring sm:hidden">
        <Search className="ml-3 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <Input ref={mobileInputRef} type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder="Pesquisar notificações" aria-label="Pesquisar títulos de notificações" className="h-10 min-w-0 flex-1 border-0 bg-transparent px-2 text-base shadow-none focus-visible:ring-0" />
        <Button type="button" variant="ghost" size="icon-sm" className="mr-1" onClick={() => { onChange(''); setMobileOpen(false); }} aria-label="Fechar pesquisa"><X /></Button>
      </div>
    ) : (
      <Button type="button" variant="outline" size="icon" className="size-10 rounded-lg sm:hidden" onClick={() => setMobileOpen(true)} aria-label="Abrir pesquisa de notificações">
        <Search />
      </Button>
    )}
  </>;
}

function CategoryTab({ active, onClick, icon: Icon, label, count }: { active: boolean; onClick: () => void; icon: typeof BellRing; label: string; count: number }) {
  return <Button variant="ghost" className={cn('relative h-16 min-w-0 justify-start rounded-none px-3 text-muted-foreground sm:px-5', active && 'text-primary hover:text-primary')} onClick={onClick} aria-pressed={active}>
    <Icon className="size-4 shrink-0" /><span className="truncate">{label}</span><Badge variant={active ? 'default' : 'secondary'} className="ml-auto hidden sm:inline-flex">{count}</Badge>{active && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary sm:inset-x-5" aria-hidden />}
  </Button>;
}

function NotificationFilters({ dateRange, scenario, resultCount, onDateRangeChange, onScenarioChange }: { dateRange: DateRange; scenario: DemoScenario; resultCount: number; onDateRangeChange: (value: DateRange) => void; onScenarioChange: (value: DemoScenario) => void }) {
  const options = [['all', 'Todo o período', 'Exibe todas as notificações disponíveis.'], ['week', 'Última semana', 'Notificações dos últimos 7 dias.'], ['month', 'Último mês', 'Notificações dos últimos 30 dias.']] as const;
  return <Sheet>
    <SheetTrigger asChild><Button variant="outline" size="icon" className="relative size-10 rounded-lg" aria-label="Abrir filtros"><Filter />{dateRange !== 'all' && <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">1</span>}</Button></SheetTrigger>
    <SheetContent className="w-[min(92vw,410px)] sm:max-w-[410px]">
      <SheetHeader className="border-b px-6 py-5"><SheetTitle>Filtrar notificações</SheetTitle><SheetDescription>Escolha o período das informações que deseja consultar.</SheetDescription></SheetHeader>
      <div className="flex-1 overflow-y-auto px-6 py-5"><fieldset><legend className="text-sm font-semibold">Período</legend><div className="mt-3 grid gap-2">{options.map(([value, label, description]) => <Button key={value} type="button" variant="outline" onClick={() => onDateRangeChange(value)} aria-pressed={dateRange === value} className={cn('h-auto justify-start whitespace-normal rounded-lg p-3 text-left', dateRange === value && 'border-primary bg-primary/5 hover:bg-primary/5')}><span className={cn('mr-3 size-4 shrink-0 rounded-full border', dateRange === value && 'border-[5px] border-primary')} aria-hidden /><span><span className="block text-sm font-medium">{label}</span><span className="block text-xs font-normal text-muted-foreground">{description}</span></span></Button>)}</div></fieldset>
        <div className="my-6 h-px bg-border" /><label className="text-xs text-muted-foreground">Cenário da demonstração<NativeSelect className="mt-1 w-full" value={scenario} onChange={(event) => onScenarioChange(event.target.value as DemoScenario)}><NativeSelectOption value="success">Com dados</NativeSelectOption><NativeSelectOption value="loading">Carregando</NativeSelectOption><NativeSelectOption value="empty">Vazio</NativeSelectOption><NativeSelectOption value="error">Erro</NativeSelectOption><NativeSelectOption value="blocked">Plano bloqueado</NativeSelectOption></NativeSelect></label>
      </div>
      <SheetFooter className="border-t px-6 py-4 sm:flex-row"><Button variant="outline" className="sm:flex-1" disabled={dateRange === 'all'} onClick={() => onDateRangeChange('all')}>Limpar filtro</Button><SheetClose asChild><Button className="sm:flex-1">Ver {resultCount} {resultCount === 1 ? 'resultado' : 'resultados'}</Button></SheetClose></SheetFooter>
    </SheetContent>
  </Sheet>;
}

function NotificationInboxRow({ item, checked, onToggleChecked, onRead }: { item: NotificationItem; checked: boolean; onToggleChecked: () => void; onRead: () => void }) {
  const Icon = iconByType[item.type as keyof typeof iconByType] ?? BellRing;
  return <article className={cn('group grid min-h-16 grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 border-b px-3 py-2 transition-colors last:border-b-0 hover:bg-muted/50 sm:px-4', !item.read ? 'bg-primary/[0.035]' : 'text-muted-foreground')}>
    <Checkbox checked={checked} onCheckedChange={onToggleChecked} aria-label={`Selecionar ${item.title}`} />
    <span className={cn('grid size-8 place-items-center rounded-lg bg-secondary text-secondary-foreground', item.severity === 'critical' && 'bg-warning-soft text-warning')}><Icon className="size-4" aria-hidden /></span>
    <Link href={`/oportunidades/notificacoes/${item.id}`} onClick={onRead} className="min-w-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"><span className="flex min-w-0 items-baseline gap-1 text-sm"><strong className={cn('shrink-0', item.read && 'font-medium')}>{item.title}</strong><span className="hidden truncate text-muted-foreground sm:inline">— {item.description}</span></span><span className="mt-1 block truncate text-xs text-muted-foreground sm:hidden">{item.description}</span><span className="mt-1 flex flex-wrap gap-1.5">{item.score && <Badge variant="secondary">Score {item.score}%</Badge>}{item.severity === 'critical' && <Badge className="bg-warning-soft text-warning hover:bg-warning-soft">Alta prioridade</Badge>}{item.priority === 'grouped' && <Badge variant="outline">{item.groupCount} agrupadas</Badge>}</span></Link>
    <time className={cn('self-start pt-1 text-xs tabular-nums', !item.read && 'font-semibold text-foreground')}>{formatDate(item.createdAt)}</time>
  </article>;
}
