import type { NextRequest } from 'next/server';
import { billingHandlers } from '@/features/admin/billing/billing-routes.server';

/** GET /api/admin/billing/products — lista produtos e preços. */
export function GET(request: NextRequest) {
  return billingHandlers.list(request);
}

/** POST /api/admin/billing/products — cria produto e primeiro preço. */
export function POST(request: NextRequest) {
  return billingHandlers.createProduct(request);
}
