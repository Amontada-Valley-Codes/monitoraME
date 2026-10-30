import type { NextRequest } from 'next/server';
import { currentSubscriptionHandler } from '@/features/subscriptions/subscription-routes.server';

/** GET /api/subscriptions/me — assinatura e permissões da conta autenticada. */
export function GET(request: NextRequest) {
  return currentSubscriptionHandler(request);
}
