import type { NextRequest } from 'next/server';
import { submitCnpjCardHandler } from '@/features/company-access/infrastructure/company-routes.server';

/** POST /api/companies/me/access-requests/{porte} — envio do cartão CNPJ para conferência posterior. */
export async function POST(request: NextRequest, context: RouteContext<'/api/companies/me/access-requests/[size]'>) {
  return submitCnpjCardHandler(request, (await context.params).size);
}
