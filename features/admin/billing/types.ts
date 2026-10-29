/** Respostas de /admin/billing/* (formato confirmado com o backend). */
export type BillingCurrency = 'BRL';
export type BillingInterval = 'month' | 'year';

export type BillingPrice = {
  id: string;
  productId: string;
  stripePriceId: string;
  amountInCents: number;
  currency: BillingCurrency;
  interval: BillingInterval;
  active: boolean;
};

export type BillingProduct = {
  id: string;
  code: string;
  stripeProductId: string;
  name: string;
  description: string;
  active: boolean;
  prices: BillingPrice[];
};

/**
 * Corpos das requisições. Enviam apenas campos editáveis, no mesmo formato das respostas;
 * identificadores vão sempre na rota.
 */
export type CreateProductDto = { code: string; name: string; description: string; amountInCents: number; currency: BillingCurrency; interval: BillingInterval };
export type CreatePriceDto = { amountInCents: number; currency: BillingCurrency; interval: BillingInterval };
export type UpdateProductDto = { name: string; description: string };
export type ReplacePriceDto = { amountInCents: number };
