import { NextRequest, NextResponse } from 'next/server';

const validUf = /^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/u;

export async function GET(request: NextRequest) {
  const uf = request.nextUrl.searchParams.get('uf')?.toUpperCase() ?? '';
  if (!validUf.test(uf)) return NextResponse.json({ message: 'Informe uma UF brasileira válida.' }, { status: 400 });
  try {
    const result = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios`, { cache: 'force-cache', next: { revalidate: 86_400 } });
    if (!result.ok) throw new Error('IBGE unavailable');
    const municipalities = await result.json() as { id: number; nome: string }[];
    return NextResponse.json({ items: municipalities.map(({ id, nome }) => ({ ibgeCode: String(id), name: nome, uf })) }, { headers: { 'cache-control': 'public, max-age=3600, stale-while-revalidate=86400' } });
  } catch {
    return NextResponse.json({ message: 'Não foi possível consultar municípios do IBGE.' }, { status: 503 });
  }
}
