import { NextResponse, type NextRequest } from 'next/server';
import { listDemoOpportunities } from '@/features/opportunities/list-repository';
import type { OpportunityListColumn, OpportunityListSort } from '@/features/opportunities/board-types';

const headers = { 'cache-control': 'private, no-store', 'x-data-mode': 'demo' };
const allowedColumns = new Set(['name', 'assignee', 'stage', 'organizationName', 'municipality', 'publishedAt', 'deadline', 'internalDeadline', 'priority', 'officialStatus', 'compatibility', 'instruction', 'attention']);
const allowedSortFields = new Set(['createdAt', 'deadline', 'internalDeadline', 'priority', 'stage', 'assignee']);

export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  let filters: Record<string, unknown> | undefined;
  let sort: OpportunityListSort[] | undefined;
  try {
    const filterValue = params.get('filters');
    if (filterValue) filters = JSON.parse(filterValue) as Record<string, unknown>;
    const sortValue = params.get('sort');
    if (sortValue) {
      const parsed = JSON.parse(sortValue) as unknown;
      if (!Array.isArray(parsed) || parsed.length > 4 || !parsed.every((item) => item && typeof item === 'object' && allowedSortFields.has(String((item as Record<string, unknown>).field)) && ['asc', 'desc'].includes(String((item as Record<string, unknown>).direction)))) {
        return NextResponse.json({ message: 'Ordenação inválida.' }, { status: 400, headers });
      }
      sort = parsed as OpportunityListSort[];
    }
    const columnsValue = params.get('columns');
    const columns = columnsValue?.split(',').filter((column): column is OpportunityListColumn => allowedColumns.has(column));
    const groupBy = params.get('groupBy');
    if (groupBy && groupBy !== 'stage') return NextResponse.json({ message: 'groupBy deve ser stage.' }, { status: 400, headers });
    const response = listDemoOpportunities({ filters, sort, columns, groupBy: groupBy as 'stage' | undefined, limit: Number(params.get('limit') ?? 30), cursor: params.get('cursor') ?? undefined });
    return NextResponse.json(response, { headers });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : 'Consulta inválida.' }, { status: 400, headers });
  }
}
