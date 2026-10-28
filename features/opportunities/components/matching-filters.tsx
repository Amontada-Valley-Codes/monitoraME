'use client';

import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { OpportunityToolbar } from './opportunity-ui';

export type MatchingFiltersValue = { query: string; minimumScore: string; city: string; modality: string };

export function MatchingFilters({ value, cities, modalities, onChange, onReset }: { value: MatchingFiltersValue; cities: string[]; modalities: string[]; onChange: (value: MatchingFiltersValue) => void; onReset: () => void }) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const update = (field: keyof MatchingFiltersValue, next: string) => onChange({ ...value, [field]: next });
  useEffect(() => { if (mobileSearchOpen) mobileSearchRef.current?.focus(); }, [mobileSearchOpen]);

  return <OpportunityToolbar className="items-center gap-2 rounded-t-xl py-2.5">
    <div className="w-full sm:hidden">
      {mobileSearchOpen ? <div className="flex items-center gap-1"><label className="relative min-w-0 flex-1"><span className="sr-only">Pesquisar editais compatíveis</span><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input ref={mobileSearchRef} value={value.query} onChange={(event) => update('query', event.target.value)} placeholder="Buscar título ou órgão" className="h-9 rounded-lg pl-9 pr-9 text-base" /><Button type="button" variant="ghost" size="icon-sm" className="absolute right-0.5 top-1/2 -translate-y-1/2" onClick={() => { update('query', ''); setMobileSearchOpen(false); }} aria-label="Fechar pesquisa"><X /></Button></label></div> : <Button type="button" variant="ghost" size="icon" onClick={() => setMobileSearchOpen(true)} aria-label="Abrir pesquisa"><Search /></Button>}
    </div>
    <label className="relative hidden min-w-52 flex-1 sm:block"><span className="sr-only">Pesquisar editais compatíveis</span><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={value.query} onChange={(event) => update('query', event.target.value)} placeholder="Buscar por título ou órgão" className="h-8 rounded-lg pl-9" /></label>
    <div className="grid w-full gap-2 sm:contents">
      <FilterSelect label="Compatibilidade" value={value.minimumScore} onChange={(next) => update('minimumScore', next)} options={[["0", "Todos os scores"], ["90", "90% ou mais"], ["80", "80% ou mais"]]} />
      <FilterSelect label="Município" value={value.city} onChange={(next) => update('city', next)} options={[["all", "Todos os municípios"], ...cities.map((item) => [item, item])]} />
      <FilterSelect label="Modalidade" value={value.modality} onChange={(next) => update('modality', next)} options={[["all", "Todas as modalidades"], ...modalities.map((item) => [item, item])]} />
    </div>
    <Button variant="ghost" size="sm" onClick={onReset}><RotateCcw />Limpar</Button>
  </OpportunityToolbar>;
}

function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: string[][]; onChange: (value: string) => void }) {
  return <label className="text-xs text-muted-foreground">{label}<NativeSelect className="mt-1 h-8 w-full min-w-40 rounded-lg" value={value} onChange={(event) => onChange(event.target.value)}>{options.map(([key, text]) => <NativeSelectOption key={key} value={key}>{text}</NativeSelectOption>)}</NativeSelect></label>;
}
