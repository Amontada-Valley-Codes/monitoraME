'use client';

import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/http/api-client';
import type { CalendarQueryDto, CalendarResponseDto } from './calendar-types';

export function useOpportunityCalendar(query: CalendarQueryDto, enabled = true) {
  const params = new URLSearchParams({ from: query.from, to: query.to });
  if (query.view) params.set('view', query.view);
  if (query.status) params.set('status', query.status);
  if (query.eventTypes?.length) params.set('eventTypes', query.eventTypes.join(','));
  if (query.savedOpportunityId) params.set('savedOpportunityId', query.savedOpportunityId);
  if (query.stageId) params.set('stageId', query.stageId);
  if (query.assigneeUserId) params.set('assigneeUserId', query.assigneeUserId);
  if (query.unassignedOnly) params.set('unassignedOnly', 'true');
  if (query.priority) params.set('priority', query.priority);
  const search = params.toString();
  return useQuery({
    queryKey: ['opportunities', 'calendar', search],
    queryFn: () => apiRequest<CalendarResponseDto>(`/api/opportunities/calendar?${search}`),
    enabled,
    staleTime: 0,
  });
}
