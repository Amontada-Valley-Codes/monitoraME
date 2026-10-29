import type { NextRequest } from 'next/server';
import { checkoutHandler } from '@/features/subscriptions/subscription-routes.server';

/** POST /api/subscriptions/checkout — inicia o pagamento do plano escolhido. */
export function POST(request: NextRequest) {
  return checkoutHandler(request);
}
