'use client';

import { useState } from 'react';
import { Check, ChevronDown, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { initialMatchingFilters, type EstimatedValueRange, type MatchingFiltersValue, type OpportunityStatus } from '../matching-filtering';

export type { MatchingFiltersValue } from '../matching-filtering';

const scoreOptions = [['0', 'Todos os níveis'], ['70', '70% ou mais'], ['80', '80% ou mais'], ['90', '90% ou mais']] as const;
const deadlineOptions = [['all', 'Qualquer prazo'], ['today', 'Encerra hoje'], ['3', 'Próximos 3 dias'], ['7', 'Próximos 7 dias'], ['15', 'Próximos 15 dias'], ['30', 'Próximos 30 dias']] as const;
const valueOptions: { value: EstimatedValueRange; label: string }[] = [
  { value: 'up-to-10k', label: 'Até R$ 10 mil' }, { value: '10k-50k', label: 'De R$ 10 mil a R$ 50 mil' }, { value: '50k-100k', label: 'De R$ 50 mil a R$ 100 mil' }, { value: '100k-500k', label: 'De R$ 100 mil a R$ 500 mil' }, { value: 'over-500k', label: 'Acima de R$ 500 mil' },
];
const statusOptions: { value: OpportunityStatus; label: string }[] = [
  { value: 'open', label: 'Aberto' }, { value: 'suspended', label: 'Suspenso' }, { value: 'closed', label: 'Encerrado' }, { value: 'revoked', label: 'Revogado' }, { value: 'cancelled', label: 'Cancelado' },
];

type Props = {
  value: MatchingFiltersValue;
  cities: string[];
  modalities: string[];
  organizations: string[];
  onChange: (value: MatchingFiltersValue) => void;
};

export function MatchingFilters({ value, cities, modalities, organizations, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => cloneFilters(value));
  const update = <Key extends keyof MatchingFiltersValue>(field: Key, next: MatchingFiltersValue[Key]) => setDraft((current) => ({ ...current, [field]: next }));
  const activeCount = Number(value.minimumScore !== '0') + Number(value.cities.length > 0) + Number(value.modalities.length > 0) + Number(value.deadline !== 'all') + Number(value.valueRanges.length > 0) + Number(value.statuses.length > 0) + Number(value.organizations.length > 0);
  const draftActiveCount = Number(draft.minimumScore !== '0') + Number(draft.cities.length > 0) + Number(draft.modalities.length > 0) + Number(draft.deadline !== 'all') + Number(draft.valueRanges.length > 0) + Number(draft.statuses.length > 0) + Number(draft.organizations.length > 0);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) setDraft(cloneFilters(value));
    setOpen(nextOpen);
  };

  const applyFilters = () => {
    onChange({ ...cloneFilters(draft), query: value.query });
    setOpen(false);
  };

  return <Sheet open={open} onOpenChange={handleOpenChange}>
    <SheetTrigger asChild>
      <Button variant="outline" className={cn('relative h-10 shrink-0 rounded-md text-brand', activeCount > 0 && 'border-brand/40 bg-brand/5')} aria-label={`Abrir filtros${activeCount ? `, ${activeCount} ativos` : ''}`}>
        <SlidersHorizontal className="size-4" aria-hidden="true" /><span className="hidden sm:inline">Mais filtros</span>
        {activeCount > 0 && <Badge className="ml-1 h-5 min-w-5 px-1.5 text-[10px]">{activeCount}</Badge>}
      </Button>
    </SheetTrigger>
    <SheetContent className="w-[min(92vw,430px)] gap-0 sm:max-w-[430px]">
      <SheetHeader className="border-b px-6 py-5"><SheetTitle>Filtros</SheetTitle><SheetDescription>Refine os editais compatíveis usando os dados disponíveis.</SheetDescription></SheetHeader>
      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Compatibilidade" value={draft.minimumScore} options={scoreOptions} onChange={(next) => update('minimumScore', next as MatchingFiltersValue['minimumScore'])} />
          <SelectField label="Prazo" value={draft.deadline} options={deadlineOptions} onChange={(next) => update('deadline', next as MatchingFiltersValue['deadline'])} />
        </div>
        <MultiSelectField label="Municípios" emptyLabel="Todos os municípios" values={draft.cities} options={cities.map((item) => ({ value: item, label: item }))} onChange={(next) => update('cities', next)} searchable />
        <MultiSelectField label="Modalidades" emptyLabel="Todas as modalidades" values={draft.modalities} options={modalities.map((item) => ({ value: item, label: item }))} onChange={(next) => update('modalities', next)} searchable />
        <MultiSelectField label="Valor estimado" emptyLabel="Todas as faixas" values={draft.valueRanges} options={valueOptions} onChange={(next) => update('valueRanges', next)} />
        <MultiSelectField label="Situação" emptyLabel="Todas as situações" values={draft.statuses} options={statusOptions} onChange={(next) => update('statuses', next)} />
        <MultiSelectField label="Órgão" emptyLabel="Todos os órgãos" values={draft.organizations} options={organizations.map((item) => ({ value: item, label: item }))} onChange={(next) => update('organizations', next)} searchable />
        <div className="rounded-lg border bg-muted/30 p-4 text-xs leading-5 text-muted-foreground">Scores e motivos vêm do serviço de matching. Os filtros apenas reduzem a lista exibida.</div>
      </div>
      <SheetFooter className="border-t px-6 py-4 sm:flex-row">
        <Button variant="outline" className="h-10 min-h-10 w-full rounded-md border-brand/30 text-brand sm:min-w-0 sm:flex-1" disabled={draftActiveCount === 0} onClick={() => setDraft({ ...cloneFilters(initialMatchingFilters), query: value.query })}><RotateCcw className="size-4" aria-hidden="true" />Limpar filtros</Button>
        <Button className="h-10 min-h-10 w-full rounded-md bg-primary text-primary-foreground hover:bg-primary/90 sm:min-w-0 sm:flex-1" onClick={applyFilters}>Ver editais</Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>;
}

function cloneFilters(filters: MatchingFiltersValue): MatchingFiltersValue {
  return { ...filters, cities: [...filters.cities], modalities: [...filters.modalities], valueRanges: [...filters.valueRanges], statuses: [...filters.statuses], organizations: [...filters.organizations] };
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: readonly (readonly [string, string])[]; onChange: (value: string) => void }) {
  return <label className="block text-sm font-medium"><span className="mb-2 block">{label}</span><NativeSelect className="h-10 w-full rounded-md" value={value} onChange={(event) => onChange(event.target.value)}>{options.map(([key, text]) => <NativeSelectOption key={key} value={key}>{text}</NativeSelectOption>)}</NativeSelect></label>;
}

function MultiSelectField<Value extends string>({ label, emptyLabel, values, options, onChange, searchable = false }: { label: string; emptyLabel: string; values: Value[]; options: { value: Value; label: string }[]; onChange: (values: Value[]) => void; searchable?: boolean }) {
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR');
  const visible = options.filter((option) => option.label.toLocaleLowerCase('pt-BR').includes(normalizedQuery));
  const summary = values.length === 0 ? emptyLabel : values.length === 1 ? options.find((option) => option.value === values[0])?.label ?? '1 selecionado' : `${values.length} selecionados`;

  return <div><span className="mb-2 block text-sm font-medium">{label}</span><Popover><PopoverTrigger asChild><Button type="button" variant="outline" className={cn('h-10 w-full justify-between rounded-md px-3 font-normal', values.length > 0 && 'border-brand/40 bg-brand/5')}><span className="truncate text-left">{summary}</span><ChevronDown className="size-4 text-brand" aria-hidden="true" /></Button></PopoverTrigger><PopoverContent align="start" className="w-[min(22rem,calc(100vw-3rem))] p-0">{searchable && <div className="relative border-b p-2"><Search className="absolute left-5 top-1/2 size-4 -translate-y-1/2 text-brand" aria-hidden="true" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Buscar ${label.toLocaleLowerCase('pt-BR')}`} className="h-9 rounded-md pl-9" /></div>}<div className="max-h-64 overflow-y-auto p-2" role="listbox" aria-label={label} aria-multiselectable="true">{visible.length ? visible.map((option) => { const selected = values.includes(option.value); return <Button key={option.value} type="button" variant="ghost" role="option" aria-selected={selected} className={cn('h-auto min-h-10 w-full justify-between gap-3 rounded-md px-3 py-2 text-left font-normal whitespace-normal', selected && 'bg-brand/10 text-brand hover:bg-brand/15 hover:text-brand')} onClick={() => onChange(selected ? values.filter((item) => item !== option.value) : [...values, option.value])}><span className="min-w-0 break-words">{option.label}</span><Check className={cn('size-4 shrink-0 text-brand', selected ? 'opacity-100' : 'opacity-0')} aria-hidden="true" /></Button>; }) : <p className="p-3 text-center text-sm text-muted-foreground">Nenhuma opção encontrada.</p>}</div>{values.length > 0 && <div className="border-t p-2"><Button type="button" variant="ghost" size="sm" className="w-full rounded-md" onClick={() => onChange([])}>Limpar seleção</Button></div>}</PopoverContent></Popover></div>;
}
