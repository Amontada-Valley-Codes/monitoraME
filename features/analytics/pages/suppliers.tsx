'use client';

import axios from 'axios';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, MapPin, ReceiptText, Search, SlidersHorizontal, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { SelectField } from '@/shared/components/select-field';
import { EmptyState } from '@/shared/components/states';
import { money, number } from '@/shared/lib/format';
import { AnalyticsApiError } from '../commitments/api';
import { formatCivilDate } from '../commitments/detail-format';
import { getCommitmentViewState } from '../commitments/error-state';
import { PageHeader } from '../components/page-header';
import { TceMunicipalitySelect } from '../components/tce-municipality-select';
import { fetchSuppliers } from '../suppliers/api';
import { buildSupplierDetailHref, canOpenSupplierDetail, formatSupplierDocument } from '../suppliers/navigation';
import { DEFAULT_SUPPLIER_FILTERS, nextSupplierSort, parseSupplierFilters, patchSupplierFilters, serializeSupplierFilters, SUPPLIER_EXERCISES, supplierExerciseFilters } from '../suppliers/query';
import type { SupplierListFilters, SupplierListResponse, SupplierSortField } from '../suppliers/types';

const COMPANY_SIZES = [
  ['MEI', 'Microempreendedor individual'], ['ME', 'Microempresa'],
  ['EPP', 'Empresa de pequeno porte'], ['OTHER', 'Outros portes'],
  ['UNKNOWN', 'Não identificado'],
] as const;
const SUPPLIER_ORIGINS = [
  ['NO_MUNICIPIO_COMPRADOR', 'No município comprador'],
  ['EM_OUTRO_MUNICIPIO', 'Em outro município'], ['FORA_DO_CEARA', 'Fora do Ceará'],
  ['ORIGEM_NAO_IDENTIFICADA', 'Origem não identificada'],
] as const;
const EXPENSE_ELEMENTS = [
  ['30', 'Material de consumo'], ['32', 'Material, bem ou serviço para distribuição gratuita'],
  ['35', 'Serviços de consultoria'], ['39', 'Outros serviços de terceiros — pessoa jurídica'],
  ['40', 'Serviços de TI e comunicação — pessoa jurídica'], ['51', 'Obras e instalações'],
  ['52', 'Equipamentos e material permanente'],
] as const;
const SIZE_LABELS: Record<string, string> = {
  MEI: 'Microempreendedor individual', ME: 'Microempresa', EPP: 'Empresa de pequeno porte',
  DEMAIS: 'Demais portes', NAO_IDENTIFICADO: 'Não identificado',
  OTHER: 'Outros portes', UNKNOWN: 'Não identificado',
};
const ORIGIN_LABELS: Record<string, string> = Object.fromEntries(SUPPLIER_ORIGINS);
const SORT_COLUMNS: Array<{ field: SupplierSortField; label: string; align?: 'right' }> = [
  { field: 'supplier', label: 'Fornecedor' },
  { field: 'expenses_count', label: 'Despesas', align: 'right' },
  { field: 'first_expense', label: 'Primeira despesa' },
  { field: 'last_expense', label: 'Última despesa' },
  { field: 'final_value', label: 'Valor final', align: 'right' },
];

type SupplierRequestError = { status: number; message: string; requestId?: string };

function normalizeSupplierError(error: unknown): SupplierRequestError {
  if (error instanceof AnalyticsApiError) {
    return { status: error.status, message: error.message, requestId: error.requestId };
  }
  return { status: 500, message: 'Não foi possível carregar os fornecedores.' };
}

function FilterChecks({ title, options, selected, onChange }: {
  title: string;
  options: ReadonlyArray<readonly [string, string]>;
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  return <fieldset><legend className="mb-3 text-sm font-medium">{title}</legend><div className="space-y-3">
    {options.map(([value, label]) => <Label key={value} className="flex items-start gap-3 font-normal leading-snug">
      <Checkbox checked={selected.includes(value)} onCheckedChange={(checked) => onChange(checked === true ? [...selected, value] : selected.filter((item) => item !== value))} />
      {label}
    </Label>)}
  </div></fieldset>;
}

export default function Suppliers() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseSupplierFilters(new URLSearchParams(searchParams.toString())), [searchParams]);
  const queryString = useMemo(() => serializeSupplierFilters(filters).toString(), [filters]);
  const [version, setVersion] = useState(0);
  const requestKey = `${queryString}:${version}`;
  const [requestState, setRequestState] = useState<{
    key: string; data: SupplierListResponse | null; error: SupplierRequestError | null;
  }>({ key: '', data: null, error: null });
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [draft, setDraft] = useState(filters);

  const replaceFilters = useCallback((next: SupplierListFilters) => {
    router.replace(`${pathname}?${serializeSupplierFilters(next)}`, { scroll: false });
  }, [pathname, router]);
  const updateFilters = useCallback((patch: Partial<SupplierListFilters>, resetPage = true) => {
    replaceFilters(patchSupplierFilters(filters, patch, resetPage));
  }, [filters, replaceFilters]);

  useEffect(() => { if (searchParams.toString() !== queryString) replaceFilters(filters); }, [filters, queryString, replaceFilters, searchParams]);
  useEffect(() => {
    const controller = new AbortController();
    fetchSuppliers(filters, controller.signal)
      .then((result) => setRequestState({ key: requestKey, data: result, error: null }))
      .catch((requestError: unknown) => {
        if (!axios.isCancel(requestError)) {
          setRequestState({ key: requestKey, data: null, error: normalizeSupplierError(requestError) });
        }
      });
    return () => controller.abort();
    // The serialized URL is the stable identity of this request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const loading = requestState.key !== requestKey;
  const data = requestState.data;
  const error = loading ? null : requestState.error;
  useEffect(() => {
    if (!loading && data && filters.page > Math.max(1, data.pagination.total_pages)) {
      updateFilters({ page: 1 }, false);
    }
  }, [data, filters.page, loading, updateFilters]);

  function changeSort(field: SupplierSortField) {
    updateFilters(nextSupplierSort(filters.sort_by, filters.sort_order, field));
  }

  const activeExtendedFilters = filters.company_sizes.length + filters.supplier_origins.length + filters.expense_element_codes.length;
  const activeFilterChips = [
    ...filters.company_sizes.map((value) => ({ group: 'company_sizes' as const, value, label: SIZE_LABELS[value] ?? value })),
    ...filters.supplier_origins.map((value) => ({ group: 'supplier_origins' as const, value, label: ORIGIN_LABELS[value] ?? value })),
    ...filters.expense_element_codes.map((value) => ({
      group: 'expense_element_codes' as const,
      value,
      label: `${value} · ${EXPENSE_ELEMENTS.find(([code]) => code === value)?.[1] ?? 'Elemento de despesa'}`,
    })),
  ];
  const firstItem = data && data.pagination.total_items ? (data.pagination.page - 1) * data.pagination.page_size + 1 : 0;
  const lastItem = data ? Math.min(data.pagination.page * data.pagination.page_size, data.pagination.total_items) : 0;
  const viewState = getCommitmentViewState(loading && !data, Boolean(error), data?.items.length ?? 0);

  return <>
    <PageHeader eyebrow="Ecossistema empresarial" title="Fornecedores" description="Consulte os fornecedores presentes nas compras públicas do exercício selecionado." />
    <section className="panel no-print mb-6 bg-card p-4 sm:p-5" aria-label="Filtros de fornecedores">
      <div className="grid gap-3 lg:grid-cols-[0.7fr_1.3fr_auto]">
        <div><Label className="filter-label">Exercício</Label><SelectField label="Selecionar exercício" value={filters.start_date.slice(0, 4)} onChange={(exercise) => updateFilters(supplierExerciseFilters(exercise))} options={SUPPLIER_EXERCISES.map((exercise) => ({ value: exercise, label: `Exercício ${exercise}` }))} className="h-11 bg-background" /></div>
        <div><Label className="filter-label">Município comprador</Label><TceMunicipalitySelect value={filters.municipality_tce_code} onValueChange={(municipality_tce_code) => updateFilters({ municipality_tce_code })} className="h-11 bg-background" /></div>
        <div className="flex items-end"><Button type="button" variant="outline" className="w-full" onClick={() => { setDraft(filters); setFilterPanelOpen(true); }}><SlidersHorizontal className="analytics-section-icon" />Mais filtros{activeExtendedFilters > 0 && <Badge>{activeExtendedFilters}</Badge>}</Button></div>
      </div>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <SupplierSearch key={filters.search ?? ''} currentValue={filters.search ?? ''} onSearch={(search) => updateFilters({ search: search || undefined })} />
        <div className="flex items-center gap-2"><Label className="whitespace-nowrap text-sm text-muted-foreground">Itens por página</Label><SelectField label="Itens por página" value={String(filters.page_size)} onChange={(value) => updateFilters({ page_size: Number(value) as 20 | 50 | 100 })} options={[20, 50, 100].map((value) => ({ value: String(value), label: String(value) }))} className="w-20 bg-background" /></div>
      </div>
      {activeFilterChips.length > 0 && <div className="mt-4 border-t pt-4" aria-label="Filtros ativos">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium text-muted-foreground">Filtros ativos</p>
          <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => updateFilters({ company_sizes: [], supplier_origins: [], expense_element_codes: [] })}>Limpar todos</Button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">{activeFilterChips.map((chip) => <Button
          key={`${chip.group}:${chip.value}`}
          type="button"
          variant="secondary"
          size="sm"
          className="h-auto min-h-8 max-w-full gap-1.5 py-1 text-left text-xs font-normal"
          aria-label={`Remover filtro ${chip.label}`}
          onClick={() => updateFilters({ [chip.group]: filters[chip.group].filter((value) => value !== chip.value) })}
        ><span className="truncate">{chip.label}</span><X className="analytics-section-icon size-3.5 shrink-0" aria-hidden /></Button>)}</div>
      </div>}
    </section>

    <Sheet open={filterPanelOpen} onOpenChange={setFilterPanelOpen}><SheetContent className="overflow-y-auto"><SheetHeader><SheetTitle>Refinar fornecedores</SheetTitle><SheetDescription>Selecione uma ou mais opções em cada grupo.</SheetDescription></SheetHeader>
      <div className="space-y-7 p-6">
        <FilterChecks title="Porte empresarial" options={COMPANY_SIZES} selected={draft.company_sizes} onChange={(company_sizes) => setDraft({ ...draft, company_sizes })} />
        <FilterChecks title="Origem do fornecedor" options={SUPPLIER_ORIGINS} selected={draft.supplier_origins} onChange={(supplier_origins) => setDraft({ ...draft, supplier_origins })} />
        <FilterChecks title="Elemento de despesa" options={EXPENSE_ELEMENTS.map(([code, label]) => [code, `${code} · ${label}`] as const)} selected={draft.expense_element_codes} onChange={(expense_element_codes) => setDraft({ ...draft, expense_element_codes })} />
      </div>
      <SheetFooter><Button onClick={() => { updateFilters({ company_sizes: draft.company_sizes, supplier_origins: draft.supplier_origins, expense_element_codes: draft.expense_element_codes }); setFilterPanelOpen(false); }}>Aplicar filtros</Button><Button variant="outline" onClick={() => setDraft({ ...draft, company_sizes: [], supplier_origins: [], expense_element_codes: [] })}>Limpar seleção</Button></SheetFooter>
    </SheetContent></Sheet>

    {viewState === 'loading' ? <SuppliersLoadingSkeleton /> : viewState === 'error' && error ? <SupplierError error={error} onRetry={() => setVersion((value) => value + 1)} /> : viewState === 'empty' ?
      <EmptyState title="Nenhum fornecedor encontrado" description="Ajuste o período ou os filtros para consultar outros fornecedores." onReset={() => replaceFilters(DEFAULT_SUPPLIER_FILTERS)} /> :
      data && <section className="panel overflow-hidden" aria-label="Lista de fornecedores" aria-busy={loading}>
        {loading && <div className="border-b bg-muted/40 px-4 py-2 text-xs text-muted-foreground" role="status">Atualizando resultados…</div>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-card px-5 py-4"><div><h2 className="font-semibold text-foreground">Fornecedores encontrados</h2><p className="mt-0.5 text-sm text-muted-foreground">{number(data.pagination.total_items)} fornecedores no recorte selecionado</p></div><p className="text-xs text-muted-foreground">Selecione uma linha para consultar o perfil</p></div>
        <div className="hidden lg:block"><Table className="w-full table-fixed"><TableHeader className="bg-muted/55"><TableRow className="hover:bg-muted/55">
          <SortableHead column={SORT_COLUMNS[0]} filters={filters} onSort={changeSort} />
          <TableHead className="h-12 w-[23%] px-3 text-xs font-semibold tracking-wide text-muted-foreground">Atuação no recorte</TableHead>
          <SortableHead column={SORT_COLUMNS[1]} filters={filters} onSort={changeSort} />
          {SORT_COLUMNS.slice(4).map((column) => <SortableHead key={column.field} column={column} filters={filters} onSort={changeSort} />)}
          <TableHead className="w-12 px-3"><span className="sr-only">Abrir perfil</span></TableHead>
        </TableRow></TableHeader><TableBody>{data.items.map((item) => {
          const detailHref = buildSupplierDetailHref(item, queryString);
          const navigable = canOpenSupplierDetail(item.documento) && Boolean(detailHref);
          const openDetail = () => { if (detailHref) router.push(detailHref); };
          return <TableRow key={`${item.tipo_documento}:${item.documento}`} tabIndex={navigable ? 0 : undefined} aria-label={navigable ? `Abrir fornecedor ${item.nome}` : undefined} className={navigable ? 'group h-[76px] cursor-pointer hover:bg-accent/45 focus-visible:bg-accent/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring' : 'h-[76px]'} onClick={navigable ? openDetail : undefined} onKeyDown={navigable ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openDetail(); } } : undefined}>
            <TableCell className="w-[24%] whitespace-normal px-3 py-3">{detailHref ? <Link href={detailHref} className="line-clamp-2 font-semibold text-foreground hover:text-primary hover:underline" onClick={(event) => event.stopPropagation()}>{item.nome}</Link> : <span className="line-clamp-2 font-semibold text-foreground">{item.nome}</span>}<div className="mt-1 font-mono text-[0.6875rem] text-muted-foreground">{navigable ? formatSupplierDocument(item) : <Tooltip><TooltipTrigger asChild><span className="cursor-help underline decoration-dotted underline-offset-4">{formatSupplierDocument(item)}</span></TooltipTrigger><TooltipContent>Documento parcial: detalhe indisponível</TooltipContent></Tooltip>}</div><div className="mt-1.5 flex flex-wrap gap-1"><Badge variant="secondary" className="font-normal">{SIZE_LABELS[item.porte] ?? item.porte}</Badge>{item.cadastro_status === 'NAO_DISPONIVEL' && <Badge variant="outline" className="font-normal text-muted-foreground">Cadastro não disponível</Badge>}</div></TableCell>
            <TableCell className="w-[23%] whitespace-normal px-3 py-3"><div className="flex flex-wrap gap-1">{item.origens_no_recorte.length > 0 ? item.origens_no_recorte.map((origin, index) => <Badge key={`${origin}:${index}`} variant="outline" className="bg-background/60 font-normal">{ORIGIN_LABELS[origin] ?? origin}</Badge>) : <span className="text-muted-foreground">—</span>}</div><p className="mt-2 text-xs text-muted-foreground">{number(item.quantidade_municipios)} {item.quantidade_municipios === 1 ? 'município' : 'municípios'} · {item.primeira_despesa ? formatCivilDate(item.primeira_despesa) : '—'}–{item.ultima_despesa ? formatCivilDate(item.ultima_despesa) : '—'}</p></TableCell>
            <TableCell className="data-value w-[10%] whitespace-normal px-2 py-3 text-right tabular-nums"><span className="font-semibold text-foreground">{number(item.quantidade_despesas)}</span></TableCell>
            <TableCell className="data-value whitespace-normal px-2 py-3 text-right text-xs font-semibold tabular-nums text-foreground xl:px-3 xl:text-sm">{money(item.valores.valor_final_centavos)}</TableCell>
            <TableCell className="px-3 py-3 text-right">{navigable && <ChevronRight className="analytics-section-icon ml-auto size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />}</TableCell>
          </TableRow>;
        })}</TableBody></Table></div>
        <div className="divide-y lg:hidden">{data.items.map((item) => <SupplierMobileCard key={`${item.tipo_documento}:${item.documento}`} item={item} queryString={queryString} />)}</div>
        <nav className="flex flex-col items-center justify-between gap-3 border-t bg-muted/20 px-4 py-3 sm:flex-row sm:px-5" aria-label="Paginação de fornecedores"><p className="text-sm text-muted-foreground" aria-live="polite">Exibindo <span className="font-medium tabular-nums text-foreground">{number(firstItem)}–{number(lastItem)}</span> de {number(data.pagination.total_items)}</p><div className="flex items-center gap-2"><span className="mr-1 text-sm text-muted-foreground">Página {number(data.pagination.page)} de {number(Math.max(1, data.pagination.total_pages))}</span><Button variant="outline" size="icon" aria-label="Página anterior" disabled={!data.pagination.has_previous || loading} onClick={() => updateFilters({ page: filters.page - 1 }, false)}><ChevronLeft className="analytics-section-icon" /></Button><Button variant="outline" size="icon" aria-label="Próxima página" disabled={!data.pagination.has_next || loading} onClick={() => updateFilters({ page: filters.page + 1 }, false)}><ChevronRight className="analytics-section-icon" /></Button></div></nav>
      </section>}
  </>;
}

function SupplierMobileCard({ item, queryString }: { item: SupplierListResponse['items'][number]; queryString: string }) {
  const detailHref = buildSupplierDetailHref(item, queryString);
  const period = item.primeira_despesa && item.ultima_despesa
    ? `${formatCivilDate(item.primeira_despesa)}–${formatCivilDate(item.ultima_despesa)}`
    : 'Período não informado';

  const content = <div className="p-4">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0"><h3 className="line-clamp-2 font-semibold leading-snug text-foreground">{item.nome}</h3><p className="mt-1 font-mono text-xs text-muted-foreground">{formatSupplierDocument(item)}</p></div>
      {detailHref && <ChevronRight className="analytics-section-icon mt-1 size-5 shrink-0" aria-hidden />}
    </div>
    <div className="mt-3 flex flex-wrap gap-1.5"><Badge variant="secondary" className="font-normal">{SIZE_LABELS[item.porte] ?? item.porte}</Badge>{item.origens_no_recorte.slice(0, 2).map((origin, index) => <Badge key={`${origin}:${index}`} variant="outline" className="font-normal">{ORIGIN_LABELS[origin] ?? origin}</Badge>)}{item.origens_no_recorte.length > 2 && <Badge variant="outline" className="font-normal">+{item.origens_no_recorte.length - 2} origem</Badge>}</div>
    <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-muted/40 p-3">
      <div><dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><ReceiptText className="analytics-section-icon size-3.5" aria-hidden />Despesas</dt><dd className="data-value mt-1 font-semibold">{number(item.quantidade_despesas)}</dd></div>
      <div><dt className="text-xs text-muted-foreground">Valor final</dt><dd className="data-value mt-1 font-semibold text-primary">{money(item.valores.valor_final_centavos)}</dd></div>
      <div><dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="analytics-section-icon size-3.5" aria-hidden />Municípios</dt><dd className="data-value mt-1 text-sm font-medium">{number(item.quantidade_municipios)}</dd></div>
      <div><dt className="text-xs text-muted-foreground">Movimentação</dt><dd className="mt-1 text-xs font-medium">{period}</dd></div>
    </dl>
    {!detailHref && <p className="mt-3 text-xs text-muted-foreground">Documento parcial: perfil indisponível.</p>}
  </div>;

  return detailHref
    ? <Link href={detailHref} className="block transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring" aria-label={`Abrir fornecedor ${item.nome}`}>{content}</Link>
    : content;
}

function SuppliersLoadingSkeleton() {
  return <section className="panel overflow-hidden" aria-label="Carregando fornecedores" aria-busy="true" role="status">
    <span className="sr-only">Carregando fornecedores</span>
    <div className="flex items-center gap-3 border-b px-5 py-4"><Skeleton className="size-10 rounded-lg" /><div className="space-y-2"><Skeleton className="h-4 w-44" /><Skeleton className="h-3 w-64 max-w-[65vw]" /></div></div>
    <div className="divide-y">{Array.from({ length: 5 }, (_, index) => <div key={index} className="grid gap-4 p-4 lg:grid-cols-[1.2fr_1fr_0.5fr_0.7fr]"><div className="space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-32" /><Skeleton className="h-6 w-24" /></div><div className="space-y-2"><Skeleton className="h-6 w-4/5" /><Skeleton className="h-3 w-2/3" /></div><Skeleton className="h-5 w-12 lg:ml-auto" /><Skeleton className="h-5 w-28 lg:ml-auto" /></div>)}</div>
  </section>;
}

function SupplierSearch({
  currentValue,
  onSearch,
}: {
  currentValue: string;
  onSearch: (value: string) => void;
}) {
  const [value, setValue] = useState(currentValue);
  useEffect(() => {
    const nextValue = value.trim().slice(0, 200);
    if (nextValue === currentValue) return;
    const timer = window.setTimeout(() => onSearch(nextValue), 400);
    return () => window.clearTimeout(timer);
  }, [currentValue, onSearch, value]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(value.trim().slice(0, 200));
  }

  return <form onSubmit={submit} className="flex min-w-0 flex-1 gap-2">
    <div className="relative min-w-0 flex-1"><Search className="analytics-section-icon pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" /><Input name="search" aria-label="Buscar fornecedor" className="bg-background pl-9" maxLength={200} placeholder="Nome ou documento" value={value} onChange={(event) => setValue(event.target.value)} /></div>
    <Button type="submit">Buscar</Button>
  </form>;
}

function SortableHead({ column, filters, onSort }: {
  column: (typeof SORT_COLUMNS)[number];
  filters: SupplierListFilters;
  onSort: (field: SupplierSortField) => void;
}) {
  const active = filters.sort_by === column.field;
  return <TableHead aria-sort={active ? filters.sort_order === 'asc' ? 'ascending' : 'descending' : 'none'} className={`h-12 px-4 text-xs font-semibold tracking-wide text-muted-foreground ${column.align === 'right' ? 'text-right' : ''}`}>
    <Button variant="ghost" size="sm" className={column.align === 'right' ? '-mr-3 ml-auto text-xs' : '-ml-3 text-xs'} onClick={() => onSort(column.field)}>{column.label}{!active ? <ArrowUpDown className="analytics-section-icon size-3.5 opacity-45" /> : filters.sort_order === 'asc' ? <ArrowUp className="analytics-section-icon size-3.5" /> : <ArrowDown className="analytics-section-icon size-3.5" />}</Button>
  </TableHead>;
}

function SupplierError({ error, onRetry }: { error: SupplierRequestError; onRetry: () => void }) {
  const content = supplierErrorContent(error);
  return <Alert variant="destructive" className="panel p-6"><AlertTitle>{content.title}</AlertTitle><AlertDescription><p>{content.description}</p>{error.requestId && <p className="mt-2 text-xs">Código de suporte: {error.requestId}</p>}<Button variant="outline" className="mt-3" onClick={() => content.href ? window.location.assign(content.href) : onRetry()}>{content.action}</Button></AlertDescription></Alert>;
}

function supplierErrorContent(error: SupplierRequestError) {
  if (error.status === 0) return { title: 'Sem conexão', description: 'Verifique sua conexão e tente novamente.', action: 'Tentar novamente', href: null };
  if (error.status === 401) return { title: 'Sua sessão expirou', description: 'Entre novamente para continuar.', action: 'Entrar', href: '/login' };
  if (error.status === 403) return { title: 'Cadastro necessário', description: 'Conclua o cadastro da sua conta para consultar os fornecedores.', action: 'Concluir cadastro', href: '/onboarding/complete' };
  if (error.status === 422) return { title: 'Período ou filtro inválido', description: error.message, action: 'Revisar filtros', href: null };
  if (error.status === 503) return { title: 'Serviço indisponível', description: 'A consulta aos dados públicos está temporariamente indisponível.', action: 'Tentar novamente', href: null };
  return { title: 'Não foi possível carregar os fornecedores', description: error.message, action: 'Tentar novamente', href: null };
}
