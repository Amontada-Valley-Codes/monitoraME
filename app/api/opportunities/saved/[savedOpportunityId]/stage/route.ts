import { NextResponse, type NextRequest } from 'next/server';
import { proxyBoardRequest } from '../../../../../../features/opportunities/board-proxy.server';

export async function PATCH(request: NextRequest, context: { params: Promise<{ savedOpportunityId: string }> }) {
  const { savedOpportunityId } = await context.params;
  const body = await request.json().catch(() => null) as { targetStageId?: unknown; expectedUpdatedAt?: unknown } | null;
  if (!body || typeof body.targetStageId !== 'string' || !body.targetStageId.trim() || (body.expectedUpdatedAt !== undefined && typeof body.expectedUpdatedAt !== 'string')) {
    return NextResponse.json({ message: 'Dados da movimentação inválidos.' }, { status: 400, headers: { 'cache-control': 'private, no-store' } });
  }
  return proxyBoardRequest(request, `/companies/me/opportunities/saved/${encodeURIComponent(savedOpportunityId)}/stage`, 'PATCH', body);
}
