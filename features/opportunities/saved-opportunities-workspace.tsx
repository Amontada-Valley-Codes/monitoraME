'use client';
/* eslint-disable react-hooks/set-state-in-effect -- initial date, route view and local agenda storage are synchronized after hydration. */

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import ptBrLocale from '@fullcalendar/core/locales/pt-br';
import type { DayCellContentArg } from '@fullcalendar/core';
import { gsap } from 'gsap';
import { toast } from 'sonner';
import {
  CalendarClock,
  CalendarDays,
  Clock3,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Pencil,
  Plus,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiRequest, ApiClientError } from '@/lib/http/api-client';
import { cn } from '@/lib/utils';
import { useSession } from '@/shared/auth/session-context';

import SavedOpportunitiesKanban from './saved-opportunities-board';

import { CalendarDaySidebar } from './components/calendar-day-sidebar';
import { useOpportunityCalendar } from './use-opportunity-calendar';
import { calendarEventStart, countUniqueOpportunityDays, getCalendarDeadlineStatus } from './calendar-date';
import { opportunityDetailsHref } from './opportunity-links';
import { removeMatch } from './opportunities-api';
import { useOpportunityAccess } from './use-opportunity-access';
import { hasOpportunityPermission } from './access-policy';
import type { CalendarEventDto, CalendarEventType, CalendarQueryDto, CalendarResponseDto, CalendarView } from './calendar-types';
import type { CalendarDeadlineStatus } from './calendar-date';
import type { CompanyStageDto } from './board-types';
import type { BoardResponse } from './saved-opportunities-board';


type View = 'calendar' | 'agenda' | 'kanban';

const dayIndicatorTone: Record<CalendarDeadlineStatus, string> = {
  overdue: 'border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15',
  closing: 'border-warning/30 bg-warning-soft text-warning hover:bg-warning/15',
  'on-track': 'border-success/30 bg-success-soft text-success hover:bg-success/15',
  neutral: 'border-border bg-muted text-muted-foreground hover:bg-muted/80',
};

type AgendaTask = {
  id: string;
  date: string;
  time: string;
  description: string;
  createdAt?: string;
};

const AGENDA_STORAGE_KEY = 'monitorame:agenda-tasks';

export type CalendarOpportunityEvent = {
  id: string;
  title: string;
  start: string;
  classNames: string[];
  savedOpportunityId: string;
  noticeId: string;
  eventType: CalendarEventType;
  overdue: boolean;
  blocked: boolean;
  stalled: boolean;
  allDay: boolean;
  deadlineStatus: CalendarDeadlineStatus;
  blockReason: string | null;
  assignee: { id: string; name: string } | null;
  stageName: string;
  extendedProps: {
    opportunity: { id: string; title: string };
    kind: 'deadline' | 'opening' | 'internal-deadline' | 'publication';
    eventType: CalendarEventType;
    deadlineStatus: CalendarDeadlineStatus;
    overdue: boolean;
    blocked: boolean;
    stalled: boolean;
    assignee: { id: string; name: string } | null;
  };
};

type CalendarFilters = { stageId: string; assigneeUserId: string; priority: string; eventType: string };

const emptyCalendarFilters: CalendarFilters = { stageId: 'all', assigneeUserId: 'all', priority: 'all', eventType: 'all' };

function calendarQueryFor(from: string, to: string, view: CalendarView, filters: CalendarFilters): CalendarQueryDto {
  return {
    from, to, view,
    ...(filters.stageId !== 'all' ? { stageId: filters.stageId } : {}),
    ...(filters.assigneeUserId === 'unassigned' ? { unassignedOnly: true } : filters.assigneeUserId !== 'all' ? { assigneeUserId: filters.assigneeUserId } : {}),
    ...(filters.priority !== 'all' ? { priority: filters.priority } : {}),
    ...(filters.eventType !== 'all' ? { eventTypes: [filters.eventType as CalendarEventType] } : {}),
  };
}

function toCalendarEvent(event: CalendarEventDto): CalendarOpportunityEvent | null {
  const start = calendarEventStart(event.startsAt, event.allDay);
  if (!start || !event.id || !event.noticeId || !event.title || !event.stage?.name) return null;
  const opportunity = {
    id: event.noticeId,
    title: event.title.replace(/^(?:Prazo oficial|Prazo interno|Publicação(?: PNCP)?)\s*[—–-]\s*/i, ''),
  };
  const deadlineStatus = getCalendarDeadlineStatus({ start, eventType: event.eventType, overdue: event.overdue });
  const kind = event.eventType === 'OFFICIAL_DEADLINE' ? 'deadline'
    : event.eventType === 'INTERNAL_DEADLINE' ? 'internal-deadline'
      : event.eventType === 'PUBLICATION' ? 'publication' : 'opening';
  const className = event.eventType === 'OFFICIAL_DEADLINE' ? 'deadline-event'
    : event.eventType === 'INTERNAL_DEADLINE' ? 'internal-deadline-event'
      : event.eventType === 'PUBLICATION' ? 'publication-event' : 'opening-event';
  return {
    // O Backend normaliza instantes para UTC. Para all-day, usar a parte da data
    // preserva o dia civil de origem ao exibir no fuso local (ex.: Fortaleza).
    id: event.id, title: opportunity.title, start, classNames: [className],
    savedOpportunityId: event.savedOpportunityId, noticeId: event.noticeId, eventType: event.eventType,
    overdue: event.overdue, blocked: event.blocked, stalled: event.stalled,
    allDay: event.allDay,
    deadlineStatus,
    blockReason: event.blockReason, assignee: event.assignee, stageName: event.stage.name,
    extendedProps: { opportunity, kind, eventType: event.eventType, deadlineStatus, overdue: event.overdue, blocked: event.blocked, stalled: event.stalled, assignee: event.assignee },
  };
}

const shortDate = (value: Date) =>
  new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  }).format(value);

const isSameDay = (left: Date, right: Date | undefined) =>
  right !== undefined &&
  left.getFullYear() === right.getFullYear() &&
  left.getMonth() === right.getMonth() &&
  left.getDate() === right.getDate();

function calendarEventDate(value: string) {
  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return dateOnly ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])) : new Date(value);
}

export default function SavedOpportunitiesWorkspace({ initialView = 'calendar' }: { initialView?: View }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { access } = useOpportunityAccess();
  const canArchive = hasOpportunityPermission(access, 'OPPORTUNITIES_ARCHIVE');
  const calendarRef = useRef<InstanceType<typeof FullCalendar> | null>(null);
  const calendarContainerRef = useRef<HTMLDivElement | null>(null);
  const calendarTitleRef = useRef<HTMLHeadingElement | null>(null);
  const calendarTweenRef = useRef<gsap.core.Tween | null>(null);
  const titleTweenRef = useRef<gsap.core.Tween | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [view, setView] = useState<View>(initialView);
  const [daySidebarOpen, setDaySidebarOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pickedDate, setPickedDate] = useState<Date>();
  const [pickerMonth, setPickerMonth] = useState<Date>();
  const [calendarPeriod, setCalendarPeriod] = useState<CalendarView>('month');
  const [calendarRange, setCalendarRange] = useState<{ from: string; to: string } | null>(null);
  const [calendarFilters, setCalendarFilters] = useState<CalendarFilters>(emptyCalendarFilters);
  const boardQuery = useQuery({
    queryKey: ['opportunities', 'board'],
    queryFn: () => apiRequest<BoardResponse>('/api/opportunities/board', { query: { limit: 30 } }),
    staleTime: 0,
  });
  const calendarQuery = useOpportunityCalendar(
    calendarQueryFor(calendarRange?.from ?? '', calendarRange?.to ?? '', calendarPeriod, calendarFilters),
    Boolean(calendarRange) && (view === 'calendar' || view === 'agenda'),
  );
  const events = useMemo(
    () => (calendarQuery.data?.events ?? []).map(toCalendarEvent).filter((event): event is CalendarOpportunityEvent => event !== null),
    [calendarQuery.data?.events],
  );
  const eventCountsByDate = useMemo(
    () => countUniqueOpportunityDays(events.map((event) => ({
      day: localDateValue(calendarEventDate(event.start)),
      savedOpportunityId: event.savedOpportunityId,
      status: event.deadlineStatus,
    }))),
    [events],
  );

  useEffect(() => {
    const today = new Date();
    setPickedDate(today);
    setPickerMonth(today);
  }, []);

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  useEffect(() => () => {
    if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current);
    calendarTweenRef.current?.kill();
    titleTweenRef.current?.kill();
  }, []);

  const api = () => calendarRef.current?.getApi();

  const animateMonthChange = (direction: 'previous' | 'next') => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = requestAnimationFrame(() => {
      animationFrameRef.current = requestAnimationFrame(() => {
        const view = calendarContainerRef.current?.querySelector<HTMLElement>('.fc-view-harness');
        if (!view) return;
        calendarTweenRef.current?.kill();
        titleTweenRef.current?.kill();
        calendarTweenRef.current = gsap.fromTo(
          view,
          { x: direction === 'next' ? 8 : -8, autoAlpha: 0.72 },
          { x: 0, autoAlpha: 1, duration: 0.22, ease: 'power2.out', overwrite: true, clearProps: 'transform,opacity,visibility' },
        );
        if (calendarTitleRef.current) {
          titleTweenRef.current = gsap.fromTo(
            calendarTitleRef.current,
            { autoAlpha: 0.7 },
            { autoAlpha: 1, duration: 0.16, ease: 'power1.out', overwrite: true, clearProps: 'opacity,visibility' },
          );
        }
      });
    });
  };

  const changeMonth = (direction: 'previous' | 'next') => {
    if (direction === 'previous') api()?.prev();
    else api()?.next();
    animateMonthChange(direction);
  };
  const goToDate = (date: Date | undefined) => {
    if (!date) return;
    setPickedDate(date);
    setPickerMonth(date);
    api()?.gotoDate(date);
    setDatePickerOpen(false);
  };

  const selectCalendarDay = (date: Date) => {
    setPickedDate(date);
    setPickerMonth(date);
    setDaySidebarOpen(true);
  };

  const closeDaySidebar = () => {
    setDaySidebarOpen(false);
  };

  const unsaveOpportunity = async (noticeId: string) => {
    if (!canArchive) {
      toast.error('Seu perfil não tem permissão para remover editais da carteira.');
      return false;
    }
    try {
      await removeMatch(noticeId);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['opportunities', 'saved'] }),
        queryClient.invalidateQueries({ queryKey: ['opportunities', 'board'] }),
        queryClient.invalidateQueries({ queryKey: ['opportunities', 'list'] }),
        queryClient.invalidateQueries({ queryKey: ['opportunities', 'calendar'] }),
        queryClient.invalidateQueries({ queryKey: ['opportunities', 'history'] }),
      ]);
      toast.success('Edital removido da carteira.');
      return true;
    } catch (error) {
      const message = error instanceof ApiClientError && error.status === 403
        ? 'Seu perfil não tem permissão para remover este edital.'
        : 'Não foi possível remover o edital da carteira. Tente novamente.';
      toast.error(message);
      return false;
    }
  };

  const selectedDayEvents = useMemo(
    () => events.filter((event) => isSameDay(calendarEventDate(event.start), pickedDate)),
    [events, pickedDate],
  );

  if (view === 'kanban') {
    return <div className="h-full min-h-0 min-w-0"><SavedOpportunitiesKanban /></div>;
  }

  return (
    <div className={view === 'calendar' ? 'h-full min-h-0 min-w-0' : 'space-y-4'}>
      <Card variant="surface" className={view === 'calendar' ? 'h-full min-h-0 min-w-0 rounded-none border-0 shadow-none' : ''}>
        {view === 'agenda' ? (
          <PersonalAgenda filters={calendarFilters} onFiltersChange={setCalendarFilters} stages={boardQuery.data?.columns.map((column) => column.stage) ?? []} savedTotal={boardQuery.data?.summary.total} />
        ) : (
          <div className="relative h-full min-h-0 min-w-0">
            <div className="flex h-full min-h-0 min-w-0 flex-col gap-3 p-2 sm:p-4">
              <>
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-1 sm:flex-initial">
                      <Button variant="ghost" size="icon-sm" onClick={() => changeMonth('previous')} aria-label={calendarPeriod === 'week' ? 'Semana anterior' : 'Mês anterior'}><ChevronLeft /></Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => changeMonth('next')} aria-label={calendarPeriod === 'week' ? 'Próxima semana' : 'Próximo mês'}><ChevronRight /></Button>
                      <h2 ref={calendarTitleRef} className="min-w-0 truncate font-heading text-base font-semibold capitalize leading-none tracking-[-0.02em] sm:text-lg" title={title}>{title}</h2>
                    </div>
                    <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
                    <div className="flex items-center gap-1 rounded-lg bg-muted/50 p-1" aria-label="Visualização do calendário">
                      {(['month', 'week', 'day'] as const).map((period) => <Button key={period} type="button" size="sm" variant={calendarPeriod === period ? 'secondary' : 'ghost'} className="h-7 px-2 text-xs" aria-pressed={calendarPeriod === period} onClick={() => {
                        const nextView = period === 'month' ? 'dayGridMonth' : period === 'week' ? 'dayGridWeek' : 'dayGridDay';
                        setCalendarPeriod(period);
                        api()?.changeView(nextView);
                      }}>{period === 'month' ? 'Mês' : period === 'week' ? 'Semana' : 'Dia'}</Button>)}
                    </div>
                    <div className="ml-auto flex items-center gap-2 sm:ml-0">
                      <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                        <PopoverTrigger asChild>
                          <Button variant="outline" size="sm"><CalendarDays />{pickedDate ? shortDate(pickedDate) : 'Selecionar data'}</Button>
                        </PopoverTrigger>
                        <PopoverContent align="end" className="w-auto p-0">
                          <Calendar mode="single" selected={pickedDate} month={pickerMonth} onMonthChange={setPickerMonth} onSelect={goToDate} captionLayout="dropdown" startMonth={new Date(2020, 0)} endMonth={new Date(2035, 11)} />
                        </PopoverContent>
                      </Popover>
                    </div>
                    <Popover open={filtersOpen} onOpenChange={setFiltersOpen}>
                      <PopoverTrigger asChild><Button type="button" variant="outline" size="sm" aria-label="Filtros do calendário" aria-expanded={filtersOpen}><SlidersHorizontal /> Filtros{Object.values(calendarFilters).filter((value) => value !== 'all').length > 0 && <Badge variant="secondary" className="ml-1 px-1.5">{Object.values(calendarFilters).filter((value) => value !== 'all').length}</Badge>}</Button></PopoverTrigger>
                      <PopoverContent align="end" className="w-[min(20rem,calc(100vw-1rem))] p-3">
                        <p className="mb-3 text-sm font-semibold">Filtrar eventos</p>
                        <CalendarFilterControls filters={calendarFilters} onChange={setCalendarFilters} stages={boardQuery.data?.columns.map((column) => column.stage) ?? []} compact />
                      </PopoverContent>
                    </Popover>
                    </div>
                  </div>
                  {calendarQuery.data && <><div className="hidden sm:block"><CalendarSummary summary={calendarQuery.data.summary} range={calendarQuery.data.range} /></div><details className="text-xs sm:hidden"><summary className="cursor-pointer text-muted-foreground">Resumo do período</summary><div className="mt-2"><CalendarSummary summary={calendarQuery.data.summary} range={calendarQuery.data.range} /></div></details></>}
                  <div className="hidden flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[10px] text-muted-foreground sm:flex" aria-label="Legenda de cores dos prazos">
                    <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-destructive" aria-hidden />Atrasado</span>
                    <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-warning" aria-hidden />Encerrando em até 7 dias</span>
                    <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-success" aria-hidden />No prazo, mais de 7 dias</span>
                  </div>
                  {calendarQuery.isLoading && <p role="status" className="text-xs text-muted-foreground">Carregando prazos da carteira…</p>}
                  {calendarQuery.data && calendarQuery.data.events.length === 0 && <p className="rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">{boardQuery.data?.summary.total === 0 ? 'Sua carteira ainda não tem editais salvos.' : 'Nenhum prazo ou evento de edital salvo neste intervalo com os filtros atuais.'}</p>}
                  {calendarQuery.isError && <div role="alert" className="flex items-center justify-between rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"><span>Não foi possível carregar os eventos da carteira.</span><Button type="button" variant="ghost" size="sm" className="h-7" onClick={() => void calendarQuery.refetch()}>Tentar novamente</Button></div>}
                  <div
                    ref={calendarContainerRef}
                    className={`saved-calendar saved-calendar--fullscreen min-h-0 min-w-0 flex-1 ${calendarPeriod === 'week' ? 'saved-calendar--week' : ''}`}
                  >
                    <FullCalendar
                      ref={calendarRef}
                      plugins={[dayGridPlugin]}
                      initialView="dayGridMonth"
                      timeZone="local"
                      locale={ptBrLocale}
                      firstDay={0}
                      headerToolbar={false}
                      height="100%"
                      expandRows
                      fixedWeekCount
                      showNonCurrentDates
                      dayCellClassNames={(info) => isSameDay(info.date, pickedDate) ? ['picked-date'] : []}
                      dayCellContent={(info: DayCellContentArg) => {
                        const indicator = eventCountsByDate.get(localDateValue(info.date));
                        const count = indicator?.count ?? 0;
                        const statusLabel = indicator?.status === 'overdue' ? 'com edital atrasado'
                          : indicator?.status === 'closing' ? 'com prazo próximo'
                            : indicator?.status === 'on-track' ? 'com prazo distante' : '';
                        const dateLabel = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(info.date);
                        return (
                          <div className="calendar-day-cell-content">
                            <Button
                              type="button"
                              variant="ghost"
                              className="calendar-day-trigger"
                              onClick={() => selectCalendarDay(info.date)}
                              aria-label={`Ver eventos de ${dateLabel}`}
                              aria-pressed={isSameDay(info.date, pickedDate) && daySidebarOpen}
                            >
                              {info.dayNumberText}
                            </Button>
                            {count > 0 && (
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                className={cn('calendar-day-count', indicator && dayIndicatorTone[indicator.status])}
                                onClick={() => selectCalendarDay(info.date)}
                                aria-label={`Abrir ${count} ${count === 1 ? 'edital' : 'editais'} de ${dateLabel}${statusLabel ? `, ${statusLabel}` : ''}`}
                              >
                                {count}<span className="hidden sm:inline"> {count === 1 ? 'edital' : 'editais'}</span>
                              </Button>
                            )}
                          </div>
                        );
                      }}
                      datesSet={(info) => {
                        setTitle(info.view.title);
                        setPickerMonth(info.view.currentStart);
                        const currentRange = { from: info.start.toISOString(), to: info.end.toISOString() };
                        setCalendarRange((previous) => previous?.from === currentRange.from && previous.to === currentRange.to ? previous : currentRange);
                        const nextPeriod = info.view.type === 'dayGridDay' ? 'day' : info.view.type === 'dayGridWeek' ? 'week' : 'month';
                        setCalendarPeriod(nextPeriod);
                      }}
                    />
                  </div>
              </>
            </div>

            <CalendarDaySidebar
              open={daySidebarOpen}
              date={pickedDate}
              events={selectedDayEvents}
              canArchive={canArchive}
              onClose={closeDaySidebar}
              onOpenOpportunity={(noticeId) => router.push(opportunityDetailsHref(noticeId))}
              onUnsaveOpportunity={unsaveOpportunity}
            />
          </div>
        )}
      </Card>
    </div>
  );
}

function CalendarFilterControls({ filters, onChange, stages, compact = false }: { filters: CalendarFilters; onChange: (filters: CalendarFilters) => void; stages: CompanyStageDto[]; compact?: boolean }) {
  const set = (key: keyof CalendarFilters, value: string) => onChange({ ...filters, [key]: value });
  return <Card variant="inset" className={compact ? 'w-full gap-2 border-0 bg-transparent p-0 shadow-none' : 'flex-row flex-wrap items-center gap-2 px-2 py-2'} aria-label="Filtros do calendário">
    <Select value={filters.stageId} onValueChange={(value) => value && set('stageId', value)}>
      <SelectTrigger className={cn('h-8 text-xs', compact ? 'w-full' : 'w-36')} aria-label="Filtrar por etapa"><SelectValue placeholder="Etapa" /></SelectTrigger>
      <SelectContent><SelectItem value="all">Todas as etapas</SelectItem>{stages.filter((stage) => stage.isActive).map((stage) => <SelectItem key={stage.id} value={stage.id}>{stage.name}</SelectItem>)}</SelectContent>
    </Select>
    <Select value={filters.assigneeUserId} onValueChange={(value) => value && set('assigneeUserId', value)}>
      <SelectTrigger className={cn('h-8 text-xs', compact ? 'w-full' : 'w-40')} aria-label="Filtrar por responsável"><SelectValue placeholder="Responsável" /></SelectTrigger>
      <SelectContent><SelectItem value="all">Todos responsáveis</SelectItem><SelectItem value="unassigned">Sem responsável</SelectItem></SelectContent>
    </Select>
    <Select value={filters.priority} onValueChange={(value) => value && set('priority', value)}>
      <SelectTrigger className={cn('h-8 text-xs', compact ? 'w-full' : 'w-32')} aria-label="Filtrar por prioridade"><SelectValue placeholder="Prioridade" /></SelectTrigger>
      <SelectContent><SelectItem value="all">Prioridade</SelectItem><SelectItem value="LOW">Baixa</SelectItem><SelectItem value="NORMAL">Normal</SelectItem><SelectItem value="HIGH">Alta</SelectItem><SelectItem value="URGENT">Urgente</SelectItem></SelectContent>
    </Select>
    <Select value={filters.eventType} onValueChange={(value) => value && set('eventType', value)}>
      <SelectTrigger className={cn('h-8 text-xs', compact ? 'w-full' : 'w-40')} aria-label="Filtrar por tipo de evento"><SelectValue placeholder="Tipo de evento" /></SelectTrigger>
      <SelectContent><SelectItem value="all">Todos os eventos</SelectItem><SelectItem value="OFFICIAL_DEADLINE">Prazo oficial</SelectItem><SelectItem value="INTERNAL_DEADLINE">Prazo interno</SelectItem><SelectItem value="PUBLICATION">Publicação oficial</SelectItem></SelectContent>
    </Select>
    {Object.values(filters).some((value) => value !== 'all') && <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onChange(emptyCalendarFilters)}>Limpar filtros</Button>}
  </Card>;
}

function CalendarSummary({ summary, range }: { summary: CalendarResponseDto['summary']; range: CalendarResponseDto['range'] }) {
  const dateTime = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
  const from = new Date(range.from);
  const to = new Date(range.to);
  return <div className="flex flex-wrap items-center justify-between gap-2">
    <div className="grid min-w-0 flex-1 grid-cols-2 gap-1.5 sm:grid-cols-5">
      {([['Vencidos', summary.overdue, 'text-destructive'], ['Próximos', summary.upcoming, 'text-warning'], ['Sem responsável', summary.unassigned, 'text-muted-foreground'], ['Bloqueados', summary.blocked, 'text-destructive'], ['Parados', summary.stalled, 'text-warning']] as const).map(([label, value, tone]) => <div key={label} className="min-w-0 rounded-lg bg-muted/45 px-2.5 py-1.5"><span className="block wrap-break-word text-[10px] text-muted-foreground">{label}</span><span className={cn('text-sm font-semibold tabular-nums', tone)}>{value}</span></div>)}
    </div>
    <Badge variant="outline" className="max-w-full whitespace-normal text-[10px] font-normal">{dateTime.format(from)} — {dateTime.format(to)} · horário local</Badge>
  </div>;
}

function PersonalAgenda({ filters, onFiltersChange, stages, savedTotal }: { filters: CalendarFilters; onFiltersChange: (filters: CalendarFilters) => void; stages: CompanyStageDto[]; savedTotal?: number }) {
  const { account } = useSession();
  const ownerKey = account?.email?.trim().toLocaleLowerCase('pt-BR') ?? null;
  const storageKey = ownerKey ? `${AGENDA_STORAGE_KEY}:${encodeURIComponent(ownerKey)}` : null;
  const taskOwnerName = account?.name?.trim() || 'seu perfil';
  const [taskState, setTaskState] = useState<{ ownerKey: string | null; tasks: AgendaTask[] }>({ ownerKey: null, tasks: [] });
  const tasks = taskState.ownerKey === ownerKey ? taskState.tasks : [];
  const [startDate, setStartDate] = useState<Date>(() => startOfWeek(new Date()));
  const [editingSlot, setEditingSlot] = useState<{ date: string; hour: number; time: string } | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [previewTaskId, setPreviewTaskId] = useState<string | null>(null);
  const agendaWeek = startOfWeek(startDate);
  const agendaCalendarQuery = useOpportunityCalendar(
    calendarQueryFor(agendaWeek.toISOString(), addDays(agendaWeek, 7).toISOString(), 'week', filters),
  );
  const opportunityEvents = useMemo(
    () => (agendaCalendarQuery.data?.events ?? []).map(toCalendarEvent).filter((event): event is CalendarOpportunityEvent => event !== null),
    [agendaCalendarQuery.data?.events],
  );
  const days = Array.from({ length: 7 }, (_, index) => addDays(startDate, index));
  const hours = Array.from({ length: 23 }, (_, index) => index + 1);

  useEffect(() => {
    if (!storageKey) {
      setTaskState({ ownerKey, tasks: [] });
      return;
    }
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        const parsed: unknown = saved ? JSON.parse(saved) : [];
        setTaskState({ ownerKey, tasks: Array.isArray(parsed) ? parsed.filter(isAgendaTask) : [] });
      } catch {
        setTaskState({ ownerKey, tasks: [] });
      }
    });
  }, [ownerKey, storageKey]);

  const persist = (next: AgendaTask[]) => {
    if (!storageKey) return;
    setTaskState({ ownerKey, tasks: next });
    localStorage.setItem(storageKey, JSON.stringify(next));
  };

  const saveTask = () => {
    if (!editingSlot || !draftTitle.trim()) return;
    const existingTask = tasks.find((item) => item.id === editingTaskId);
    const task: AgendaTask = {
      id: editingTaskId ?? crypto.randomUUID(),
      date: editingSlot.date,
      time: editingSlot.time,
      description: draftTitle.trim(),
      createdAt: existingTask?.createdAt ?? new Date().toISOString(),
    };
    persist(editingTaskId
      ? tasks.map((item) => item.id === editingTaskId ? task : item)
      : [...tasks, task]);
    setDraftTitle('');
    setEditingSlot(null);
    setEditingTaskId(null);
  };

  const openSlot = (date: Date, hour: number) => {
    setPreviewTaskId(null);
    setEditingSlot({ date: localDateValue(date), hour, time: `${String(hour).padStart(2, '0')}:00` });
    setEditingTaskId(null);
    setDraftTitle('');
  };

  const editTask = (task: AgendaTask) => {
    setPreviewTaskId(null);
    setEditingSlot({ date: task.date, hour: Number(task.time.slice(0, 2)), time: task.time });
    setEditingTaskId(task.id);
    setDraftTitle(task.description);
  };

  const deleteTask = (taskId: string) => {
    persist(tasks.filter((item) => item.id !== taskId));
    setPreviewTaskId(null);
  };

  const closeEditor = () => {
    setEditingSlot(null);
    setEditingTaskId(null);
    setDraftTitle('');
  };

  const changeAgendaWeek = (amount: number) => {
    const nextStart = addDays(startDate, amount);
    setStartDate(nextStart);
  };

  const goToCurrentWeek = () => {
    const today = new Date();
    setStartDate(startOfWeek(today));
  };

  return (
    <section className="min-w-0" aria-labelledby="agenda-title">
      <div className="flex items-center border-b px-2 py-2 sm:gap-3 sm:px-4 sm:py-4">
        <div className="hidden min-w-0 flex-1 sm:block">
          <h2 id="agenda-title" className="font-semibold">Agenda de {taskOwnerName}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatAgendaWeekRange(startDate)} · prazos oficiais e internos das oportunidades salvas, além das suas tarefas.
          </p>
        </div>
        <div className="flex w-full items-center justify-between gap-1 sm:w-auto sm:justify-start">
          <Button variant="ghost" size="icon-sm" onClick={() => changeAgendaWeek(-7)} aria-label="Ver semana anterior">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="sm" className="border-transparent bg-transparent shadow-none dark:bg-transparent sm:border-border sm:bg-background sm:dark:bg-input/30" onClick={goToCurrentWeek}>
            <span className="uppercase sm:hidden">{new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(startDate).replace('.', '')}</span>
            <span className="hidden sm:inline">Hoje</span>
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={() => changeAgendaWeek(7)} aria-label="Ver próxima semana">
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="border-b px-2 py-2 sm:px-4"><CalendarFilterControls filters={filters} onChange={onFiltersChange} stages={stages} /></div>
      {agendaCalendarQuery.data && <div className="border-b px-2 py-2 sm:px-4"><CalendarSummary summary={agendaCalendarQuery.data.summary} range={agendaCalendarQuery.data.range} /></div>}

      {agendaCalendarQuery.isError && <div role="alert" className="flex items-center justify-between border-b border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive"><span>Não foi possível carregar os prazos da carteira.</span><Button type="button" variant="ghost" size="sm" className="h-7" onClick={() => void agendaCalendarQuery.refetch()}>Tentar novamente</Button></div>}
      {agendaCalendarQuery.isLoading && <p role="status" className="border-b px-3 py-2 text-xs text-muted-foreground">Carregando prazos das oportunidades salvas…</p>}
      {agendaCalendarQuery.data?.events.length === 0 && tasks.length === 0 && <p className="border-b px-3 py-3 text-sm text-muted-foreground">{savedTotal === 0 ? 'Sua carteira ainda não tem editais salvos.' : 'Nenhum prazo de edital salvo nesta semana. Use as setas para consultar outros períodos.'}</p>}

      <div className="overflow-x-hidden sm:overflow-x-auto">
        <div className="min-w-0 sm:min-w-[1180px]">
          <div className="sticky top-0 z-10 grid grid-cols-[2.25rem_repeat(7,minmax(0,1fr))] border-b bg-card sm:grid-cols-[5rem_repeat(7,minmax(0,1fr))]">
            <div className="border-r p-3" />
            {days.map((day) => (
              <div key={localDateValue(day)} className="min-w-0 border-r px-0.5 py-2 text-center last:border-r-0 sm:px-3 sm:py-3">
                <p className="truncate text-[8px] font-medium uppercase tracking-wide text-muted-foreground sm:text-[10px]">{formatWeekday(day)}</p>
                <p className="mt-1 truncate text-[10px] font-semibold sm:text-sm">
                  <span className="sm:hidden">{day.getDate()}</span>
                  <span className="hidden sm:inline">{formatDayHeader(day)}</span>
                </p>
              </div>
            ))}
          </div>

          {hours.map((hour) => (
            <div key={hour} className="grid grid-cols-[2.25rem_repeat(7,minmax(0,1fr))] border-b last:border-b-0 sm:grid-cols-[5rem_repeat(7,minmax(0,1fr))]">
              <div className="border-r px-0.5 py-2 text-right text-[7px] text-muted-foreground sm:px-2 sm:py-3 sm:text-[10px]">{formatHour(hour)}</div>
              {days.map((day) => {
                const dateValue = localDateValue(day);
                const slotTasks = tasks.filter((task) => task.date === dateValue && Number(task.time.slice(0, 2)) === hour);
                const slotEvents = opportunityEvents.filter((event) => localDateValue(calendarEventDate(event.start)) === dateValue && (event.allDay ? hour === 1 : calendarEventDate(event.start).getHours() === hour));

                return (
                  <div key={`${dateValue}-${hour}`} className="min-h-12 min-w-0 border-r p-0.5 last:border-r-0 sm:min-h-20 sm:p-1.5">
                    {slotEvents.map((event) => <Link key={event.id} href={opportunityDetailsHref(event.noticeId)} aria-label={`Abrir oportunidade salva: ${event.extendedProps.opportunity.title}; ${event.eventType === 'OFFICIAL_DEADLINE' ? 'prazo oficial' : event.eventType === 'INTERNAL_DEADLINE' ? 'prazo interno' : 'publicação oficial'}`} className={cn('mb-1 block overflow-hidden rounded border px-1 py-1 text-left text-[8px] font-semibold leading-tight sm:rounded-lg sm:px-2 sm:py-2 sm:text-[11px]', event.eventType === 'OFFICIAL_DEADLINE' ? 'border-destructive/25 bg-destructive/10 text-destructive' : event.eventType === 'INTERNAL_DEADLINE' ? 'border-brand/25 bg-brand/10 text-brand' : 'border-info/25 bg-info/10 text-info', event.blocked && 'ring-1 ring-destructive/40')}>
                      <span className="block truncate" title={event.extendedProps.opportunity.title}>{event.extendedProps.opportunity.title}</span>
                      <span className="mt-0.5 block truncate font-medium opacity-80">{event.eventType === 'OFFICIAL_DEADLINE' ? 'Prazo oficial' : event.eventType === 'INTERNAL_DEADLINE' ? 'Prazo interno' : 'Publicação'}{event.overdue ? ' · Vencido' : ''}{event.blocked ? ' · Bloqueado' : ''}{!event.assignee ? ' · Sem responsável' : ''}</span>
                    </Link>)}
                    {slotTasks.map((task) => (
                      <Popover
                        key={task.id}
                        open={previewTaskId === task.id}
                        onOpenChange={(open) => setPreviewTaskId(open ? task.id : null)}
                      >
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            className="mb-1 h-auto w-full cursor-pointer justify-start overflow-hidden whitespace-normal rounded border-brand/30 bg-brand p-1 text-left text-primary-foreground shadow-sm hover:bg-brand/90 dark:border-brand/30 dark:bg-brand dark:text-primary-foreground dark:hover:bg-brand/90 sm:rounded-lg sm:p-2.5"
                            aria-label={`Ver detalhes da tarefa: ${task.description}`}
                          >
                            <p className="truncate text-[8px] font-semibold sm:text-xs" title={task.description}>{task.description}</p>
                            <p className="mt-1 hidden items-center gap-1 text-[10px] text-primary-foreground/85 sm:flex"><Clock3 className="size-3 text-primary-foreground" />{task.time} · {taskOwnerName}</p>
                          </Button>
                        </PopoverTrigger>

                        <PopoverContent
                          align="start"
                          sideOffset={8}
                          className="w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl p-0 shadow-xl"
                        >
                          <div className="flex items-center justify-end gap-1 border-b px-3 py-2">
                            <Button type="button" variant="ghost" size="icon-sm" onClick={() => editTask(task)} aria-label={`Editar tarefa: ${task.description}`}>
                              <Pencil className="analytics-section-icon size-4" />
                            </Button>
                            <Button type="button" variant="ghost" size="icon-sm" onClick={() => deleteTask(task.id)} aria-label={`Excluir tarefa: ${task.description}`}>
                              <Trash2 className="analytics-section-icon size-4" />
                            </Button>
                            <Button type="button" variant="ghost" size="icon-sm" onClick={() => setPreviewTaskId(null)} aria-label="Fechar detalhes da tarefa">
                              <X className="analytics-section-icon size-4" />
                            </Button>
                          </div>

                          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-4 p-4">
                            <span className="mt-1 size-3 rounded-sm bg-brand" aria-hidden="true" />
                            <div className="min-w-0">
                              <h3 className="break-words text-base font-semibold leading-snug">{task.description}</h3>
                              <p className="mt-1 text-sm text-muted-foreground">{formatAgendaSlot(task.date, task.time)}</p>
                            </div>

                            <UserRound className="analytics-section-icon size-4" aria-hidden="true" />
                            <p className="text-sm">Criado por {taskOwnerName}</p>

                            <CalendarClock className="analytics-section-icon size-4" aria-hidden="true" />
                            <p className="text-sm text-muted-foreground">{formatAgendaCreatedAt(task.createdAt)}</p>
                          </div>
                        </PopoverContent>
                      </Popover>
                    ))}

                    {slotTasks.length === 0 && (
                      <Button type="button" variant="ghost" className="h-auto min-h-10 w-full justify-start rounded-md text-left text-xs text-transparent hover:bg-muted/60 hover:text-muted-foreground sm:min-h-14" onClick={() => openSlot(day, hour)} aria-label={`Adicionar tarefa em ${formatDayHeader(day)} às ${formatHour(hour)}`}>
                        <span className="hidden items-center gap-1 px-2 sm:inline-flex"><Plus className="size-3" /> Adicionar tarefa</span>
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <Dialog open={editingSlot !== null} onOpenChange={(open) => { if (!open) closeEditor(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingTaskId ? 'Editar tarefa' : 'Adicionar tarefa'}</DialogTitle>
            <DialogDescription>
              {editingTaskId ? 'Altere as informações do evento e salve novamente.' : `Novo evento para a agenda de ${taskOwnerName}.`}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {editingSlot && (
              <div className="flex items-center gap-3 rounded-lg bg-muted/60 px-3 py-2.5 text-sm">
                <CalendarDays className="size-4 text-brand" />
                <span className="font-medium">{formatAgendaSlot(editingSlot.date, editingSlot.time)}</span>
              </div>
            )}

            <div className="grid gap-2">
              <Label htmlFor="agenda-task-title">Título</Label>
              <Input
                id="agenda-task-title"
                autoFocus
                value={draftTitle}
                maxLength={48}
                placeholder="Ex.: Revisar documentos do edital"
                onChange={(event) => setDraftTitle(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') saveTask(); }}
              />
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>{taskOwnerName}</span><span>{draftTitle.length}/48</span>
              </div>
            </div>

          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeEditor}>Cancelar</Button>
            <Button type="button" onClick={saveTask} disabled={!draftTitle.trim() || !editingSlot?.date}>
              {editingTaskId ? 'Salvar alterações' : 'Salvar tarefa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function localDateValue(date: Date) {
  const offset = date.getTimezoneOffset();
  return new Date(+date - offset * 60000).toISOString().slice(0, 10);
}

function isAgendaTask(value: unknown): value is AgendaTask {
  if (!value || typeof value !== 'object') return false;
  const task = value as Partial<AgendaTask>;
  return typeof task.id === 'string'
    && typeof task.date === 'string'
    && typeof task.time === 'string'
    && typeof task.description === 'string'
    && (task.createdAt === undefined || typeof task.createdAt === 'string');
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfWeek(date: Date) {
  const day = startOfDay(date);
  return addDays(day, -day.getDay());
}

function addDays(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

function formatWeekday(date: Date) {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(date).replace('.', '');
}

function formatDayHeader(date: Date) {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(date).replace('.', '');
}

function formatAgendaWeekRange(startDate: Date) {
  const endDate = addDays(startDate, 6);
  const start = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(startDate).replace('.', '');
  const end = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).format(endDate).replace('.', '');
  return `Semana de ${start} a ${end}`;
}

function formatHour(hour: number) {
  const period = hour < 12 ? 'AM' : 'PM';
  const displayHour = hour % 12 || 12;
  return `${String(displayHour).padStart(2, '0')} ${period}`;
}

function formatAgendaSlot(dateValue: string, time: string) {
  const [year, month, day] = dateValue.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const hour = Number(time.slice(0, 2));
  return `${new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(date)}, às ${formatHour(hour)}`;
}

function formatAgendaCreatedAt(createdAt: string | undefined) {
  if (!createdAt) return 'Data de criação indisponível';
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return 'Data de criação indisponível';

  return `Criado em ${new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)}`;
}
