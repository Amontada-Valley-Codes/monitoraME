import type { NextRequest } from 'next/server';
import { billingHandlers } from '@/features/admin/billing/billing-routes.server';

/** DELETE /api/admin/billing/products/{id}/permanent. */
export async function DELETE(request: NextRequest, context: RouteContext<'/api/admin/billing/products/[id]/permanent'>) {
  return billingHandlers.permanentlyDeleteProduct(request, (await context.params).id);
}
