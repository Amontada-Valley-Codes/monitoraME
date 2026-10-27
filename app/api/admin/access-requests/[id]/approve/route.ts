import type { NextRequest } from 'next/server';
import { cnpjReviewHandlers } from '@/features/admin/cnpj-review/cnpj-review-routes.server';

/** PATCH /api/admin/access-requests/{id}/approve — cartão CNPJ validado na revisão posterior. */
export async function PATCH(request: NextRequest, context: RouteContext<'/api/admin/access-requests/[id]/approve'>) {
  return cnpjReviewHandlers.validate(request, (await context.params).id);
}
