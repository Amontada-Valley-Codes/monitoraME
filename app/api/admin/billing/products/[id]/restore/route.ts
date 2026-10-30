import type { NextRequest } from 'next/server';
import { billingHandlers } from '@/features/admin/billing/billing-routes.server';

/** PATCH /api/admin/billing/products/{id}/restore. */
export async function PATCH(request: NextRequest, context: RouteContext<'/api/admin/billing/products/[id]/restore'>) {
  return billingHandlers.restoreProduct(request, (await context.params).id);
}
