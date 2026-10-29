import type { NextRequest } from 'next/server';
import { refreshSubscriptionSessionHandler } from '@/features/subscriptions/subscription-routes.server';

/** POST /api/subscriptions/session — renova a sessão após a confirmação da assinatura. */
export function POST(request: NextRequest) {
  return refreshSubscriptionSessionHandler(request);
}
