function isValidCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export type CalendarDeadlineStatus = 'overdue' | 'closing' | 'on-track' | 'neutral';

export function getCalendarDeadlineStatus(
  event: { start: string; eventType: string; overdue: boolean },
  now = new Date(),
): CalendarDeadlineStatus {
  if (event.overdue) return 'overdue';
  if (event.eventType !== 'OFFICIAL_DEADLINE' && event.eventType !== 'INTERNAL_DEADLINE') return 'neutral';

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(event.start);
  const startsAt = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(event.start);
  if (!Number.isFinite(startsAt.getTime())) return 'neutral';

  const dayOrdinal = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const daysUntil = Math.floor((dayOrdinal(startsAt) - dayOrdinal(now)) / 86_400_000);
  if (daysUntil >= 0 && daysUntil <= 7) return 'closing';
  if (daysUntil > 7) return 'on-track';
  return 'neutral';
}

/** Converts valid API timestamps to FullCalendar values without shifting all-day civil dates. */
export function calendarEventStart(value: string, allDay: boolean): string | null {
  const timestamp = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
  const match = typeof value === 'string' ? timestamp.exec(value) : null;
  if (!match || !isValidCalendarDate(match[1]) || !Number.isFinite(Date.parse(value))) return null;
  if (!allDay) return value;
  return match[1];
}

export function countUniqueOpportunityDays(events: { day: string; savedOpportunityId: string; status: CalendarDeadlineStatus }[]) {
  const opportunitiesByDay = new Map<string, { savedIds: Set<string>; status: CalendarDeadlineStatus }>();
  const statusPriority: Record<CalendarDeadlineStatus, number> = { neutral: 0, 'on-track': 1, closing: 2, overdue: 3 };
  for (const event of events) {
    const dayIndicator = opportunitiesByDay.get(event.day) ?? { savedIds: new Set<string>(), status: 'neutral' as const };
    dayIndicator.savedIds.add(event.savedOpportunityId);
    if (statusPriority[event.status] > statusPriority[dayIndicator.status]) dayIndicator.status = event.status;
    opportunitiesByDay.set(event.day, dayIndicator);
  }
  return new Map([...opportunitiesByDay].map(([day, indicator]) => [day, { count: indicator.savedIds.size, status: indicator.status }]));
}
