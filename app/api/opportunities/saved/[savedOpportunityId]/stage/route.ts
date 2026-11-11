import { NextResponse, type NextRequest } from 'next/server';
import { moveDemoBoardCard } from '@/features/opportunities/board-repository';

export async function PATCH(request: NextRequest, context: { params: Promise<{ savedOpportunityId: string }> }) {
  const { savedOpportunityId } = await context.params;
  const body = await request.json().catch(() => null) as { targetStageId?: unknown; expectedUpdatedAt?: unknown } | null;
  if (!request.headers.get('Idempotency-Key')) return NextResponse.json({ message: 'Idempotency-Key obrigatória.' }, { status: 400 });
  if (typeof body?.targetStageId !== 'string') return NextResponse.json({ message: 'targetStageId obrigatório.' }, { status: 400 });
  const result = moveDemoBoardCard(savedOpportunityId, body.targetStageId, typeof body.expectedUpdatedAt === 'string' ? body.expectedUpdatedAt : undefined);
  return NextResponse.json(result.conflict ? { code: 'BOARD_CONFLICT', message: 'O cartão foi atualizado. O quadro foi recarregado.', board: result.board } : { board: result.board }, {
    status: result.conflict ? 409 : 200,
    headers: { 'cache-control': 'private, no-store', 'x-data-mode': 'demo' },
  });
}
