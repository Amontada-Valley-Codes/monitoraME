import axios from 'axios';
import { NextResponse, type NextRequest } from 'next/server';
import { getBackendApiUrl } from '../../../lib/http/service-urls.server';
import { accessTokenFrom, backendError, privateHeaders } from './backend.server';
import { emptyRegistration, type CnpjLookupResult } from '../domain/company-registration';
import { isValidCnpj, normalizeCnpj } from '../domain/cnpj';

type LookupDto = {
  cnpj: string;
  legalName: string;
  tradeName: string | null;
  registrationStatus: string | null;
  companySize: 'MEI' | 'ME' | 'EPP' | null;
  primaryCnae: string | null;
  secondaryCnaes: string[];
  email: string | null;
  phone: string | null;
  address: { street: string | null; number: string | null; complement: string | null; neighborhood: string | null; city: string | null; state: string | null; zipCode: string | null; municipalityCode: string | null };
};

export async function lookupCompanyRoute(request: NextRequest, rawCnpj: string) {
  const cnpj = normalizeCnpj(rawCnpj);
  if (!isValidCnpj(cnpj)) return NextResponse.json({ message: 'CNPJ inválido. Confira os dígitos verificadores.' }, { status: 400, headers: privateHeaders });
  try {
    const token = accessTokenFrom(request);
    const { data } = await axios.get<LookupDto>(`${getBackendApiUrl()}/companies/cnpj/${encodeURIComponent(cnpj)}`, {
      timeout: 12_000,
      headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    const registration = {
      ...emptyRegistration(cnpj),
      legalName: data.legalName ?? '',
      tradeName: data.tradeName ?? '',
      companySize: data.companySize ?? '',
      primaryCnae: data.primaryCnae ?? '',
      secondaryCnaes: data.secondaryCnaes ?? [],
      phone: data.phone ?? '',
      email: data.email ?? '',
      address: {
        street: data.address?.street ?? '', number: data.address?.number ?? '', complement: data.address?.complement ?? '',
        neighborhood: data.address?.neighborhood ?? '', city: data.address?.city ?? '', state: data.address?.state ?? '',
        zipCode: data.address?.zipCode ?? '', municipalityCode: data.address?.municipalityCode ?? '',
      },
    } as CnpjLookupResult['registration'];
    const missingFields = [
      ['Razão social', registration.legalName], ['Porte', registration.companySize], ['CNAE principal', registration.primaryCnae],
      ['Telefone', registration.phone], ['E-mail', registration.email], ['Logradouro', registration.address.street],
      ['CEP', registration.address.zipCode], ['Código IBGE do município', registration.address.municipalityCode],
    ].filter(([, value]) => !value).map(([label]) => label as string);
    return NextResponse.json({ registration, registrationStatus: data.registrationStatus, anonymized: false, missingFields } satisfies CnpjLookupResult, { headers: privateHeaders });
  } catch (error) {
    return backendError(error, 'Não foi possível consultar o CNPJ. Preencha os dados manualmente.');
  }
}
