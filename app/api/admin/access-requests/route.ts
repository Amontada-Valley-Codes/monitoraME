import type { NextRequest } from 'next/server';
import { cnpjReviewHandlers } from '@/features/admin/cnpj-review/cnpj-review-routes.server';

/** GET /api/admin/access-requests — solicitações por situação, com paginação. */
export function GET(request: NextRequest) {
  return cnpjReviewHandlers.list(request);
}
