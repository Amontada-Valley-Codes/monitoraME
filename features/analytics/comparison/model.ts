import type { ComparisonMunicipality, ComparisonQuery, ComparisonResponse, Unit } from './types';

export const COMPARISON_EXERCISES = ['2025', '2024', '2023', '2022', '2021'] as const;

/** Uma cor fixa por posição; a ordem da seleção define a cor de cada município. */
export const MUNICIPALITY_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
] as const;

export type ComparisonSeries = { key: string; code: string; label: string; color: string };

export function comparisonExerciseFilters(exercise: string) {
  const normalized = /^\d{4}$/.test(exercise) ? exercise : '2025';
  return {
    data_inicial: `${normalized}-01-01`,
    data_final: `${normalized}-12-31`,
  };
}

/** Monta a consulta na ordem escolhida, sem códigos vazios ou repetidos. */
export function buildComparisonQuery(codes: readonly string[], exercise: string): ComparisonQuery {
  const unique = [...new Set(codes.filter((code) => /^\d{3}$/.test(code)))];
  return { codigo_municipio_tce: unique, ...comparisonExerciseFilters(exercise) };
}

export function titleCaseMunicipality(name: string): string {
  const lowerWords = new Set(['da', 'de', 'do', 'das', 'dos', 'e']);
  return name
    .toLocaleLowerCase('pt-BR')
    .split(/\s+/)
    .filter(Boolean)
    .map((word, index) =>
      index > 0 && lowerWords.has(word)
        ? word
        : word.charAt(0).toLocaleUpperCase('pt-BR') + word.slice(1),
    )
    .join(' ');
}

export function seriesKey(code: string) {
  return `m${code}`;
}

export function comparisonSeries(data: Pick<ComparisonResponse, 'municipios'>): ComparisonSeries[] {
  return data.municipios.map((municipality, index) => ({
    key: seriesKey(municipality.codigo_municipio_tce),
    code: municipality.codigo_municipio_tce,
    label: municipalityLabel(municipality),
    color: MUNICIPALITY_COLORS[index % MUNICIPALITY_COLORS.length],
  }));
}

export function municipalityLabel(municipality: ComparisonMunicipality): string {
  return municipality.overview.municipio?.nome ?? municipality.nome ?? municipality.codigo_municipio_tce;
}

export function municipalitySummary(municipality: ComparisonMunicipality) {
  const overview = municipality.overview;
  const requested = overview.competencias_solicitadas.length;
  const published = overview.competencias_publicadas.length;
  const missing = overview.competencias_ausentes.length;
  return {
    location: [municipalityLabel(municipality), overview.municipio?.uf ?? 'CE'].join(' / '),
    status: overview.status_exercicio ?? (missing > 0 ? 'Cobertura parcial' : 'Dados publicados'),
    payments: overview.totais_filtrados?.pagamentos ?? overview.totais_brutos?.pagamentos ?? null,
    coverageLabel: overview.cobertura_cadastral ? 'Cobertura cadastral' : 'Competências publicadas',
    coverage:
      overview.cobertura_cadastral?.percentual ?? (requested > 0 ? (published / requested) * 100 : null),
  };
}

/**
 * Uma linha por mês, com uma coluna por município. Competência ausente vira `null`
 * para o gráfico mostrar lacuna em vez de zero.
 */
export function evolutionRows(data: Pick<ComparisonResponse, 'comparacao' | 'municipios'>) {
  const missing = new Map(
    data.municipios.map((municipality) => [
      municipality.codigo_municipio_tce,
      new Set(municipality.overview.competencias_ausentes),
    ]),
  );
  return data.comparacao.evolucao_compras_consideradas.map((item, index) => {
    const row: Record<string, unknown> = {
      date: periodDate(item.periodo, index + 1),
      label: periodLabel(item.periodo),
    };
    for (const value of item.valores) {
      row[seriesKey(value.codigo_municipio_tce)] = missing.get(value.codigo_municipio_tce)?.has(item.periodo)
        ? null
        : value.compras_consideradas_centavos;
    }
    return row;
  });
}

/** Códigos dos municípios com o maior valor (mais de um em caso de empate). */
export function leadingCodes(values: ReadonlyArray<{ codigo_municipio_tce: string; valor: number | null }>): string[] {
  const available = values.filter((item): item is { codigo_municipio_tce: string; valor: number } => item.valor !== null);
  if (available.length < 2) return [];
  const max = Math.max(...available.map((item) => item.valor));
  const leaders = available.filter((item) => item.valor === max).map((item) => item.codigo_municipio_tce);
  return leaders.length === available.length ? [] : leaders;
}

/** Diferença entre o maior e o menor valor disponível. */
export function valueSpread(values: ReadonlyArray<{ valor: number | null }>): number | null {
  const available = values.map((item) => item.valor).filter((value): value is number => value !== null);
  if (available.length < 2) return null;
  return Math.max(...available) - Math.min(...available);
}

export function isMoneyUnit(unit: Unit) {
  return unit === 'CENTAVOS';
}

function periodDate(value: string, position: number): Date {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  return match
    ? new Date(Number(match[1]), Number(match[2]) - 1, 15, 12)
    : new Date(2000, Math.max(0, position - 1), 15, 12);
}

function periodLabel(value: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return `${months[Number(match[2]) - 1] ?? match[2]}/${match[1]}`;
}
