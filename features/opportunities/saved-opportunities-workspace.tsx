'use client';
/* eslint-disable react-hooks/set-state-in-effect -- saved opportunities are hydrated from localStorage after mount. */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import ptBrLocale from '@fullcalendar/core/locales/pt-br';
import type { DayCellContentArg, EventClickArg, EventContentArg } from '@fullcalendar/core';
import { gsap } from 'gsap';
import { toast } from 'sonner';
import {
  CalendarClock,
  CalendarDays,
  Clock3,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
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

import SavedOpportunitiesKanban from '@/components/shadcn-studio/kanban/kanban-04';

import { removeSavedOpportunity } from './saved-opportunities';
import { useSavedOpportunitiesStore } from './use-saved-opportunities-store';
import { companyDemoFixture } from './demo-fixture';
import { CalendarDaySidebar } from './components/calendar-day-sidebar';

import type { Opportunity } from './types';

type View = 'calendar' | 'agenda' | 'kanban';

type AgendaTask = {
  id: string;
  date: string;
  time: string;
  description: string;
  createdAt?: string;
};

const AGENDA_STORAGE_KEY = 'monitorame:demo-agenda-tasks';

export type CalendarOpportunityEvent = {
  id: string;
  title: string;
  start: string;
  classNames: string[];
  extendedProps: {
    opportunity: Opportunity;
    kind: 'deadline' | 'opening';
  };
};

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

export default function SavedOpportunitiesWorkspace({ initialView = 'calendar' }: { initialView?: View }) {
  const calendarRef = useRef<InstanceType<typeof FullCalendar> | null>(null);
  const calendarContainerRef = useRef<HTMLDivElement | null>(null);
  const calendarTitleRef = useRef<HTMLHeadingElement | null>(null);
  const calendarTweenRef = useRef<gsap.core.Tween | null>(null);
  const titleTweenRef = useRef<gsap.core.Tween | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [view, setView] = useState<View>(initialView);
  const { opportunities, hydrated: loaded } = useSavedOpportunitiesStore();
  const [selected, setSelected] = useState<Opportunity | null>(null);
  const [daySidebarOpen, setDaySidebarOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [pickedDate, setPickedDate] = useState<Date>();
  const [pickerMonth, setPickerMonth] = useState<Date>();
  const [calendarPeriod, setCalendarPeriod] = useState<'month' | 'week'>('month');

  useEffect(() => {
    const today = new Date();
    setPickedDate(today);
    setPickerMonth(today);
  }, []);

  useEffect(() => {
    if (selected && !opportunities.some((item) => item.id === selected.id)) {
      setSelected(null);
      setDaySidebarOpen(false);
    }
  }, [opportunities, selected]);

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  useEffect(() => {
    if (!loaded || view !== 'calendar') return;
    const mobileQuery = window.matchMedia('(max-width: 639px)');
    const syncCalendarPeriod = () => {
      const nextPeriod = mobileQuery.matches ? 'week' : 'month';
      setCalendarPeriod(nextPeriod);
      const nextView = nextPeriod === 'week' ? 'dayGridWeek' : 'dayGridMonth';
      const calendarApi = calendarRef.current?.getApi();
      if (calendarApi && calendarApi.view.type !== nextView) calendarApi.changeView(nextView);
    };
    syncCalendarPeriod();
    mobileQuery.addEventListener('change', syncCalendarPeriod);
    return () => mobileQuery.removeEventListener('change', syncCalendarPeriod);
  }, [loaded, view]);

  useEffect(() => () => {
    if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current);
    calendarTweenRef.current?.kill();
    titleTweenRef.current?.kill();
  }, []);

  const events = useMemo<CalendarOpportunityEvent[]>(
    () =>
      opportunities.flatMap((item) =>
        [
          {
            id: `${item.id}:deadline`,
            title: `Prazo · ${item.modality}`,
            start: item.closingDate,
            classNames: ['deadline-event'],
            extendedProps: {
              opportunity: item,
              kind: 'deadline' as const,
            },
          },
          {
            id: `${item.id}:opening`,
            title: `Abertura · ${item.modality}`,
            start: item.openingDate,
            classNames: ['opening-event'],
            extendedProps: {
              opportunity: item,
              kind: 'opening' as const,
            },
          },
        ].filter(
          (event) => !Number.isNaN(new Date(event.start).getTime()),
        ),
      ),
    [opportunities],
  );

  const removeSelected = () => {
    if (!selected) return;

    const result = removeSavedOpportunity(selected.id);
    if (result === 'error') {
      toast.error('Não foi possível remover o edital. Tente novamente.');
      return;
    }
    if (result === 'removed') toast.success('Edital removido do calendário e do Kanban.');
  };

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
    setSelected(null);
    setDaySidebarOpen(true);
  };

  const closeDaySidebar = useCallback(() => {
    setDaySidebarOpen(false);
    setSelected(null);
  }, []);

  const selectedDayEvents = useMemo(
    () => events.filter((event) => isSameDay(new Date(event.start), pickedDate)),
    [events, pickedDate],
  );

  if (!loaded) {
    return (
      <div className="h-full min-h-96 animate-pulse bg-muted" />
    );
  }

  return (
    <div className={view === 'calendar' ? 'h-full min-h-0 p-4' : 'space-y-4'}>
      <Card className={view === 'calendar' ? 'h-full min-h-0 gap-0 overflow-hidden rounded-2xl py-0 shadow-none' : view === 'agenda' || view === 'kanban' ? 'gap-0 overflow-hidden rounded-none border-x-0 py-0 shadow-none sm:rounded-xl sm:border' : 'gap-0 overflow-hidden py-0 shadow-none'}>
        {view === 'kanban' ? (
          <div className="p-1 sm:p-4">
            <SavedOpportunitiesKanban />
          </div>
        ) : view === 'agenda' ? (
          <PersonalAgenda />
        ) : (
          <div className="relative h-full min-h-0 min-w-0">
            <div className="flex h-full min-h-0 min-w-0 flex-col gap-3 p-3 sm:p-4">
              <>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="ghost" size="icon-sm" onClick={() => changeMonth('previous')} aria-label={calendarPeriod === 'week' ? 'Semana anterior' : 'Mês anterior'}><ChevronLeft /></Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => changeMonth('next')} aria-label={calendarPeriod === 'week' ? 'Próxima semana' : 'Próximo mês'}><ChevronRight /></Button>
                    <h2 ref={calendarTitleRef} className="font-heading text-base font-semibold capitalize leading-none tracking-[-0.02em] sm:text-lg">{title}</h2>
                    <div className="ml-auto flex items-center gap-2">
                      <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                        <PopoverTrigger asChild>
                          <Button variant="outline" size="sm"><CalendarDays />{pickedDate ? shortDate(pickedDate) : 'Selecionar data'}</Button>
                        </PopoverTrigger>
                        <PopoverContent align="end" className="w-auto p-0">
                          <Calendar mode="single" selected={pickedDate} month={pickerMonth} onMonthChange={setPickerMonth} onSelect={goToDate} captionLayout="dropdown" startMonth={new Date(2020, 0)} endMonth={new Date(2035, 11)} />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                  <div
                    ref={calendarContainerRef}
                    className={`saved-calendar saved-calendar--fullscreen min-h-0 flex-1 rounded-xl ${calendarPeriod === 'week' ? 'saved-calendar--week' : ''}`}
                  >
                    <FullCalendar
                      ref={calendarRef}
                      plugins={[dayGridPlugin]}
                      initialView="dayGridMonth"
                      locale={ptBrLocale}
                      firstDay={0}
                      headerToolbar={false}
                      height="100%"
                      expandRows
                      fixedWeekCount
                      showNonCurrentDates
                      dayMaxEvents={1}
                      events={events}
                      dayCellClassNames={(info) => isSameDay(info.date, pickedDate) ? ['picked-date'] : []}
                      dayCellContent={(info: DayCellContentArg) => (
                        <Button
                          type="button"
                          variant="ghost"
                          className="calendar-day-trigger"
                          onClick={() => selectCalendarDay(info.date)}
                          aria-label={`Ver eventos de ${new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(info.date)}`}
                          aria-pressed={isSameDay(info.date, pickedDate) && daySidebarOpen}
                        >
                          {info.dayNumberText}
                        </Button>
                      )}
                      datesSet={(info) => { setTitle(info.view.title); setPickerMonth(info.view.currentStart); }}
                      eventClick={(info: EventClickArg) => {
                        const eventDate = info.event.start;
                        if (eventDate) {
                          setPickedDate(eventDate);
                          setPickerMonth(eventDate);
                        }
                        setSelected(info.event.extendedProps.opportunity);
                        setDaySidebarOpen(true);
                      }}
                      eventContent={CalendarEventContent}
                    />
                  </div>
              </>
            </div>

            <CalendarDaySidebar
              open={daySidebarOpen}
              date={pickedDate}
              events={selectedDayEvents}
              selectedOpportunity={selected}
              onClose={closeDaySidebar}
              onSelectOpportunity={setSelected}
              onBack={() => setSelected(null)}
              onRemove={removeSelected}
            />
          </div>
        )}
      </Card>
    </div>
  );
}

function CalendarEventContent({ event, timeText }: EventContentArg) {
  const opportunity = event.extendedProps.opportunity as Opportunity;
  return (
    <div className="calendar-event-content min-w-0 px-1.5 py-1">
      <span className="flex min-w-0 items-center gap-1 text-[10px] font-semibold">
        {timeText && <time className="shrink-0 tabular-nums">{timeText}</time>}
        <span className="truncate">{opportunity.title}</span>
      </span>
      <span className="mt-0.5 block truncate text-[9px] opacity-75">{event.title}</span>
    </div>
  );
}

function PersonalAgenda() {
  const [tasks, setTasks] = useState<AgendaTask[]>([]);
  const [startDate, setStartDate] = useState<Date>(() => startOfWeek(new Date()));
  const [editingSlot, setEditingSlot] = useState<{ date: string; hour: number; time: string } | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [previewTaskId, setPreviewTaskId] = useState<string | null>(null);
  const companyName = companyDemoFixture.company.tradeName;
  const days = Array.from({ length: 7 }, (_, index) => addDays(startDate, index));
  const hours = Array.from({ length: 23 }, (_, index) => index + 1);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(AGENDA_STORAGE_KEY);
        const parsed: unknown = saved ? JSON.parse(saved) : [];
        setTasks(Array.isArray(parsed) ? parsed.filter(isAgendaTask) : []);
      } catch {
        setTasks([]);
      }
    });
  }, []);

  const persist = (next: AgendaTask[]) => {
    setTasks(next);
    localStorage.setItem(AGENDA_STORAGE_KEY, JSON.stringify(next));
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
          <h2 id="agenda-title" className="font-semibold">Agenda da {companyName}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatAgendaWeekRange(startDate)} · clique em um horário vazio para incluir uma tarefa.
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

                return (
                  <div key={`${dateValue}-${hour}`} className="min-h-12 min-w-0 border-r p-0.5 last:border-r-0 sm:min-h-20 sm:p-1.5">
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
                            className="mb-1 h-auto w-full cursor-pointer justify-start overflow-hidden whitespace-normal rounded border-primary/20 bg-primary p-1 text-left text-primary-foreground shadow-sm hover:bg-primary/90 sm:rounded-lg sm:p-2.5"
                            aria-label={`Ver detalhes da tarefa: ${task.description}`}
                          >
                            <p className="truncate text-[8px] font-semibold sm:text-xs" title={task.description}>{task.description}</p>
                            <p className="mt-1 hidden items-center gap-1 text-[10px] opacity-75 sm:flex"><Clock3 className="size-3 text-primary-foreground" />{task.time} · {companyName}</p>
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
                            <span className="mt-1 size-3 rounded-sm bg-primary" aria-hidden="true" />
                            <div className="min-w-0">
                              <h3 className="break-words text-base font-semibold leading-snug">{task.description}</h3>
                              <p className="mt-1 text-sm text-muted-foreground">{formatAgendaSlot(task.date, task.time)}</p>
                            </div>

                            <UserRound className="analytics-section-icon size-4" aria-hidden="true" />
                            <p className="text-sm">Criado por {companyName}</p>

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
              {editingTaskId ? 'Altere as informações do evento e salve novamente.' : `Novo evento para a agenda da ${companyName}.`}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {editingSlot && (
              <div className="flex items-center gap-3 rounded-lg bg-muted/60 px-3 py-2.5 text-sm">
                <CalendarDays className="size-4 text-primary" />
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
                <span>{companyName}</span><span>{draftTitle.length}/48</span>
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
