function isValidCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** Converts valid API timestamps to FullCalendar values without shifting all-day civil dates. */
export function calendarEventStart(value: string, allDay: boolean): string | null {
  const timestamp = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
  const match = typeof value === 'string' ? timestamp.exec(value) : null;
  if (!match || !isValidCalendarDate(match[1]) || !Number.isFinite(Date.parse(value))) return null;
  if (!allDay) return value;
  return match[1];
}
