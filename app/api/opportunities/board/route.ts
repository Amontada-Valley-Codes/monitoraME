import { NextResponse } from 'next/server';
import { pageDemoBoard } from '@/features/opportunities/board-repository';
import type { NextRequest } from 'next/server';

const headers = { 'cache-control': 'private, no-store', 'x-data-mode': 'demo' };

/** Fixture temporária do contrato de board até a rota do backend estar disponível. */
export function GET(request: NextRequest) {
  const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get('limit') ?? 30) || 30));
  const filters = request.nextUrl.searchParams.get('filters');
  let parsedFilters: Record<string, unknown> = {};
  if (filters) {
    try {
      const parsed: unknown = JSON.parse(filters);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
      parsedFilters = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ message: 'O filtro deve conter um objeto JSON válido.' }, { status: 400, headers });
    }
  }
  const cursor = request.nextUrl.searchParams.get('cursor');
  try {
    return NextResponse.json(pageDemoBoard(limit, parsedFilters, cursor), { headers });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : 'Cursor invÃ¡lido.' }, { status: 400, headers });
  }
}
