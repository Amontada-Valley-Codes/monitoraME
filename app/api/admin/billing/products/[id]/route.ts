import type { NextRequest } from 'next/server';
import { billingHandlers } from '@/features/admin/billing/billing-routes.server';

/** PATCH /api/admin/billing/products/{id} — atualiza produto. */
export async function PATCH(request: NextRequest, context: RouteContext<'/api/admin/billing/products/[id]'>) {
  return billingHandlers.updateProduct(request, (await context.params).id);
}

/** DELETE /api/admin/billing/products/{id} — arquiva produto. */
export async function DELETE(request: NextRequest, context: RouteContext<'/api/admin/billing/products/[id]'>) {
  return billingHandlers.archiveProduct(request, (await context.params).id);
}
