import { describe, expect, it } from 'vitest';
import { getDemoCalendar, isCalendarRangeValid } from './calendar-repository';
import { getDemoBoard } from './board-repository';

describe('demo opportunity calendar', () => {
  const range = { from: '2026-10-01T00:00:00-03:00', to: '2026-11-01T00:00:00-03:00' };

  it('returns only events linked to saved active opportunities', () => {
    const result = getDemoCalendar(range);
    const savedIds = new Set(getDemoBoard().items.filter((item) => item.status === 'ACTIVE').map((item) => item.id));
    expect(result.events.length).toBeGreaterThan(0);
    expect(result.events.every((event) => savedIds.has(event.savedOpportunityId))).toBe(true);
  });

  it('distinguishes official and internal deadlines and applies the event type filter', () => {
    const result = getDemoCalendar({ ...range, eventTypes: ['INTERNAL_DEADLINE'] });
    expect(result.events.length).toBeGreaterThan(0);
    expect(result.events.every((event) => event.eventType === 'INTERNAL_DEADLINE' && event.source === 'COMPANY')).toBe(true);
  });

  it('applies stage, assignee, unassigned and priority filters', () => {
    const result = getDemoCalendar({ ...range, stageId: 'stage-analysis', assigneeUserId: 'carla', priority: 'NORMAL' });
    expect(result.events.length).toBeGreaterThan(0);
    expect(result.events.every((event) => event.stage.id === 'stage-analysis' && event.assignee?.id === 'carla' && event.priority === 'NORMAL')).toBe(true);
    expect(getDemoCalendar({ ...range, unassignedOnly: true }).events.every((event) => event.assignee === null)).toBe(true);
  });

  it('requires timezone-aware ISO timestamps and limits ranges to 90 days', () => {
    expect(isCalendarRangeValid(range.from, range.to)).toBe(true);
    expect(isCalendarRangeValid('2026-10-01', range.to)).toBe(false);
    expect(isCalendarRangeValid('2026-02-30T00:00:00Z', range.to)).toBe(false);
    expect(isCalendarRangeValid(range.from, '2027-02-01T00:00:00Z')).toBe(false);
  });
});
