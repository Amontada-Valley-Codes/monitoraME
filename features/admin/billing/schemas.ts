import { z } from 'zod';
import type { BillingInterval } from './types';

export const intervalLabel: Record<BillingInterval, string> = { month: 'Mensal', year: 'Anual' };

export const MAX_AMOUNT_IN_CENTS = 10_000_000;

/** Converte "49,90" / "1.299,00" / "49.9" em centavos inteiros. Retorna NaN se inválido. */
export function parseBrlToCents(value: string): number {
  const text = value.replace(/\s|R\$/g, '');
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+([.,]\d{1,2})?$/.test(text)) return Number.NaN;
  const normalized = text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text;
  return Math.round(Number(normalized) * 100);
}

export const formatCents = (cents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);

export const formatCentsInput = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');

const amount = z
  .string()
  .transform(parseBrlToCents)
  .refine((cents) => Number.isFinite(cents), 'Informe um valor em reais, por exemplo 49,90.')
  .refine((cents) => cents > 0, 'O valor deve ser maior que zero.')
  .refine((cents) => cents <= MAX_AMOUNT_IN_CENTS, 'Valor acima do limite permitido.');

const currency = z.literal('BRL', { error: 'Moeda não suportada.' });
const interval = z.enum(['month', 'year'], { error: 'Selecione a periodicidade.' });
const name = z.string().trim().min(2, 'Informe o nome do produto.').max(80, 'Use no máximo 80 caracteres.');
const description = z.string().trim().min(5, 'Descreva o produto (mínimo de 5 caracteres).').max(500, 'Use no máximo 500 caracteres.');

export const billingIdSchema = z.uuid('Identificador inválido.');

export const createProductSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z][A-Z0-9_]{1,39}$/, 'Use letras maiúsculas, números e _ (ex.: ANALYTICS).'),
  name,
  description,
  amountInCents: amount,
  currency,
  interval,
});

export const createPriceSchema = z.object({ amountInCents: amount, currency, interval });
export const updateProductSchema = z.object({ name, description });
export const replacePriceSchema = z.object({ amountInCents: amount });

/** O servidor recebe centavos já convertidos; estes esquemas validam o corpo final. */
const cents = z.number().int('Valor em centavos deve ser inteiro.').positive('O valor deve ser maior que zero.').max(MAX_AMOUNT_IN_CENTS);
export const createProductBodySchema = createProductSchema.extend({ amountInCents: cents });
export const createPriceBodySchema = createPriceSchema.extend({ amountInCents: cents });
export const replacePriceBodySchema = replacePriceSchema.extend({ amountInCents: cents });
