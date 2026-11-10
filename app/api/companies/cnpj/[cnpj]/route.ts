import type { NextRequest } from 'next/server';
import { lookupCompanyRoute } from '@/features/company-access/infrastructure/company-lookup-route.server';

export async function GET(request: NextRequest, { params }: { params: Promise<{ cnpj: string }> }) {
  const { cnpj } = await params;
  return lookupCompanyRoute(request, cnpj);
}
