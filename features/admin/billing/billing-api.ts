import type { BillingPrice, BillingProduct, CreatePriceDto, CreateProductDto, ReplacePriceDto, UpdateProductDto } from './types';

export class BillingApiError extends Error {
  constructor(public status: number, message: string, public fields: { path: string; message: string }[] = []) {
    super(message);
  }
}

export interface BillingRepository {
  listProducts(): Promise<BillingProduct[]>;
  createProduct(dto: CreateProductDto): Promise<BillingProduct>;
  createPrice(productId: string, dto: CreatePriceDto): Promise<BillingPrice>;
  updateProduct(productId: string, dto: UpdateProductDto): Promise<BillingProduct>;
  archiveProduct(productId: string): Promise<BillingProduct | null>;
  replacePrice(priceId: string, dto: ReplacePriceDto): Promise<BillingPrice>;
}

async function call<T>(path: string, method: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/admin/billing${path}`, {
    method,
    cache: 'no-store',
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
  if (!response) throw new BillingApiError(0, 'Sem conexão. Verifique a internet e tente novamente.');
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new BillingApiError(response.status, typeof data?.message === 'string' ? data.message : 'Não foi possível concluir a operação.', Array.isArray(data?.fields) ? data.fields : []);
  }
  return data as T;
}

const id = encodeURIComponent;

export const apiBillingRepository: BillingRepository = {
  listProducts: () => call('/products', 'GET'),
  createProduct: (dto) => call('/products', 'POST', dto),
  createPrice: (productId, dto) => call(`/products/${id(productId)}/prices`, 'POST', dto),
  updateProduct: (productId, dto) => call(`/products/${id(productId)}`, 'PATCH', dto),
  archiveProduct: (productId) => call(`/products/${id(productId)}`, 'DELETE'),
  replacePrice: (priceId, dto) => call(`/prices/${id(priceId)}`, 'PATCH', dto),
};
