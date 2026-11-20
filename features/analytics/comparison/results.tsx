'use client';

import { ArrowUpRight, Equal, Info, TrendingUp } from 'lucide-react';
import { useRef, useState } from 'react';
import { PieCenter } from '@/components/charts/pie-center';
import { PieChart } from '@/components/charts/pie-chart';
import { PieSlice } from '@/components/charts/pie-slice';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipTrigger } from '@/components/ui/tooltip';
import { ChartInfoTooltip, ChartPanel } from '@/shared/components/chart-panel';
import { CopyChartButton } from '@/shared/components/copy-chart-button';
import { money, number, percent, points } from '@/shared/lib/format';
import { BarsChart, expenseShortLabel, TrendChart } from '../components/charts';
import { ChartSwitchButton } from '../components/chart-switch-button';
import {
  companySizeLabel,
  formatCompetence,
  supplierOriginLabel,
} from '../commitments/detail-format';
import {
  comparisonSeries,
  type ComparisonSeries,
  evolutionRows,
  isMoneyUnit,
  leadingCodes,
  municipalitySummary,
  seriesKey,
  valueSpread,
} from './model';
import type { ComparisonMunicipality, ComparisonResponse, Unit } from './types';

const PIE_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];
const KPI_LABELS: Record<string, string> = {
  percentual_participacao_me: 'Participação de ME',
  total_compras_ME_centavos: 'Compras de ME',
  percentual_compras_fornecedores_locais: 'Fornecedores locais',
  percentual_recursos_fora_municipio: 'Recursos fora do município',
};

type PieItem = { label: string; values: Record<string, { value: number; percentage: number }> };

export function ComparisonResults({ data }: { data: ComparisonResponse }) {
  const series = comparisonSeries(data);
  const timeline = evolutionRows(data);
  const exercise = data.parametros.exercicio_orcamentario ?? data.parametros.data_inicial.slice(0, 4);
  const missing = data.municipios.flatMap((municipality, index) =>
    municipality.overview.competencias_ausentes.map(
      (item) => `${series[index]?.label}: ${formatCompetence(item)}`,
    ),
  );
  const expenseNames = new Map(
    data.municipios.flatMap((municipality) =>
      (municipality.overview.elementos_despesa ?? []).map((item) => [item.codigo, item.nome] as const),
    ),
  );
  const expenseData = data.comparacao.elementos_despesa.map((item) => {
    const label = expenseShortLabel(item.codigo, expenseNames.get(item.codigo) ?? item.codigo);
    return {
      name: label,
      label,
      ...Object.fromEntries(
        item.valores.map((value) => [seriesKey(value.codigo_municipio_tce), value.valor_final_centavos]),
      ),
    };
  });

  return (
    <section
      id="comparison-results"
      className="mt-8 scroll-mt-24 space-y-6"
      aria-labelledby="comparison-results-title"
      aria-live="polite"
    >
      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-4 border-b p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="eyebrow text-primary">Resultado da comparação</p>
            <h2 id="comparison-results-title" className="mt-1 text-xl font-semibold">
              {series.map((item) => item.label).join(' × ')}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Explore os gráficos ou alterne para a visualização em tabela em cada seção.
            </p>
          </div>
          <Badge variant="outline" className="w-fit">
            Exercício {exercise}
          </Badge>
        </div>
        <div className="grid divide-y md:grid-cols-2 md:divide-y-0 xl:grid-cols-4">
          {data.municipios.map((municipality, index) => (
            <MunicipalitySummaryCard
              key={municipality.codigo_municipio_tce}
              municipality={municipality}
              series={series[index]}
            />
          ))}
        </div>
      </div>

      {missing.length > 0 && (
        <Alert>
          <AlertTitle>Dados incompletos nesta comparação</AlertTitle>
          <AlertDescription>Competências não publicadas: {missing.join(', ')}.</AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="main-indicators-title">
        <div className="mb-3">
          <h2 id="main-indicators-title" className="text-lg font-semibold">
            Indicadores principais
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Valores de cada município e diferença entre o maior e o menor.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {data.comparacao.kpis.map((item) => (
            <KpiCard
              key={item.indicador}
              title={KPI_LABELS[item.indicador] ?? item.indicador}
              unit={item.unidade}
              values={item.valores}
              series={series}
            />
          ))}
        </div>
      </section>

      <ChartPanel
        className="analytics-fixed-chart"
        title="Evolução mensal"
        description="Valores mensais do total de compras, sem acumulação"
        info="Compara, mês a mês, os valores de compras de cada município. Os valores não são acumulados."
        legend={series}
        rows={timeline.map((row) => ({
          label: String(row.label),
          values: series.map((item) =>
            typeof row[item.key] === 'number' ? money(row[item.key] as number) : 'Indisponível',
          ),
        }))}
        empty={timeline.length === 0}
      >
        <TrendChart data={timeline} series={series} />
      </ChartPanel>

      <PiesPanel
        series={series}
        primary={{
          title: 'Participação por porte',
          description: 'Distribuição percentual de cada município por porte empresarial',
          items: data.comparacao.participacao_por_porte_empresarial.map((item) => ({
            label: companySizeLabel(item.porte),
            values: Object.fromEntries(
              item.valores.map((value) => [
                value.codigo_municipio_tce,
                { value: value.valor_centavos, percentage: value.percentual },
              ]),
            ),
          })),
        }}
        alternate={{
          title: 'Participação por região',
          description: 'Distribuição percentual de cada município conforme a origem do fornecedor',
          items: data.comparacao.destino_recursos.map((item) => ({
            label: supplierOriginLabel(item.destino),
            values: Object.fromEntries(
              item.valores.map((value) => [
                value.codigo_municipio_tce,
                { value: value.valor_centavos, percentage: value.percentual },
              ]),
            ),
          })),
        }}
      />

      <ChartPanel
        className="analytics-fixed-chart"
        title="Elementos de despesa"
        description="Valores por classificação da despesa"
        info="Compara o valor de cada elemento de despesa entre os municípios."
        legend={series}
        hideLegend
        rows={data.comparacao.elementos_despesa.map((item) => ({
          label: `${item.codigo} · ${expenseNames.get(item.codigo) ?? item.codigo}`,
          values: series.map((serie) => {
            const value = item.valores.find((entry) => entry.codigo_municipio_tce === serie.code);
            return value ? money(value.valor_final_centavos) : 'Indisponível';
          }),
        }))}
        empty={expenseData.length === 0}
      >
        <div className="h-(--chart-height) min-h-(--chart-height)">
          <BarsChart data={expenseData} series={series} orientation="horizontal" />
        </div>
      </ChartPanel>
    </section>
  );
}

function MunicipalitySummaryCard({
  municipality,
  series,
}: {
  municipality: ComparisonMunicipality;
  series: ComparisonSeries | undefined;
}) {
  const summary = municipalitySummary(municipality);
  const periods = municipality.overview.competencias_solicitadas;
  const period = periods.length
    ? `${formatCompetence(periods[0])}${periods.length > 1 ? ` a ${formatCompetence(periods.at(-1)!)}` : ''}`
    : 'Período não informado';

  return (
    <article className="relative min-w-0 p-5 sm:p-6 md:border-l md:first:border-l-0">
      <span
        className="absolute inset-x-0 top-0 h-0.5"
        style={{ backgroundColor: series?.color }}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: series?.color }}
              aria-hidden="true"
            />
            <h3 className="truncate font-semibold">{series?.label}</h3>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {summary.location} · {period}
          </p>
        </div>
        <Badge variant="outline" className="shrink-0">
          {summary.status}
        </Badge>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <dt className="text-xs text-muted-foreground">Pagamentos</dt>
          <dd className="data-value mt-1 text-lg">
            {summary.payments === null ? 'Indisponível' : number(summary.payments)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{summary.coverageLabel}</dt>
          <dd className="data-value mt-1 text-lg">
            {summary.coverage === null ? 'Indisponível' : percent(summary.coverage)}
          </dd>
        </div>
      </dl>
    </article>
  );
}

function KpiCard({
  title,
  unit,
  values,
  series,
}: {
  title: string;
  unit: Unit;
  values: Array<{ codigo_municipio_tce: string; municipio: string; valor: number | null }>;
  series: ComparisonSeries[];
}) {
  const leaders = leadingCodes(values);
  const spread = valueSpread(values);
  const leaderNames = series.filter((item) => leaders.includes(item.code)).map((item) => item.label);
  const status =
    leaderNames.length === 0
      ? spread === null
        ? 'Comparação indisponível'
        : 'Valores iguais'
      : `${leaderNames.join(' e ')} ${leaderNames.length > 1 ? 'têm' : 'tem'} o maior valor`;
  const StatusIcon = leaderNames.length === 0 ? Equal : ArrowUpRight;

  return (
    <article className="panel relative overflow-hidden p-5 sm:p-6">
      <div
        className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-chart-1 to-chart-2"
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium">{title}</h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <StatusIcon className="analytics-section-icon size-3.5" aria-hidden="true" />
            {status}
          </p>
        </div>
        <TrendingUp className="analytics-section-icon size-4" aria-hidden="true" />
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {series.map((item) => {
          const value = values.find((entry) => entry.codigo_municipio_tce === item.code)?.valor ?? null;
          const highlighted = leaders.includes(item.code);
          return (
            <div
              key={item.key}
              className={`rounded-lg border p-3 ${highlighted ? 'bg-muted/60 shadow-sm' : 'bg-background/50'}`}
              style={{ borderLeftColor: item.color, borderLeftWidth: 3 }}
            >
              <p className="truncate text-xs text-muted-foreground" title={item.label}>
                {item.label}
              </p>
              <p className="data-value mt-1 text-lg font-semibold">{valueLabel(value, unit)}</p>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t pt-4 text-xs">
        <span className="text-muted-foreground">Diferença entre maior e menor</span>
        <span className="data-value font-medium">
          {spread === null ? 'Indisponível' : isMoneyUnit(unit) ? money(spread) : points(spread)}
        </span>
      </div>
    </article>
  );
}

function PiesPanel({
  series,
  primary,
  alternate,
}: {
  series: ComparisonSeries[];
  primary: { title: string; description: string; items: PieItem[] };
  alternate: { title: string; description: string; items: PieItem[] };
}) {
  const [showAlternate, setShowAlternate] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const active = showAlternate ? alternate : primary;
  const nextView = showAlternate ? primary.title : alternate.title;
  const info = showAlternate
    ? 'Compara a origem dos fornecedores em cada município. A outra visão compara os portes empresariais.'
    : 'Compara a participação por porte em cada município. A outra visão mostra a origem dos fornecedores.';
  const rows = active.items.map((item) => ({
    label: item.label,
    values: series.map((municipality) => {
      const value = item.values[municipality.code];
      return value ? `${percent(value.percentage)} · ${money(value.value)}` : 'Indisponível';
    }),
  }));

  return (
    <section ref={panelRef} data-chart-card className="panel overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b p-5 sm:p-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">{active.title}</h2>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  data-export-ignore="true"
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-8 text-muted-foreground"
                  aria-label={`Sobre o gráfico: ${active.title}`}
                >
                  <Info className="analytics-section-icon" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <ChartInfoTooltip title={active.title} description={info} />
            </Tooltip>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{active.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <div data-export-ignore="true">
            <ChartSwitchButton nextView={nextView} onClick={() => setShowAlternate((value) => !value)} />
          </div>
          <CopyChartButton
            title={active.title}
            target={() => panelRef.current}
            view="chart"
            dataset={{
              title: active.title,
              columns: ['Categoria', ...series.map((municipality) => municipality.label)],
              rows: rows.map((row) => [row.label, ...row.values]),
            }}
          />
        </div>
      </div>
      <div className="grid gap-8 p-5 sm:p-6 lg:grid-cols-2">
        {series.map((item) => (
          <MunicipalityPie
            key={`${active.title}-${item.code}`}
            label={item.label}
            code={item.code}
            items={active.items}
          />
        ))}
      </div>
    </section>
  );
}

function MunicipalityPie({ label, code, items }: { label: string; code: string; items: PieItem[] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const chartData = items.map((item, index) => ({
    label: item.label,
    value: item.values[code]?.percentage ?? 0,
    color: PIE_COLORS[index % PIE_COLORS.length],
  }));
  const hasData = items.some((item) => (item.values[code]?.percentage ?? 0) > 0);

  return (
    <article className="min-w-0">
      <h3 className="text-center text-sm font-semibold">{label}</h3>
      <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
        <div className="size-48 shrink-0">
          {hasData ? (
            <PieChart
              data={chartData}
              innerRadius={64}
              padAngle={0.025}
              hoveredIndex={hoveredIndex}
              onHoverChange={setHoveredIndex}
            >
              <PieCenter>
                {({ value, label: activeLabel, isHovered }) => (
                  <div className="px-3 text-center">
                    <p className="metric whitespace-nowrap text-[clamp(1rem,16cqw,1.75rem)] font-semibold leading-none text-primary">
                      {percent(value)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {isHovered ? activeLabel : 'do município'}
                    </p>
                  </div>
                )}
              </PieCenter>
              {chartData.map((item, index) => (
                <PieSlice key={item.label} index={index} showGlow={false} hoverEffect="grow" />
              ))}
            </PieChart>
          ) : (
            <div className="grid size-full place-items-center rounded-full border border-dashed text-xs text-muted-foreground">
              Indisponível
            </div>
          )}
        </div>
        <div className="w-full space-y-2.5">
          {items.map((item, index) => {
            const entry = item.values[code];
            return (
              <button
                key={item.label}
                type="button"
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
                className="flex w-full items-start justify-between gap-3 rounded-md p-1.5 text-left text-xs transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex min-w-0 items-start gap-2">
                  <span
                    className="mt-1 size-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                <span className="data-value shrink-0 text-right">
                  <span className="block">{entry ? money(entry.value) : 'Indisponível'}</span>
                  <span className="text-muted-foreground">
                    {entry ? percent(entry.percentage) : 'Indisponível'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}

function valueLabel(value: number | null, unit: Unit) {
  return value === null ? 'Indisponível' : isMoneyUnit(unit) ? money(value) : percent(value);
}
