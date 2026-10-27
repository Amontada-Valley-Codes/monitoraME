import type { NextRequest } from 'next/server';
import { billingHandlers } from '@/features/admin/billing/billing-routes.server';

/** PATCH /api/admin/billing/prices/{id} — substitui o valor do preço. */
export async function PATCH(request: NextRequest, context: RouteContext<'/api/admin/billing/prices/[id]'>) {
  return billingHandlers.replacePrice(request, (await context.params).id);
}
