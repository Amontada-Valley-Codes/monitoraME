import type { NextRequest } from 'next/server';
import { proxyBoardRequest } from '@/features/opportunities/board-proxy.server';

export function GET(request: NextRequest) {
  const params = new URLSearchParams();
  for (const [key, value] of request.nextUrl.searchParams) params.append(key, value);
  return proxyBoardRequest(
    request,
    `/companies/me/opportunities/calendar${params.size ? `?${params}` : ''}`,
    'GET',
  );
}
