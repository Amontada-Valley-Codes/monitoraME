import { describe, expect, it } from 'vitest';
import { calendarEventStart } from './calendar-date';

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
});
