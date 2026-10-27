import type { NextRequest } from 'next/server';
import { cnpjReviewHandlers } from '@/features/admin/cnpj-review/cnpj-review-routes.server';

type Context = RouteContext<'/api/admin/companies/[companyId]/access-revocations'>;

/** GET /api/admin/companies/{companyId}/access-revocations — histórico de revogações. */
export async function GET(request: NextRequest, context: Context) {
  return cnpjReviewHandlers.history(request, (await context.params).companyId);
}

/** POST /api/admin/companies/{companyId}/access-revocations — revoga o acesso com motivo. */
export async function POST(request: NextRequest, context: Context) {
  return cnpjReviewHandlers.revoke(request, (await context.params).companyId);
}
