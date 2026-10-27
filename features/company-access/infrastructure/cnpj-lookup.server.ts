import axios from 'axios';
import { mapOpenCnpjToRegistration, type CnpjLookupResult, type OpenCnpjCompany } from '../domain/company-registration';

const OPENCNPJ_URL = process.env.OPENCNPJ_API_URL ?? 'https://api.opencnpj.org';
const IBGE_URL = 'https://servicodados.ibge.gov.br/api/v1/localidades/estados';
const TIMEOUT = 8_000;

export class CnpjLookupError extends Error {
  constructor(public status: 404 | 429 | 503, message: string) {
    super(message);
  }
}

const normalizeName = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z ]/gi, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
const municipalities = new Map<string, Promise<{ id: number; nome: string }[]>>();

/** Converte nome + UF no código IBGE de 7 dígitos (a OpenCNPJ informa o código SIAFI). */
export async function resolveIbgeCode(city: string | undefined, uf: string | undefined): Promise<string | null> {
  if (!city || !uf || !/^[A-Z]{2}$/i.test(uf)) return null;
  const key = uf.toUpperCase();
  if (!municipalities.has(key)) {
    const request = axios.get<{ id: number; nome: string }[]>(`${IBGE_URL}/${key}/municipios`, { timeout: TIMEOUT }).then((response) => response.data);
    municipalities.set(key, request);
    request.catch(() => municipalities.delete(key));
  }
  try {
    const list = await municipalities.get(key)!;
    const match = list.find((item) => normalizeName(item.nome) === normalizeName(city));
    return match ? String(match.id) : null;
  } catch {
    return null;
  }
}

export async function lookupCnpj(cnpj: string): Promise<CnpjLookupResult> {
  let company: OpenCnpjCompany;
  try {
    const response = await axios.get<OpenCnpjCompany>(`${OPENCNPJ_URL}/${encodeURIComponent(cnpj)}`, { timeout: TIMEOUT });
    company = response.data;
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status === 404) throw new CnpjLookupError(404, 'CNPJ não encontrado na base pública. Preencha os dados manualmente.');
    if (status === 429) throw new CnpjLookupError(429, 'Muitas consultas em sequência. Aguarde um instante ou preencha manualmente.');
    throw new CnpjLookupError(503, 'Consulta automática indisponível no momento. Preencha os dados manualmente.');
  }
  return mapOpenCnpjToRegistration(company, await resolveIbgeCode(company.municipio, company.uf));
}
