import type { NextRequest } from 'next/server';
import { proxyBoardRequest } from '@/features/opportunities/board-proxy.server';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return Response.json({ message: 'Identificador de notificação inválido.' }, { status: 400, headers: { 'Cache-Control': 'private, no-store' } });
  }
  return proxyBoardRequest(request, `/notifications/${id}/read`, 'PATCH');
}
