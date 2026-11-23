import type { NextRequest } from 'next/server';
import { proxyBoardRequest } from '@/features/opportunities/board-proxy.server';

export function PATCH(request: NextRequest) {
  return proxyBoardRequest(request, '/notifications/read-all', 'PATCH');
}
