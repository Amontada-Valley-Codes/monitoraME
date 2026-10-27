import { NextRequest, NextResponse } from 'next/server';
import { isValidCnpj, normalizeCnpj } from '@/features/company-access/domain/cnpj';
import { CnpjLookupError, lookupCnpj } from '@/features/company-access/infrastructure/cnpj-lookup.server';

const headers = { 'cache-control': 'private, no-store' };

/** Consulta pública de CNPJ para pré-preencher o cadastro. Exige sessão para evitar uso como proxy aberto. */
export async function GET(request: NextRequest, context: RouteContext<'/api/cnpj/[cnpj]'>) {
  if (!request.cookies.has('access_token') && !request.cookies.has('refresh_token')) {
    return NextResponse.json({ message: 'Entre na sua conta para consultar o CNPJ.' }, { status: 401, headers });
  }
  const cnpj = normalizeCnpj((await context.params).cnpj);
  if (!isValidCnpj(cnpj)) return NextResponse.json({ message: 'CNPJ inválido. Confira os dígitos verificadores.' }, { status: 400, headers });

  try {
    return NextResponse.json(await lookupCnpj(cnpj), { headers });
  } catch (error) {
    if (error instanceof CnpjLookupError) return NextResponse.json({ message: error.message }, { status: error.status, headers });
    return NextResponse.json({ message: 'Consulta automática indisponível no momento. Preencha os dados manualmente.' }, { status: 503, headers });
  }
}
