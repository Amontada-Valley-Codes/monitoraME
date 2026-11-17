import type { NextRequest } from 'next/server';
import { proxyBoardRequest } from '../../../../features/opportunities/board-proxy.server';

export function GET(request: NextRequest) {
  const params = new URLSearchParams();
  for (const key of ['limit', 'filters', 'cursor']) {
    const value = request.nextUrl.searchParams.get(key);
    if (value !== null) params.set(key, value);
  }
  return proxyBoardRequest(request, `/companies/me/opportunities/board${params.size ? `?${params}` : ''}`, 'GET');
}
