'use client';

import { useEffect, useRef, useState } from 'react';
import {
  BookmarkX,
  CalendarX2,
  FileClock,
  LoaderCircle,
  PanelRightClose,
  PlayCircle,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

import type { CalendarOpportunityEvent } from '../saved-opportunities-workspace';

type Props = {
  open: boolean;
  date: Date | undefined;
  events: CalendarOpportunityEvent[];
  canArchive: boolean;
  onClose: () => void;
  onOpenOpportunity: (noticeId: string) => void;
  onUnsaveOpportunity: (noticeId: string) => Promise<boolean>;
};

const dateHeading = (date: Date) =>
  new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  }).format(date);

const hasExplicitTime = (value: string) => /T\d{2}:\d{2}/.test(value);

const eventTime = (value: string) =>
  hasExplicitTime(value)
    ? new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(value))
    : null;

const minutesFromMidnight = (value: string) => {
  const date = new Date(value);
  return date.getHours() * 60 + date.getMinutes();
};

export function CalendarDaySidebar({
  open, date, events, canArchive, onClose, onOpenOpportunity, onUnsaveOpportunity,
}: Props) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [archiveTarget, setArchiveTarget] = useState<CalendarOpportunityEvent | null>(null);
  const [archiving, setArchiving] = useState(false);

  useEffect(() => {
    if (!open) return;
    titleRef.current?.focus({ preventScroll: true });
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open, onClose]);

  const sortedEvents = [...events].sort((left, right) => {
    const leftTime = hasExplicitTime(left.start) ? new Date(left.start).getTime() : Number.MAX_SAFE_INTEGER;
    const rightTime = hasExplicitTime(right.start) ? new Date(right.start).getTime() : Number.MAX_SAFE_INTEGER;
    return leftTime - rightTime;
  });

  const confirmUnsave = async () => {
    if (!archiveTarget || archiving) return;
    setArchiving(true);
    const removed = await onUnsaveOpportunity(archiveTarget.noticeId);
    setArchiving(false);
    if (removed) setArchiveTarget(null);
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        aria-label="Fechar eventos do dia"
        tabIndex={-1}
        onClick={onClose}
        className={cn(
          'calendar-day-backdrop fixed inset-0 z-40 h-auto rounded-none bg-foreground/15 opacity-0 transition-opacity duration-200 hover:bg-foreground/15 xl:pointer-events-none',
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none',
        )}
      />

      <aside
        role="dialog"
        aria-modal="false"
        aria-labelledby="calendar-day-sidebar-title"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          'calendar-day-sidebar fixed inset-y-0 right-0 z-50 flex w-[min(100%,23rem)] translate-x-full flex-col border-l bg-background shadow-[-12px_0_32px_-20px_rgb(15_23_42_/_0.35)] transition-[transform,opacity] duration-250 xl:absolute xl:top-0 xl:z-50 xl:h-full',
          open ? 'translate-x-0 opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <header className="flex items-start gap-2 border-b px-4 py-3.5">
          <div className="min-w-0 flex-1">
            <h2 ref={titleRef} id="calendar-day-sidebar-title" tabIndex={-1} className="text-sm font-semibold capitalize tracking-[-0.01em] outline-none">
              {date ? dateHeading(date) : 'Eventos do dia'}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {events.length === 1 ? '1 evento encontrado' : `${events.length} eventos encontrados`}
            </p>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Fechar barra lateral">
            <PanelRightClose />
          </Button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {sortedEvents.length > 0 ? (
            <DayTimeline
              events={sortedEvents}
              canArchive={canArchive}
              onOpenOpportunity={onOpenOpportunity}
              onRequestUnsave={setArchiveTarget}
            />
          ) : (
            <div className="grid min-h-full place-items-center px-8 py-16 text-center">
              <div className="max-w-64">
                <span className="mx-auto grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                  <CalendarX2 className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-semibold">Nenhum edital nesta data</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Selecione outro dia para consultar os prazos e aberturas dos editais salvos.
                </p>
              </div>
            </div>
          )}
        </div>
      </aside>

      <AlertDialog open={archiveTarget !== null} onOpenChange={(nextOpen) => {
        if (!nextOpen && !archiving) setArchiveTarget(null);
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desalvar edital?</AlertDialogTitle>
            <AlertDialogDescription>
              “{archiveTarget?.extendedProps.opportunity.title}” será removido da carteira ativa. O histórico será preservado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={archiving}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={archiving}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void confirmUnsave();
              }}
            >
              {archiving && <LoaderCircle className="animate-spin" aria-hidden />}
              {archiving ? 'Removendo…' : 'Desalvar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function DayTimeline({
  events,
  canArchive,
  onOpenOpportunity,
  onRequestUnsave,
}: {
  events: CalendarOpportunityEvent[];
  canArchive: boolean;
  onOpenOpportunity: (noticeId: string) => void;
  onRequestUnsave: (event: CalendarOpportunityEvent) => void;
}) {
  const timedEvents = events.filter((event) => hasExplicitTime(event.start));
  const untimedEvents = events.filter((event) => !hasExplicitTime(event.start));
  const eventMinutes = timedEvents.map((event) => minutesFromMidnight(event.start));
  const earliestHour = eventMinutes.length ? Math.floor(Math.min(...eventMinutes) / 60) : 8;
  const latestHour = eventMinutes.length ? Math.floor(Math.max(...eventMinutes) / 60) : 16;
  const startHour = Math.max(0, earliestHour - 1);
  const endMinutes = Math.min(23 * 60 + 30, Math.max((latestHour + 2) * 60, (startHour + 8) * 60));
  const slots = Array.from(
    { length: Math.floor((endMinutes - startHour * 60) / 30) + 1 },
    (_, index) => startHour * 60 + index * 30,
  );

  return (
    <div className="p-3">
      {timedEvents.length > 0 && (
        <ol aria-label="Linha do tempo dos eventos" className="bg-card">
          {slots.map((minutes) => {
            const slotEvents = timedEvents.filter((event) => {
              const eventMinute = minutesFromMidnight(event.start);
              return Math.floor(eventMinute / 30) * 30 === minutes;
            });
            const hours = Math.floor(minutes / 60);
            const minutePart = minutes % 60;
            const label = `${String(hours).padStart(2, '0')}:${String(minutePart).padStart(2, '0')}`;

            return (
              <li key={minutes} className="grid min-h-8 grid-cols-[3.25rem_minmax(0,1fr)] border-b border-border/45 last:border-b-0">
                <time className="border-r border-border/60 px-2 pt-1.5 text-right text-[10px] tabular-nums text-muted-foreground">
                  {label}
                </time>
                <div className="relative min-w-0 p-1.5">
                  {slotEvents.length > 0 && (
                    <div className="space-y-1.5">
                      {slotEvents.map((event) => (
                        <EventCard
                          key={event.id}
                          event={event}
                          canArchive={canArchive}
                          onOpen={() => onOpenOpportunity(event.noticeId)}
                          onUnsave={() => onRequestUnsave(event)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {untimedEvents.length > 0 && (
        <section className={cn(timedEvents.length > 0 && 'mt-4')} aria-labelledby="untimed-events-title">
          <h3 id="untimed-events-title" className="mb-2 text-xs font-semibold text-muted-foreground">
            Horário não informado
          </h3>
          <div className="space-y-2">
            {untimedEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                canArchive={canArchive}
                onOpen={() => onOpenOpportunity(event.noticeId)}
                onUnsave={() => onRequestUnsave(event)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function EventCard({ event, canArchive, onOpen, onUnsave }: { event: CalendarOpportunityEvent; canArchive: boolean; onOpen: () => void; onUnsave: () => void }) {
  const opportunity = event.extendedProps.opportunity;
  const isDeadline = event.extendedProps.kind === 'deadline' || event.extendedProps.kind === 'internal-deadline';
  const time = eventTime(event.start);
  const eventLabel = event.extendedProps.kind === 'deadline' ? 'Prazo oficial'
    : event.extendedProps.kind === 'internal-deadline' ? 'Prazo interno'
      : event.extendedProps.kind === 'publication' ? 'Publicação oficial' : 'Tarefa';
  const isInternal = event.extendedProps.kind === 'internal-deadline';
  const isOfficial = event.extendedProps.kind === 'deadline' || event.extendedProps.kind === 'publication';
  const urgencyLabel = event.deadlineStatus === 'overdue' ? 'Atrasado'
    : event.deadlineStatus === 'closing' ? 'Encerrando em breve'
      : event.deadlineStatus === 'on-track' ? 'No prazo' : null;
  const cardTone = event.deadlineStatus === 'overdue'
    ? 'border-destructive/25 bg-destructive/8 hover:bg-destructive/12'
    : event.deadlineStatus === 'closing'
      ? 'border-warning/30 bg-warning-soft hover:bg-warning/10'
      : event.deadlineStatus === 'on-track'
        ? 'border-success/30 bg-success-soft hover:bg-success/10'
        : isOfficial && event.extendedProps.kind === 'deadline'
          ? 'border-destructive/25 bg-destructive/8 hover:bg-destructive/12'
          : isInternal
            ? 'border-brand/25 bg-brand/8 hover:bg-brand/12'
            : 'border-info/25 bg-info/8 hover:bg-info/12';
  const iconTone = event.deadlineStatus === 'overdue'
    ? 'bg-destructive/15 text-destructive'
    : event.deadlineStatus === 'closing'
      ? 'bg-warning/15 text-warning'
      : event.deadlineStatus === 'on-track'
        ? 'bg-success/15 text-success'
        : isOfficial && event.extendedProps.kind === 'deadline'
          ? 'bg-destructive/15 text-destructive'
          : isInternal
            ? 'bg-brand/15 text-brand'
            : 'bg-info/15 text-info';
  const labelTone = event.deadlineStatus === 'overdue' ? 'text-destructive'
    : event.deadlineStatus === 'closing' ? 'text-warning'
      : event.deadlineStatus === 'on-track' ? 'text-success'
        : isOfficial && event.extendedProps.kind === 'deadline' ? 'text-destructive' : isInternal ? 'text-brand' : 'text-info';

  return (
    <div className="flex items-stretch gap-1.5">
    <Button
      type="button"
      variant="outline"
      onClick={onOpen}
      aria-label={`${eventLabel}: ${opportunity.title}${time ? `, às ${time}` : ''}`}
      className={cn(
        'calendar-event-card group h-auto min-w-0 flex-1 justify-start gap-2.5 whitespace-normal rounded-xl px-2.5 py-2 text-left transition-[border-color,background-color,transform,box-shadow] duration-150',
        cardTone,
      )}
    >
      <span className={cn('grid size-7 shrink-0 place-items-center rounded-full', iconTone)}>
        {isDeadline ? <FileClock className="size-3" aria-hidden /> : <PlayCircle className="size-3" aria-hidden />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-foreground" title={opportunity.title}>
          {opportunity.title}
        </span>
        <span className={cn(
          'mt-0.5 block truncate text-[11px] font-medium tabular-nums',
          labelTone,
        )}>
          {time ? `${eventLabel} · ${time}` : eventLabel}{urgencyLabel ? ` · ${urgencyLabel}` : ''}
        </span>
        {(event.overdue || event.blocked || event.stalled || !event.assignee) && <span className="mt-1 block truncate text-[10px] text-muted-foreground">{event.overdue ? 'Vencido · ' : ''}{event.blocked ? 'Bloqueado · ' : ''}{!event.assignee ? 'Sem responsável · ' : ''}{event.stalled ? 'Parado · ' : ''}{event.stageName}</span>}
      </span>
    </Button>
    {canArchive && (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onUnsave}
        aria-label={`Desalvar ${opportunity.title}`}
        title="Desalvar da carteira"
        className="h-auto shrink-0 gap-1 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <BookmarkX className="size-3.5" aria-hidden />
        Desalvar
      </Button>
    )}
    </div>
  );
}
