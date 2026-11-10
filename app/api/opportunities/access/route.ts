import type { NextRequest } from 'next/server';
import { getOpportunityAccessHandler } from '@/features/opportunities/access-route.server';

export function GET(request: NextRequest) {
  return getOpportunityAccessHandler(request);
}
