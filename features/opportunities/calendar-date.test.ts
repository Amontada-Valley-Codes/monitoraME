import { describe, expect, it } from 'vitest';
import { calendarEventStart, countUniqueOpportunityDays, getCalendarDeadlineStatus } from './calendar-date';

describe('calendar event dates', () => {
  it('keeps all-day events on the API civil date in local timezones', () => {
    expect(calendarEventStart('2026-11-20T00:00:00.000Z', true)).toBe('2026-11-20');
  });

  it('preserves the instant for timed events', () => {
    expect(calendarEventStart('2026-11-20T20:00:00.000Z', false)).toBe('2026-11-20T20:00:00.000Z');
  });

  it('omits invalid timestamps and malformed all-day dates', () => {
    expect(calendarEventStart('not-a-date', false)).toBeNull();
    expect(calendarEventStart('2026-02-30T00:00:00.000Z', true)).toBeNull();
    expect(calendarEventStart('2026-11-20', true)).toBeNull();
  });

  it('counts distinct saved opportunities per day instead of counting multiple events twice', () => {
    expect(countUniqueOpportunityDays([
      { day: '2026-11-20', savedOpportunityId: 'saved-a', status: 'closing' },
      { day: '2026-11-20', savedOpportunityId: 'saved-a', status: 'closing' },
      { day: '2026-11-20', savedOpportunityId: 'saved-b', status: 'on-track' },
      { day: '2026-11-21', savedOpportunityId: 'saved-a', status: 'overdue' },
    ])).toEqual(new Map([
      ['2026-11-20', { count: 2, status: 'closing' }],
      ['2026-11-21', { count: 1, status: 'overdue' }],
    ]));
  });

  it('classifies deadlines as overdue, closing soon, or on track', () => {
    const now = new Date(2026, 10, 18, 12);
    expect(getCalendarDeadlineStatus({ start: '2026-11-17', eventType: 'OFFICIAL_DEADLINE', overdue: true }, now)).toBe('overdue');
    expect(getCalendarDeadlineStatus({ start: '2026-11-23', eventType: 'INTERNAL_DEADLINE', overdue: false }, now)).toBe('closing');
    expect(getCalendarDeadlineStatus({ start: '2026-12-01', eventType: 'OFFICIAL_DEADLINE', overdue: false }, now)).toBe('on-track');
    expect(getCalendarDeadlineStatus({ start: '2026-11-23', eventType: 'PUBLICATION', overdue: false }, now)).toBe('neutral');
  });
});
