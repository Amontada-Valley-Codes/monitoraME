import { NextResponse, type NextRequest } from 'next/server';
import { getDemoCalendar, isCalendarRangeValid } from '@/features/opportunities/calendar-repository';
import type { CalendarEventType, CalendarQueryDto, CalendarView } from '@/features/opportunities/calendar-types';

const headers = { 'cache-control': 'private, no-store', 'x-data-mode': 'demo' };
const eventTypes = new Set<CalendarEventType>(['OFFICIAL_DEADLINE', 'PUBLICATION', 'INTERNAL_DEADLINE', 'TASK']);
const views = new Set<CalendarView>(['month', 'week', 'day']);

export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const from = params.get('from');
  const to = params.get('to');
  if (!from || !to || !isCalendarRangeValid(from, to)) {
    return NextResponse.json({ message: 'Informe um intervalo ISO-8601 válido de até 90 dias.' }, { status: 400, headers });
  }
  const view = params.get('view') as CalendarView | null;
  if (view && !views.has(view)) return NextResponse.json({ message: 'Visualização de calendário inválida.' }, { status: 400, headers });
  const rawTypes = params.get('eventTypes');
  const selectedTypes = rawTypes ? rawTypes.split(',') : undefined;
  if (selectedTypes && selectedTypes.some((type) => !eventTypes.has(type as CalendarEventType))) {
    return NextResponse.json({ message: 'Tipo de evento inválido.' }, { status: 400, headers });
  }
  const status = params.get('status');
  if (status && status !== 'ACTIVE' && status !== 'ARCHIVED') return NextResponse.json({ message: 'Status inválido.' }, { status: 400, headers });
  const query: CalendarQueryDto = {
    from,
    to,
    ...(view ? { view } : {}),
    ...(status ? { status: status as CalendarQueryDto['status'] } : {}),
    ...(selectedTypes ? { eventTypes: selectedTypes as CalendarEventType[] } : {}),
    ...(params.get('savedOpportunityId') ? { savedOpportunityId: params.get('savedOpportunityId')! } : {}),
    ...(params.get('stageId') ? { stageId: params.get('stageId')! } : {}),
    ...(params.get('assigneeUserId') ? { assigneeUserId: params.get('assigneeUserId')! } : {}),
    ...(params.get('unassignedOnly') === 'true' ? { unassignedOnly: true } : {}),
    ...(params.get('priority') ? { priority: params.get('priority')! } : {}),
  };
  return NextResponse.json(getDemoCalendar(query), { headers });
}
