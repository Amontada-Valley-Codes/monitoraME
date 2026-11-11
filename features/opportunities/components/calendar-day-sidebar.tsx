'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookmarkX,
  CalendarX2,
  ExternalLink,
  FileClock,
  MapPin,
  PanelRightClose,
  PlayCircle,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import type { Opportunity } from '../types';
import type { CalendarOpportunityEvent } from '../saved-opportunities-workspace';

type Props = {
  open: boolean;
  date: Date | undefined;
  events: CalendarOpportunityEvent[];
  selectedOpportunity: Opportunity | null;
  onClose: () => void;
  onSelectOpportunity: (opportunity: Opportunity) => void;
  onBack: () => void;
  onRemove: () => void;
};

const dateHeading = (date: Date) =>
  new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  }).format(date);

const money = (value: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency', currency: 'BRL', maximumFractionDigits: 0,
  }).format(value);

const hasExplicitTime = (value: string) => /T\d{2}:\d{2}/.test(value);

const eventTime = (value: string) =>
  hasExplicitTime(value)
    ? new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(value))
    : null;

const minutesFromMidnight = (value: string) => {
  const date = new Date(value);
  return date.getHours() * 60 + date.getMinutes();
};

const dateTime = (value: string | null | undefined) => {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Não informado';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    ...(hasExplicitTime(value) ? { timeStyle: 'short' as const } : {}),
  }).format(new Date(value));
};

export function CalendarDaySidebar({
  open, date, events, selectedOpportunity, onClose,
  onSelectOpportunity, onBack, onRemove,
}: Props) {
  const titleRef = useRef<HTMLHeadingElement>(null);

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
          {selectedOpportunity && (
            <Button variant="ghost" size="icon-sm" onClick={onBack} aria-label="Voltar aos eventos do dia">
              <ArrowLeft />
            </Button>
          )}
          <div className="min-w-0 flex-1">
            <h2 ref={titleRef} id="calendar-day-sidebar-title" tabIndex={-1} className="text-sm font-semibold capitalize tracking-[-0.01em] outline-none">
              {selectedOpportunity ? 'Detalhes do edital' : date ? dateHeading(date) : 'Eventos do dia'}
            </h2>
            {!selectedOpportunity && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {events.length === 1 ? '1 evento encontrado' : `${events.length} eventos encontrados`}
              </p>
            )}
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Fechar barra lateral">
            <PanelRightClose />
          </Button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {selectedOpportunity ? (
            <OpportunityDetails opportunity={selectedOpportunity} onRemove={onRemove} />
          ) : sortedEvents.length > 0 ? (
            <DayTimeline events={sortedEvents} onSelectOpportunity={onSelectOpportunity} />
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
    </>
  );
}

function DayTimeline({
  events,
  onSelectOpportunity,
}: {
  events: CalendarOpportunityEvent[];
  onSelectOpportunity: (opportunity: Opportunity) => void;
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
                          onSelect={() => onSelectOpportunity(event.extendedProps.opportunity)}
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
                onSelect={() => onSelectOpportunity(event.extendedProps.opportunity)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function EventCard({ event, onSelect }: { event: CalendarOpportunityEvent; onSelect: () => void }) {
  const opportunity = event.extendedProps.opportunity;
  const isDeadline = event.extendedProps.kind === 'deadline' || event.extendedProps.kind === 'internal-deadline';
  const time = eventTime(event.start);
  const eventLabel = event.extendedProps.kind === 'deadline' ? 'Prazo oficial'
    : event.extendedProps.kind === 'internal-deadline' ? 'Prazo interno'
      : event.extendedProps.kind === 'publication' ? 'Publicação oficial' : 'Tarefa';
  const isInternal = event.extendedProps.kind === 'internal-deadline';
  const isOfficial = event.extendedProps.kind === 'deadline' || event.extendedProps.kind === 'publication';

  return (
    <Button
      type="button"
      variant="outline"
      onClick={onSelect}
      aria-label={`${eventLabel}: ${opportunity.title}${time ? `, às ${time}` : ''}`}
      className={cn(
        'calendar-event-card group h-auto w-full justify-start gap-2.5 whitespace-normal rounded-xl px-2.5 py-2 text-left transition-[border-color,background-color,transform,box-shadow] duration-150',
        isOfficial && event.extendedProps.kind === 'deadline'
          ? 'border-destructive/25 bg-destructive/8 hover:bg-destructive/12'
          : isInternal
            ? 'border-brand/25 bg-brand/8 hover:bg-brand/12'
            : 'border-info/25 bg-info/8 hover:bg-info/12',
      )}
    >
      <span className={cn(
        'grid size-7 shrink-0 place-items-center rounded-full',
        isOfficial && event.extendedProps.kind === 'deadline'
          ? 'bg-destructive/15 text-destructive'
          : isInternal
            ? 'bg-brand/15 text-brand'
            : 'bg-info/15 text-info',
      )}>
        {isDeadline ? <FileClock className="size-3" aria-hidden /> : <PlayCircle className="size-3" aria-hidden />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-foreground" title={opportunity.title}>
          {opportunity.title}
        </span>
        <span className={cn(
          'mt-0.5 block truncate text-[11px] font-medium tabular-nums',
          isOfficial && event.extendedProps.kind === 'deadline' ? 'text-destructive' : isInternal ? 'text-brand' : 'text-info',
        )}>
          {time ? `${eventLabel} · ${time}` : eventLabel}
        </span>
        {(event.overdue || event.blocked || event.stalled || !event.assignee) && <span className="mt-1 block truncate text-[10px] text-muted-foreground">{event.overdue ? 'Vencido · ' : ''}{event.blocked ? 'Bloqueado · ' : ''}{!event.assignee ? 'Sem responsável · ' : ''}{event.stalled ? 'Parado · ' : ''}{event.stageName}</span>}
      </span>
    </Button>
  );
}

function OpportunityDetails({ opportunity, onRemove }: { opportunity: Opportunity; onRemove: () => void }) {
  return (
    <div className="p-5">
      <Badge variant="secondary">{opportunity.modality}</Badge>
      <h3 className="mt-4 text-lg font-bold leading-snug">{opportunity.title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{opportunity.organization}</p>
      <dl className="mt-6 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-3 text-xs">
        <dt className="text-muted-foreground">Órgão</dt><dd className="break-words">{opportunity.organization}</dd>
        <dt className="text-muted-foreground">Modalidade</dt><dd className="break-words">{opportunity.modality}</dd>
        <dt className="text-muted-foreground">Valor estimado</dt><dd>{money(opportunity.estimatedValue)}</dd>
        <dt className="text-muted-foreground">Abertura</dt><dd>{dateTime(opportunity.openingDate)}</dd>
        <dt className="text-muted-foreground">Envio de propostas</dt><dd>{dateTime(opportunity.closingDate)}</dd>
        <dt className="text-muted-foreground">Localidade</dt><dd className="flex items-center gap-1 break-words"><MapPin className="size-3 shrink-0" />{opportunity.city}/{opportunity.state}</dd>
      </dl>
      <div className="mt-6 grid grid-cols-2 gap-2">
        <Button asChild className="min-w-0 px-2">
          <Link href={`/oportunidades/${opportunity.id}`} className="flex min-w-0 items-center justify-center gap-1.5 text-xs sm:text-sm">
            <span className="truncate">Acessar edital</span><ExternalLink className="size-3.5 shrink-0" />
          </Link>
        </Button>
        <Button variant="outline" className="min-w-0 gap-1.5 px-2 text-xs sm:text-sm" onClick={onRemove}>
          <BookmarkX className="size-3.5 shrink-0" /><span className="truncate">Remover dos salvos</span>
        </Button>
      </div>
      <section className="mt-6 border-t pt-5">
        <h4 className="text-sm font-semibold">Sobre o edital</h4>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{opportunity.description}</p>
      </section>
    </div>
  );
}
