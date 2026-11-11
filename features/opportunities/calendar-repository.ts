import { getDemoBoard } from './board-repository';
import type { CalendarEventDto, CalendarQueryDto, CalendarResponseDto } from './calendar-types';

const DAY_MS = 24 * 60 * 60 * 1000;
const UPCOMING_WINDOW_MS = 7 * DAY_MS;

function field(value: unknown, key: string): unknown {
  return value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined;
}

function dateValue(value: unknown): string | null {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) return null;
  return value;
}

function eventFor(
  card: ReturnType<typeof getDemoBoard>['items'][number],
  eventType: CalendarEventDto['eventType'],
  startsAt: string,
): CalendarEventDto {
  const isDeadline = eventType === 'OFFICIAL_DEADLINE' || eventType === 'INTERNAL_DEADLINE';
  const snapshotTitle = field(card.snapshot, 'title');
  const title = typeof snapshotTitle === 'string' ? snapshotTitle : 'Oportunidade salva';
  const label = eventType === 'OFFICIAL_DEADLINE' ? 'Prazo oficial' : eventType === 'INTERNAL_DEADLINE' ? 'Prazo interno' : 'Publicação';
  const allDay = !/T\d{2}:\d{2}/.test(startsAt);
  const overdue = isDeadline && Date.parse(startsAt) < Date.now();
  return {
    id: `${card.id}:${eventType.toLowerCase()}`,
    savedOpportunityId: card.id,
    noticeId: card.procurementId,
    title: `${label} · ${title}`,
    eventType,
    source: eventType === 'INTERNAL_DEADLINE' ? 'COMPANY' : 'PNCP',
    startsAt,
    endsAt: null,
    allDay,
    stage: card.stage,
    assignee: card.assignee,
    overdue,
    blocked: card.blocked,
    blockReason: card.blockReason,
    stalled: card.attention.stalled,
    attention: card.attention,
    priority: card.priority,
  };
}

function allEvents(status: CalendarQueryDto['status']): CalendarEventDto[] {
  return getDemoBoard().items
    .filter((card) => (status ?? 'ACTIVE') === card.status)
    .flatMap((card) => {
      const publication = dateValue(field(card.snapshot, 'publishedAt'));
      const officialDeadline = dateValue(field(card.snapshot, 'closingDate')) ?? dateValue(field(card.snapshot, 'deadline'));
      const internalDeadline = dateValue(field(card.snapshot, 'internalDeadline'));
      return [
        ...(publication ? [eventFor(card, 'PUBLICATION', publication)] : []),
        ...(officialDeadline ? [eventFor(card, 'OFFICIAL_DEADLINE', officialDeadline)] : []),
        ...(internalDeadline ? [eventFor(card, 'INTERNAL_DEADLINE', internalDeadline)] : []),
      ];
    });
}

export function isCalendarRangeValid(from: string, to: string): boolean {
  const isoWithTimezone = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
  const isValidTimestamp = (value: string) => {
    const match = isoWithTimezone.exec(value);
    if (!match) return false;
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);
    const calendarDate = new Date(Date.UTC(year, month - 1, day));
    return calendarDate.getUTCFullYear() === year && calendarDate.getUTCMonth() === month - 1 && calendarDate.getUTCDate() === day && Number.isFinite(Date.parse(value));
  };
  if (!isValidTimestamp(from) || !isValidTimestamp(to)) return false;
  const start = Date.parse(from);
  const end = Date.parse(to);
  return Number.isFinite(start) && Number.isFinite(end) && end > start && end - start <= 90 * DAY_MS;
}

export function getDemoCalendar(query: CalendarQueryDto): CalendarResponseDto {
  const from = Date.parse(query.from);
  const to = Date.parse(query.to);
  const types = query.eventTypes?.length ? new Set(query.eventTypes) : null;
  const events = allEvents(query.status).filter((event) => {
    const starts = Date.parse(event.startsAt);
    return starts >= from && starts < to
      && (!types || types.has(event.eventType))
      && (!query.savedOpportunityId || event.savedOpportunityId === query.savedOpportunityId)
      && (!query.stageId || event.stage.id === query.stageId)
      && (!query.assigneeUserId || event.assignee?.id === query.assigneeUserId)
      && (!query.unassignedOnly || event.assignee === null)
      && (!query.priority || event.priority === query.priority);
  }).sort((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt));
  const now = Date.now();
  const cardsWith = (predicate: (event: CalendarEventDto) => boolean) => new Set(events.filter(predicate).map((event) => event.savedOpportunityId)).size;
  return {
    events,
    range: { from: query.from, to: query.to },
    summary: {
      overdue: cardsWith((event) => event.overdue),
      upcoming: cardsWith((event) => { const date = Date.parse(event.startsAt); return (event.eventType === 'OFFICIAL_DEADLINE' || event.eventType === 'INTERNAL_DEADLINE') && date >= now && date <= now + UPCOMING_WINDOW_MS; }),
      unassigned: cardsWith((event) => event.attention.unassigned),
      blocked: cardsWith((event) => event.blocked),
      stalled: cardsWith((event) => event.stalled),
    },
  };
}
