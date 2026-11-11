import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';
import { getBackendApiUrl } from '@/lib/http/service-urls.server';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (query.length > 100) return NextResponse.json({ message: 'A pesquisa deve ter até 100 caracteres.' }, { status: 400 });
  try {
    const { data } = await axios.get(`${getBackendApiUrl()}/cnaes`, { params: query ? { q: query } : {}, timeout: 10_000 });
    return NextResponse.json(data, { headers: { 'cache-control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ message: 'Não foi possível consultar o catálogo de CNAEs.' }, { status: 503 });
  }
}
