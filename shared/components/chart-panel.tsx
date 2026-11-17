'use client';

import { useRef, useState, type ReactNode } from 'react';
import { Table2, ChartNoAxesCombined, Info } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableCell,
  TableRow,
} from '@/components/ui/table';
import { EmptyState, ErrorState } from './states';
import { CopyChartButton, type ChartImageDetail } from './copy-chart-button';
import type { LoadState } from '@/features/analytics/data/types';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export function ChartPanel({
  title,
  description,
  info,
  children,
  legend,
  rows,
  state = 'ready',
  onRetry = () => {},
  empty = false,
  action,
  belowTitleAction,
  className = '',
  contentClassName = '',
  onViewChange,
  tableCategoryLabel = 'Categoria / período',
  tableValueLabels,
  hideLegend = false,
  hideLegendInTable = false,
  imageDetails,
  imageCenter,
}: {
  title: string;
  description?: string;
  info?: string;
  children: ReactNode;
  legend?: { label: string; color: string }[];
  rows: { label: string; values: string[] }[];
  state?: LoadState;
  onRetry?: () => void;
  empty?: boolean;
  action?: ReactNode;
  belowTitleAction?: ReactNode;
  className?: string;
  contentClassName?: string;
  onViewChange?: (view: 'chart' | 'table') => void;
  tableCategoryLabel?: string;
  tableValueLabels?: string[];
  hideLegend?: boolean;
  hideLegendInTable?: boolean;
  imageDetails?: ChartImageDetail[];
  imageCenter?: { value: string; label: string };
}) {
  const [view, setView] = useState('chart');
  const chartContainerRef = useRef<HTMLDivElement>(null);

  return (
    <section className={`panel min-w-0 overflow-visible ${className}`}>
      <div className="flex flex-wrap justify-between gap-3 bg-muted/20 px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold">{title}</h2>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button type="button" variant="ghost" size="icon-sm" className="size-8 text-muted-foreground" aria-label={`Sobre o gráfico: ${title}`}>
                  <Info aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <ChartInfoTooltip title={title} description={info ?? description ?? 'Visualização dos dados deste recorte.'} />
            </Tooltip>
          </div>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {action}
          {belowTitleAction}
          <CopyChartButton
            title={title}
            target={() => chartContainerRef.current}
            view={view === 'table' ? 'table' : 'chart'}
            legend={legend}
            imageDetails={imageDetails}
            imageCenter={imageCenter}
            dataset={{
              title,
              columns: view === 'table'
                ? [tableCategoryLabel, ...(tableValueLabels ?? legend?.map((item) => item.label) ?? ['Valor'])]
                : ['Categoria / período', ...(legend?.map((item) => item.label) ?? ['Valor'])],
              rows: rows.map((row) => [row.label, ...row.values]),
            }}
          />
          <Tabs value={view} onValueChange={(nextView) => {
            if (nextView !== 'chart' && nextView !== 'table') return;
            setView(nextView);
            onViewChange?.(nextView);
          }}>
            <TabsList className="h-9">
              <Tooltip>
                <TooltipTrigger asChild>
                  <TabsTrigger
                    value="chart"
                    aria-label={`Ver gráfico: ${title}`}
                    className="h-8"
                  >
                    <ChartNoAxesCombined className="size-4" />
                  </TabsTrigger>
                </TooltipTrigger>
                <TooltipContent>Ver gráfico</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <TabsTrigger
                    value="table"
                    aria-label={`Ver tabela: ${title}`}
                    className="h-8"
                  >
                    <Table2 className="size-4" />
                  </TabsTrigger>
                </TooltipTrigger>
                <TooltipContent>Ver tabela</TooltipContent>
              </Tooltip>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {legend && !hideLegend && !(view === 'table' && hideLegendInTable) && (
        <div role="list" aria-label={`Legenda: ${title}`} className="border-t bg-muted/20 px-5 py-3 sm:px-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          {legend.map((item) => (
            <span role="listitem" key={item.label} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-sm ring-1 ring-foreground/10"
                style={{ backgroundColor: item.color }}
              />
              {item.label}
            </span>
          ))}
        </div>
      )}

      <div className={`border-t p-5 sm:p-6 ${contentClassName}`}>
        {state === 'loading' ? (
          <Skeleton className="chart-box w-full" />
        ) : state === 'error' ? (
          <ErrorState onRetry={onRetry} />
        ) : empty ? (
          <EmptyState />
        ) : view === 'table' ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tableCategoryLabel}</TableHead>
                {(tableValueLabels ?? legend?.map((item) => item.label) ?? ['Valor']).map(
                  (label) => (
                    <TableHead key={label} className="text-right">
                      {label}
                    </TableHead>
                  )
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.label}>
                  <TableCell>{row.label}</TableCell>
                  {row.values.map((value, index) => (
                    <TableCell
                      key={index}
                      className="text-right text-xs data-value"
                    >
                      {value}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div
            ref={chartContainerRef}
            className="h-full"
            role="group"
            aria-label={`${title}. ${description ?? ''} Use Ver tabela para acessar todos os valores.`}
          >
            {children}
          </div>
        )}
      </div>
    </section>
  );
}

export function ChartInfoTooltip({ title, description }: { title: string; description: string }) {
  return (
    <TooltipContent side="top" align="start" className="max-w-80 whitespace-normal text-left leading-relaxed">
      <span className="font-medium">{title}</span>
      <span className="mt-1 block font-normal">{description}</span>
    </TooltipContent>
  );
}
