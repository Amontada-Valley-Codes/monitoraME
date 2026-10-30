import type { NextRequest } from 'next/server';
import { billingHandlers } from '@/features/admin/billing/billing-routes.server';

/** GET /api/admin/billing/products/archived. */
export function GET(request: NextRequest) {
  return billingHandlers.listArchived(request);
}
