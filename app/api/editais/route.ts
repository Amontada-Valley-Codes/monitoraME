import { NextRequest, NextResponse } from 'next/server';
import { getBackendApiUrl } from '@/lib/http/service-urls.server';

const ALLOWED_PARAMS = ['pagina', 'tamanho_pagina', 'busca', 'ano_publicacao', 'ano_compra'] as const;

export async function GET(request: NextRequest) {
  const incoming = request.nextUrl.searchParams;
  const query = new URLSearchParams();
  for (const key of ALLOWED_PARAMS) {
    const value = incoming.get(key);
    if (value !== null) query.set(key, value);
  }

  const headers = new Headers({ Accept: 'application/json' });
  if (request.headers.get('X-Refresh-Force') === 'true') headers.set('X-Refresh-Force', 'true');

  try {
    const upstream = await fetch(`${getBackendApiUrl()}/editais?${query.toString()}`, {
      method: 'GET',
      headers,
      cache: 'no-store',
      signal: request.signal,
    });
    const body = await upstream.text();
    const responseHeaders = new Headers({ 'Cache-Control': 'private, no-store' });
    const contentType = upstream.headers.get('Content-Type');
    const requestId = upstream.headers.get('X-Request-ID');
    if (contentType) responseHeaders.set('Content-Type', contentType);
    if (requestId) responseHeaders.set('X-Request-ID', requestId);
    const cache = upstream.headers.get('X-Cache');
    if (cache) responseHeaders.set('X-Cache', cache);
    return new NextResponse(body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return NextResponse.json(
      { error: { message: 'Serviço temporariamente indisponível.' } },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
}
