import type { BillingPrice, BillingProduct, CreatePriceDto, CreateProductDto, ReplacePriceDto, UpdateProductDto } from './types';

export class BillingApiError extends Error {
  constructor(public status: number, message: string, public fields: { path: string; message: string }[] = []) {
    super(message);
  }
}

export interface BillingRepository {
  listProducts(): Promise<BillingProduct[]>;
  listArchivedProducts(): Promise<BillingProduct[]>;
  createProduct(dto: CreateProductDto): Promise<BillingProduct>;
  createPrice(productId: string, dto: CreatePriceDto): Promise<BillingPrice>;
  updateProduct(productId: string, dto: UpdateProductDto): Promise<BillingProduct>;
  archiveProduct(productId: string): Promise<BillingProduct | null>;
  restoreProduct(productId: string): Promise<BillingProduct>;
  permanentlyDeleteProduct(productId: string): Promise<void>;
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

type JsonRecord = Record<string, unknown>;
const record = (value: unknown): JsonRecord => value && typeof value === 'object' ? value as JsonRecord : {};
const entityData = (value: unknown) => {
  const item = record(value);
  return { item, props: record(item.props) };
};
const entityId = (item: JsonRecord) => {
  const idValue = item.id ?? item._id;
  if (typeof idValue === 'string') return idValue;
  const nested = record(idValue);
  return typeof nested.value === 'string' ? nested.value : '';
};

/** Normaliza DTOs públicos e entidades serializadas pelo Nest (props/_id) para um contrato de UI único. */
export function normalizeBillingPrice(value: unknown, fallbackProductId = ''): BillingPrice {
  const { item, props } = entityData(value);
  const money = record(props.money ?? item.money);
  const moneyProps = record(money.props);
  const amount = props.amountInCents ?? item.amountInCents ?? money.amountInCents ?? moneyProps.amountInCents;
  const currency = props.currency ?? item.currency ?? money.currency ?? moneyProps.currency;
  const normalized: BillingPrice = {
    id: entityId(item),
    productId: String(props.productId ?? item.productId ?? fallbackProductId),
    stripePriceId: typeof (props.stripePriceId ?? item.stripePriceId) === 'string' ? String(props.stripePriceId ?? item.stripePriceId) : undefined,
    amountInCents: Number(amount),
    currency: String(currency ?? 'BRL') as BillingPrice['currency'],
    interval: String(props.interval ?? item.interval ?? 'month') as BillingPrice['interval'],
    active: Boolean(props.active ?? item.active),
  };
  if (!normalized.id || !normalized.productId || !Number.isFinite(normalized.amountInCents) || normalized.amountInCents <= 0) {
    throw new BillingApiError(502, 'A API retornou um preço em formato inesperado. Atualize a tela ou contate o suporte.');
  }
  return normalized;
}

export function normalizeBillingProduct(value: unknown): BillingProduct {
  const { item, props } = entityData(value);
  const id = entityId(item);
  const prices = Array.isArray(item.prices) ? item.prices : [];
  const normalized: BillingProduct = {
    id,
    code: String(props.code ?? item.code ?? ''),
    stripeProductId: String(props.stripeProductId ?? item.stripeProductId ?? ''),
    name: String(props.name ?? item.name ?? ''),
    description: String(props.description ?? item.description ?? ''),
    active: Boolean(props.active ?? item.active),
    prices: prices.map((price) => normalizeBillingPrice(price, id)),
  };
  if (!normalized.id || !normalized.code || !normalized.name) {
    throw new BillingApiError(502, 'A API retornou um produto em formato inesperado. Atualize a tela ou contate o suporte.');
  }
  return normalized;
}

const normalizeProducts = (value: unknown): BillingProduct[] => Array.isArray(value) ? value.map(normalizeBillingProduct) : [];

export const apiBillingRepository: BillingRepository = {
  async listProducts() {
    const plans = await call<unknown>('/products', 'GET');
    return normalizeProducts(plans);
  },
  async listArchivedProducts() {
    const products = await call<unknown>('/products/archived', 'GET');
    return normalizeProducts(products);
  },
  async createProduct(dto) {
    const result = record(await call<unknown>('/products', 'POST', dto));
    if (result.product && result.price) {
      const product = normalizeBillingProduct(result.product);
      return { ...product, prices: [normalizeBillingPrice(result.price, product.id)] };
    }
    return normalizeBillingProduct(result);
  },
  async createPrice(productId, dto) {
    return normalizeBillingPrice(await call<unknown>(`/products/${id(productId)}/prices`, 'POST', dto), productId);
  },
  async updateProduct(productId, dto) {
    return normalizeBillingProduct(await call<unknown>(`/products/${id(productId)}`, 'PATCH', dto));
  },
  async archiveProduct(productId) {
    return normalizeBillingProduct(await call<unknown>(`/products/${id(productId)}`, 'DELETE'));
  },
  async restoreProduct(productId) {
    return normalizeBillingProduct(await call<unknown>(`/products/${id(productId)}/restore`, 'PATCH'));
  },
  async permanentlyDeleteProduct(productId) {
    await call<unknown>(`/products/${id(productId)}/permanent`, 'DELETE');
  },
  async replacePrice(priceId, dto) {
    return normalizeBillingPrice(await call<unknown>(`/prices/${id(priceId)}`, 'PATCH', dto));
  },
};
