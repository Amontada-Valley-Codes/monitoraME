import { NextResponse, type NextRequest } from 'next/server';
import { proxyBoardRequest } from '../../../../../../features/opportunities/board-proxy.server';

export async function PATCH(request: NextRequest, context: { params: Promise<{ savedOpportunityId: string }> }) {
  const { savedOpportunityId } = await context.params;
  const body = await request.json().catch(() => null) as { blocked?: unknown; reason?: unknown } | null;
  if (typeof body?.blocked !== 'boolean' || (body.blocked && (typeof body.reason !== 'string' || body.reason.trim().length < 1 || body.reason.trim().length > 500))) {
    return NextResponse.json({ message: 'Informe um motivo de 1 a 500 caracteres para bloquear.' }, { status: 400, headers: { 'cache-control': 'private, no-store' } });
  }
  return proxyBoardRequest(request, `/companies/me/opportunities/saved/${encodeURIComponent(savedOpportunityId)}/block`, 'PATCH', body.blocked ? { blocked: true, reason: (body.reason as string).trim() } : { blocked: false });
}
