import type { NextRequest } from 'next/server';
import { cnpjReviewHandlers } from '@/features/admin/cnpj-review/cnpj-review-routes.server';

/** POST /api/admin/companies/{companyId}/access-revocations/revert — reverte a revogação vigente. */
export async function POST(request: NextRequest, context: RouteContext<'/api/admin/companies/[companyId]/access-revocations/revert'>) {
  return cnpjReviewHandlers.revert(request, (await context.params).companyId);
}
