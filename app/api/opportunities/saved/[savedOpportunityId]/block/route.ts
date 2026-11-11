import { NextResponse, type NextRequest } from 'next/server';
import { blockDemoBoardCard } from '@/features/opportunities/board-repository';

export async function PATCH(request: NextRequest, context: { params: Promise<{ savedOpportunityId: string }> }) {
  const { savedOpportunityId } = await context.params;
  const body = await request.json().catch(() => null) as { blocked?: unknown; reason?: unknown } | null;
  if (!request.headers.get('Idempotency-Key')) return NextResponse.json({ message: 'Idempotency-Key obrigatória.' }, { status: 400 });
  if (typeof body?.blocked !== 'boolean') return NextResponse.json({ message: 'blocked obrigatório.' }, { status: 400 });
  if (body.blocked && (typeof body.reason !== 'string' || body.reason.trim().length === 0)) return NextResponse.json({ message: 'Informe o motivo do bloqueio.' }, { status: 400 });
  const result = blockDemoBoardCard(savedOpportunityId, body.blocked, typeof body.reason === 'string' ? body.reason.trim() : null);
  return NextResponse.json(result.conflict ? { code: 'BOARD_CONFLICT', message: 'O cartão não está mais disponível. O quadro foi recarregado.', board: result.board } : { board: result.board }, {
    status: result.conflict ? 409 : 200,
    headers: { 'cache-control': 'private, no-store', 'x-data-mode': 'demo' },
  });
}
