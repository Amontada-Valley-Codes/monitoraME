import { z } from 'zod';

export const MIN_COMPARISON_MUNICIPALITIES = 2;
export const MAX_COMPARISON_MUNICIPALITIES = 4;

function validCivilDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.getUTCFullYear() === Number(match[1])
    && date.getUTCMonth() === Number(match[2]) - 1
    && date.getUTCDate() === Number(match[3]);
}

export const comparisonQuerySchema = z
  .object({
    codigo_municipio_tce: z
      .array(z.string().regex(/^\d{3}$/))
      .min(MIN_COMPARISON_MUNICIPALITIES)
      .max(MAX_COMPARISON_MUNICIPALITIES)
      .refine((codes) => new Set(codes).size === codes.length),
    data_inicial: z.string().refine(validCivilDate),
    data_final: z.string().refine(validCivilDate),
  })
  .refine((query) => query.data_inicial <= query.data_final);
