import type { NextRequest } from 'next/server';
import { billingHandlers } from '@/features/admin/billing/billing-routes.server';

/** POST /api/admin/billing/products/{id}/prices — cria preço para o produto. */
export async function POST(request: NextRequest, context: RouteContext<'/api/admin/billing/products/[id]/prices'>) {
  return billingHandlers.createPrice(request, (await context.params).id);
}
