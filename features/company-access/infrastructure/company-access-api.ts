import { refreshSessionAcrossTabs } from '../../../shared/auth/refresh-lock';
import { CompanyAccessRequest } from '../domain/entities';
import type { AccessRequestPath, CnpjLookupResult, CreateCompanyDto } from '../domain/company-registration';

export type CreatedCompany = { id: string; status: string; documentUploaded?: boolean; documentError?: string };

/** Erro de API com o status HTTP, para a interface tratar duplicidade, validação e indisponibilidade. */
export class CompanyAccessApiError extends Error {
  constructor(public status: number, message: string, public fields: { path: string; message: string }[] = [], public retryAfter: string | null = null) {
    super(message);
  }
}

export interface ICompanyAccessRepository {
  getRequestStatus(cnpj: string): Promise<CompanyAccessRequest>;
  lookupCnpj(cnpj: string): Promise<CnpjLookupResult>;
  createCompany(data: CreateCompanyDto, fileOrKey: File | string, idempotencyKey?: string): Promise<CreatedCompany>;
  submitAccessRequest(companySize: AccessRequestPath, file: File): Promise<unknown>;
}

/**
 * Chama as rotas internas; em sessão expirada, renova uma vez e repete a chamada. A renovação é a compartilhada
 * entre abas, para não reenviar ao backend um refresh token que outra chamada já rotacionou.
 */
async function request<T>(input: string, init: RequestInit, fallback: string): Promise<T> {
  const send = () => fetch(input, { ...init, credentials: 'same-origin', cache: 'no-store' });
  let response = await send().catch(() => null);
  if (response?.status === 401) {
    const refreshed = await refreshSessionAcrossTabs().then(() => true, () => false);
    if (refreshed) response = await send().catch(() => null);
  }
  if (!response) throw new CompanyAccessApiError(0, 'Sem conexão. Verifique a internet e tente novamente.');
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new CompanyAccessApiError(response.status, typeof body.message === 'string' ? body.message : fallback, Array.isArray(body.fields) ? body.fields : [], response.headers.get('retry-after'));
  return body as T;
}

export const companyAccessApiRepository: ICompanyAccessRepository = {
  async getRequestStatus(cnpj: string): Promise<CompanyAccessRequest> {
    const res = await fetch(`/api/access-requests/${cnpj}`);
    if (!res.ok) throw new Error('Erro ao buscar status da solicitação.');
    return res.json();
  },

  lookupCnpj(cnpj) {
    return request<CnpjLookupResult>(`/api/companies/cnpj/${encodeURIComponent(cnpj)}`, { method: 'GET' }, 'Consulta automática indisponível. Preencha os dados manualmente.');
  },

  async createCompany(data, fileOrKey, idempotencyKey) {
    const withFile = fileOrKey instanceof File;
    const form = new FormData();
    if (withFile) {
      form.append('company', JSON.stringify(data));
      form.append('file', fileOrKey);
    }
    const body = await request<{ company: CreatedCompany }>(
      '/api/companies',
      { method: 'POST', headers: withFile ? { 'Idempotency-Key': idempotencyKey ?? '' } : { 'Content-Type': 'application/json', 'Idempotency-Key': fileOrKey as string }, body: withFile ? form : JSON.stringify(data) },
      'Erro ao registrar os dados da empresa.',
    );
    return body.company;
  },

  submitAccessRequest(companySize, file) {
    const formData = new FormData();
    formData.append('file', file);
    return request(`/api/companies/me/access-requests/${companySize}`, { method: 'POST', body: formData }, 'Erro ao enviar o cartão CNPJ.');
  },
};
