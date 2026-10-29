import type { NextRequest } from 'next/server';
import { listPlansHandler } from '@/features/subscriptions/subscription-routes.server';

/** GET /api/subscriptions/plans — planos ativos para contratação. */
export function GET(request: NextRequest) {
  return listPlansHandler(request);
}
