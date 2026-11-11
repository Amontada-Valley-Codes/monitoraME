import type { AttentionDto, CompanyStageDto } from './board-types';

export type CalendarEventType = 'OFFICIAL_DEADLINE' | 'PUBLICATION' | 'INTERNAL_DEADLINE' | 'TASK';
export type CalendarEventSource = 'PNCP' | 'COMPANY';
export type CalendarView = 'month' | 'week' | 'day';

export type CalendarQueryDto = {
  from: string;
  to: string;
  view?: CalendarView;
  status?: 'ACTIVE' | 'ARCHIVED';
  eventTypes?: CalendarEventType[];
  savedOpportunityId?: string;
  stageId?: string;
  assigneeUserId?: string;
  unassignedOnly?: boolean;
  priority?: string;
};

export type CalendarEventDto = {
  id: string;
  savedOpportunityId: string;
  noticeId: string;
  title: string;
  eventType: CalendarEventType;
  source: CalendarEventSource;
  startsAt: string;
  endsAt: string | null;
  allDay: boolean;
  stage: CompanyStageDto;
  assignee: { id: string; name: string } | null;
  overdue: boolean;
  blocked: boolean;
  blockReason: string | null;
  stalled: boolean;
  attention: AttentionDto;
  priority: string | null;
};

export type CalendarResponseDto = {
  events: CalendarEventDto[];
  range: { from: string; to: string };
  summary: { overdue: number; upcoming: number; unassigned: number; blocked: number; stalled: number };
};
