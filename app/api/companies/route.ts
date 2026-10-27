import type { NextRequest } from 'next/server';
import { createCompanyHandler } from '@/features/company-access/infrastructure/company-routes.server';

/** POST /api/companies — cria e vincula a empresa à conta autenticada. */
export function POST(request: NextRequest) {
  return createCompanyHandler(request);
}
