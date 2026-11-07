import { z } from 'zod';

/**
 * Public landing preview of one municipality. It carries only the three
 * answers shown on the landing page; the full overview stays behind the lead
 * gate and the subscription.
 */
export type PreviewSizeSegment = 'MICRO' | 'EPP' | 'DEMAIS' | 'NAO_IDENTIFICADO';

export interface MunicipalPreview {
  municipality_code: string;
  year: number;
  /** True while the fiscal year is still open (current year). */
  partial: boolean;
  /** Year originally requested when it had no published payments yet. */
  fallback_from_year: number | null;
  last_published_competence: string | null;
  total_paid_cents: number;
  sizes: Array<{ segment: PreviewSizeSegment; percent: number }>;
  local_share_percent: number | null;
}

export interface PreviewPeriod {
  year: number;
  data_inicial: string;
  data_final: string;
  partial: boolean;
}

// Zod 4 numbers already reject Infinity/NaN.
const upstreamSchema = z.looseObject({
  kpis: z.looseObject({
    total_compras_centavos: z.number(),
    percentual_participacao_me: z.number().optional(),
    percentual_compras_fornecedores_locais: z.number().optional(),
  }),
  participacao_por_porte_empresarial: z.array(z.looseObject({
    porte: z.string(),
    percentual: z.number(),
  })).default([]),
  competencias_publicadas: z.array(z.string()).default([]),
  data_available: z.boolean().optional(),
});

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Current year up to the end of the current month (the pipeline rejects
 * months that are not published yet), then the previous closed year.
 */
export function previewPeriods(now: Date): [PreviewPeriod, PreviewPeriod] {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return [
    { year, data_inicial: `${year}-01-01`, data_final: `${year}-${pad(month)}-${pad(lastDay)}`, partial: true },
    { year: year - 1, data_inicial: `${year - 1}-01-01`, data_final: `${year - 1}-12-31`, partial: false },
  ];
}

/**
 * Link to the full municipal analytics (behind the lead gate), keeping the
 * municipality and the same period shown in the preview.
 */
export function municipalAnalyticsHref(municipalityCode: string, year: number, now: Date): string {
  const period = previewPeriods(now).find((item) => item.year === year)
    ?? { data_inicial: `${year}-01-01`, data_final: `${year}-12-31` };
  const params = new URLSearchParams({
    municipality_tce_code: municipalityCode,
    start_date: period.data_inicial,
    end_date: period.data_final,
  });
  return `/analitico/municipios?${params.toString()}`;
}

const connectorWords = new Set(['DA', 'DAS', 'DE', 'DO', 'DOS', 'E']);

/** "SAO GONCALO DO AMARANTE" -> "Sao Goncalo do Amarante". */
export function municipalityLabel(name: string): string {
  return name
    .split(' ')
    .map((word, index) => (index > 0 && connectorWords.has(word)
      ? word.toLowerCase()
      : `${word.charAt(0)}${word.slice(1).toLowerCase()}`))
    .join(' ');
}

export class MunicipalPreviewResponseError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'MunicipalPreviewResponseError';
  }
}

/**
 * Projects the pipeline municipal overview into the public preview.
 * Returns null when the period has no paid expenses to show. Percentages are
 * copied from the contract; nothing is recalculated here.
 */
export function toMunicipalPreview(
  raw: unknown,
  period: PreviewPeriod,
  municipalityCode: string,
): MunicipalPreview | null {
  const parsed = upstreamSchema.safeParse(raw);
  if (!parsed.success) {
    throw new MunicipalPreviewResponseError('Os dados do município não puderam ser processados.', { cause: parsed.error });
  }
  const data = parsed.data;
  if (data.data_available === false || data.kpis.total_compras_centavos <= 0) return null;

  const sizePercent = (porte: string) =>
    data.participacao_por_porte_empresarial.find((item) => item.porte === porte)?.percentual;
  const sizes: MunicipalPreview['sizes'] = [];
  const pushSize = (segment: PreviewSizeSegment, percent: number | undefined) => {
    if (percent !== undefined) sizes.push({ segment, percent });
  };
  // "Microempresas" is the contract's own ME + MEI share.
  pushSize('MICRO', data.kpis.percentual_participacao_me);
  pushSize('EPP', sizePercent('EPP'));
  pushSize('DEMAIS', sizePercent('DEMAIS'));
  pushSize('NAO_IDENTIFICADO', sizePercent('NAO_IDENTIFICADO'));

  const published = data.competencias_publicadas
    .filter((competence) => competence.startsWith(`${period.year}-`))
    .sort();

  return {
    municipality_code: municipalityCode,
    year: period.year,
    partial: period.partial,
    fallback_from_year: null,
    last_published_competence: published.at(-1) ?? null,
    total_paid_cents: data.kpis.total_compras_centavos,
    sizes,
    local_share_percent: data.kpis.percentual_compras_fornecedores_locais ?? null,
  };
}

const compactCurrency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
});
const percentFormat = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const monthFormat = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' });

export function formatCompactCents(cents: number): string {
  return compactCurrency.format(cents / 100);
}

export function formatPercent(value: number): string {
  return `${percentFormat.format(value)}%`;
}

/** "2026-10" -> "outubro". */
export function formatCompetenceMonth(competence: string): string | null {
  const match = /^(\d{4})-(\d{2})$/.exec(competence);
  if (!match) return null;
  return monthFormat.format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)));
}
