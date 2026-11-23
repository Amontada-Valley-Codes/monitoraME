import type { NextRequest } from 'next/server';
import { proxyBoardRequest } from '@/features/opportunities/board-proxy.server';

export function GET(request: NextRequest) {
  const params = new URLSearchParams();
  for (const key of ['page', 'perPage', 'unreadOnly']) {
    const value = request.nextUrl.searchParams.get(key);
    if (value !== null) params.set(key, value);
  }
  return proxyBoardRequest(request, `/notifications${params.size ? `?${params}` : ''}`, 'GET');
}
