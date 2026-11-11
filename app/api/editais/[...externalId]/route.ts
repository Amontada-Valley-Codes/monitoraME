import { NextRequest, NextResponse } from 'next/server';
import { getBackendApiUrl } from '@/lib/http/service-urls.server';

type RouteContext = { params: Promise<{ externalId: string[] }> };
const ALLOWED_SUFFIXES = new Set(['itens', 'anexos', 'historico']);

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { externalId } = await params;
  if (!externalId.length || externalId.some((part) => !part || part === '.' || part === '..')) {
    return NextResponse.json({ error: { message: 'Identificador inválido.' } }, { status: 400 });
  }
  const lastPart = externalId.at(-1);
  const idParts = lastPart && ALLOWED_SUFFIXES.has(lastPart) ? externalId.slice(0, -1) : externalId;
  if (!idParts.length || idParts.join('/').length > 200) {
    return NextResponse.json({ error: { message: 'Identificador inválido.' } }, { status: 400 });
  }
  const path = externalId.map((part) => encodeURIComponent(part)).join('/');
  try {
    const upstream = await fetch(`${getBackendApiUrl()}/editais/${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: request.signal,
    });
    const body = await upstream.text();
    const headers = new Headers({ 'Cache-Control': 'private, no-store' });
    const contentType = upstream.headers.get('Content-Type');
    const requestId = upstream.headers.get('X-Request-ID');
    const cache = upstream.headers.get('X-Cache');
    if (contentType) headers.set('Content-Type', contentType);
    if (requestId) headers.set('X-Request-ID', requestId);
    if (cache) headers.set('X-Cache', cache);
    return new NextResponse(body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ error: { message: 'Serviço temporariamente indisponível.' } }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
