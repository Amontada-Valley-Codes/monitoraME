import { NextRequest, NextResponse } from 'next/server';
import { getBackendApiUrl } from '@/lib/http/service-urls.server';

export async function GET(request: NextRequest) {
  const externalId = request.nextUrl.searchParams.get('external_id')?.trim();
  if (!externalId || externalId.length > 200) {
    return NextResponse.json({ error: { message: 'Identificador inválido.' } }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${getBackendApiUrl()}/editais/${encodeURIComponent(externalId)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: request.signal,
    });
    const body = await upstream.text();
    const headers = new Headers({ 'Cache-Control': 'private, no-store' });
    for (const name of ['Content-Type', 'X-Request-ID', 'X-Cache']) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new NextResponse(body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ error: { message: 'Serviço temporariamente indisponível.' } }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
