'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, Mic, Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { OpportunityDemoControl } from './opportunity-ui';
import type { Opportunity } from '../types';
import type { DemoScenario } from '../notification-repository';
import { companyDemoFixture } from '../demo-fixture';
import { useSpeechTranscription } from '../use-speech-transcription';
import { findVoiceCommandSuggestions } from '../voice-command-suggestions';

const normalizeSearchText = (value: string) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR');

type OpportunitySearchProps = {
  value: string;
  onValueChange: (value: string) => void;
  onSearch: () => void;
  filters: OpportunitySearchFilters;
  onFiltersChange: (filters: OpportunitySearchFilters) => void;
  cities: string[];
  modalities: string[];
  scenario: DemoScenario;
  onScenarioChange: (scenario: DemoScenario) => void;
};

export type OpportunitySearchFilters = {
  sortOrder: 'newest' | 'oldest';
  cities: string[];
  modalities: string[];
  statuses: Opportunity['status'][];
  officialOnly: boolean;
};

export const initialOpportunitySearchFilters: OpportunitySearchFilters = {
  sortOrder: 'newest',
  cities: [],
  modalities: [],
  statuses: [],
  officialOnly: false,
};

export function OpportunitySearch({ value, onValueChange, onSearch, filters, onFiltersChange, cities, modalities, scenario, onScenarioChange }: OpportunitySearchProps) {
  const [focused, setFocused] = useState(false);
  const { supported, listening, error, start, stop, clearError } = useSpeechTranscription(onValueChange);
  const suggestions = useMemo(() => {
    if (!value.trim()) return [];
    const matchingCommands = findVoiceCommandSuggestions(value).map((option) => ({
      label: option.label,
      detail: 'Funcionalidade',
      value: option.label,
    }));
    const matchingOpportunities = companyDemoFixture.opportunities
      .filter((opportunity) => [opportunity.title, opportunity.organization, opportunity.city, opportunity.modality, ...opportunity.relatedCnaes]
        .some((field) => normalizeSearchText(field).includes(normalizeSearchText(value))))
      .slice(0, 4)
      .map((opportunity) => ({ label: opportunity.title, detail: `${opportunity.organization} · ${opportunity.city}`, value: opportunity.title }));

    return [...matchingOpportunities, ...matchingCommands].slice(0, 5);
  }, [value]);
  const showSuggestions = focused && suggestions.length > 0;
  const activeFilterCount = Number(filters.sortOrder !== 'newest') + Number(filters.cities.length > 0) + Number(filters.modalities.length > 0) + Number(filters.statuses.length > 0) + Number(filters.officialOnly);

  const handleMic = () => {
    clearError();
    if (listening) stop();
    else start();
  };

  return (
    <section className="border-b bg-card p-4 sm:p-6" aria-label="Buscar editais">
      <div className="mx-auto w-full max-w-[1480px] overflow-x-auto scrollbar-none">
        <div className="ml-auto flex w-max min-w-full flex-nowrap items-center justify-end gap-2">
          <OpportunityDemoControl label="Cenário" value={scenario} onValueChange={(next) => onScenarioChange(next as DemoScenario)} options={[["success", "Com dados"], ["loading", "Carregando"], ["empty", "Vazio"], ["error", "Erro"], ["blocked", "Plano bloqueado"]]} className="h-10 min-w-32 shrink-0" />
          <OpportunityFilterDropdown filters={filters} onFiltersChange={onFiltersChange} cities={cities} modalities={modalities} activeFilterCount={activeFilterCount} />
          <div className="relative w-[min(25rem,38vw)] min-w-48 shrink-0 mr-1">
            <label htmlFor="opportunity-search" className="sr-only">Buscar por objeto, CNAE ou município</label>
            <div className="relative">
              <Input
                id="opportunity-search"
                type="text"
                autoComplete="off"
                placeholder="O que sua empresa quer fornecer ? Busque por objeto, CNAE, órgão ou município..."
                className="h-10 w-full bg-background pl-9 pr-20 text-xs"
                value={value}
                onChange={(event) => onValueChange(event.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => window.setTimeout(() => setFocused(false), 150)}
                onKeyDown={(event) => { if (event.key === 'Enter') onSearch(); if (event.key === 'Escape') setFocused(false); }}
                aria-describedby={error ? 'opportunity-search-error' : undefined}
                aria-expanded={showSuggestions}
                aria-controls="opportunity-search-suggestions"
                role="combobox"
                aria-autocomplete="list"
              />
              <Button type="button" variant="ghost" size="icon-sm" className="absolute left-1 top-1/2 -translate-y-1/2 text-brand hover:bg-brand/10 hover:text-brand" onClick={onSearch} aria-label="Buscar editais"><Search /></Button>
              <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
                {value && <Button type="button" variant="ghost" size="icon-sm" className="size-9 rounded-lg" onClick={() => onValueChange('')} aria-label="Limpar pesquisa"><X /></Button>}
                <Button
                  type="button"
                  variant={listening ? 'secondary' : 'ghost'}
                  size="icon-sm"
                  onClick={handleMic}
                  disabled={supported === false}
                  aria-label={listening ? 'Parar busca por voz' : 'Buscar por voz'}
                  aria-pressed={listening}
                  title={supported === false ? 'Busca por voz indisponível neste navegador' : undefined}
                  className={cn('size-8 shrink-0 rounded-full w-9 text-brand hover:bg-brand/5 hover:text-brand', listening && 'bg-brand/5')}
                ><Mic className={cn(listening && 'animate-pulse')} /></Button>
              </div>

              {showSuggestions && (
                <ul id="opportunity-search-suggestions" role="listbox" className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg">
                  {suggestions.map((suggestion) => (
                    <li key={`${suggestion.detail}-${suggestion.label}`} role="option" aria-selected="false">
                      <button type="button" className="flex w-full flex-col items-start rounded-md px-3 py-2 text-left hover:bg-accent" onMouseDown={(event) => event.preventDefault()} onClick={() => { onValueChange(suggestion.value); onSearch(); setFocused(false); }}>
                        <span className="w-full truncate text-sm font-medium">{suggestion.label}</span>
                        <span className="w-full truncate text-xs text-muted-foreground">{suggestion.detail}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {error && <p id="opportunity-search-error" role="status" className="absolute right-0 top-full z-30 mt-1 w-max max-w-[min(24rem,calc(100vw-2rem))] rounded-md border border-destructive/20 bg-background px-2 py-1.5 text-xs text-destructive shadow-sm">{error}</p>}
            {listening && <p role="status" aria-live="polite" className="absolute right-0 top-full z-30 mt-1 w-max max-w-[min(24rem,calc(100vw-2rem))] rounded-md border bg-background px-2 py-1.5 text-xs text-brand shadow-sm">Ouvindo… sua fala aparece aqui em tempo real.</p>}
          </div>

        </div>
      </div>
    </section>
  );
}

function OpportunityFilterDropdown({ filters, onFiltersChange, cities, modalities, activeFilterCount }: {
  filters: OpportunitySearchFilters;
  onFiltersChange: (filters: OpportunitySearchFilters) => void;
  cities: string[];
  modalities: string[];
  activeFilterCount: number;
}) {
  const [open, setOpen] = useState(false);
  const statusOptions: { value: Opportunity['status']; label: string }[] = [
    { value: 'open', label: 'Aberto' },
    { value: 'suspended', label: 'Suspenso' },
    { value: 'closed', label: 'Encerrado' },
    { value: 'revoked', label: 'Revogado' },
    { value: 'cancelled', label: 'Cancelado' },
  ];

  return (
    <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" aria-label={`Mais filtros${activeFilterCount > 0 ? `, ${activeFilterCount} ativos` : ''}`} className="h-10 shrink-0 gap-2 rounded-lg border-brand/30 px-3 text-brand">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Mais filtros</span>
          {activeFilterCount > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">{activeFilterCount}</span>}
          <ChevronDown className="size-3.5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-[min(80dvh,36rem)] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto p-3">
        <DropdownMenuLabel className="px-2">Ordenar oportunidades</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={filters.sortOrder} onValueChange={(value) => onFiltersChange({ ...filters, sortOrder: value as OpportunitySearchFilters['sortOrder'] })}>
          <DropdownMenuRadioItem value="newest" onSelect={(event) => event.preventDefault()}>Mais recentes</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="oldest" onSelect={(event) => event.preventDefault()}>Mais antigas</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />

        <DropdownMenuLabel className="px-2">Localização</DropdownMenuLabel>
        <DropdownMenuGroup>
          {cities.map((city) => <DropdownMenuCheckboxItem key={city} checked={filters.cities.includes(city)} onCheckedChange={(checked) => onFiltersChange({ ...filters, cities: toggleSelection(filters.cities, city, checked === true) })} onSelect={(event) => event.preventDefault()}>{city}</DropdownMenuCheckboxItem>)}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />

        <DropdownMenuLabel className="px-2">Modalidade</DropdownMenuLabel>
        <DropdownMenuGroup>
          {modalities.map((modality) => <DropdownMenuCheckboxItem key={modality} checked={filters.modalities.includes(modality)} onCheckedChange={(checked) => onFiltersChange({ ...filters, modalities: toggleSelection(filters.modalities, modality, checked === true) })} onSelect={(event) => event.preventDefault()}>{modality}</DropdownMenuCheckboxItem>)}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />

        <DropdownMenuLabel className="px-2">Situação do edital</DropdownMenuLabel>
        <DropdownMenuGroup>
          {statusOptions.map(({ value, label }) => <DropdownMenuCheckboxItem key={value} checked={filters.statuses.includes(value)} onCheckedChange={(checked) => onFiltersChange({ ...filters, statuses: toggleSelection(filters.statuses, value, checked === true) })} onSelect={(event) => event.preventDefault()}>{label}</DropdownMenuCheckboxItem>)}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem checked={filters.officialOnly} onCheckedChange={(checked) => onFiltersChange({ ...filters, officialOnly: checked === true })} onSelect={(event) => event.preventDefault()} className="py-2 pl-8 text-xs leading-5">Somente com publicação oficial</DropdownMenuCheckboxItem>

        <div className="mt-2 grid grid-cols-2 gap-2 border-t pt-3">
          <Button type="button" variant="outline" className="h-10 min-w-0 px-2 text-xs text-brand" disabled={activeFilterCount === 0} onClick={() => onFiltersChange(initialOpportunitySearchFilters)}>Limpar filtros</Button>
          <Button type="button" className="h-10 min-w-0 bg-primary px-2 text-xs text-primary-foreground hover:bg-primary/90" onClick={() => setOpen(false)}>Ver editais</Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function toggleSelection<T extends string>(values: T[], value: T, checked: boolean): T[] {
  return checked ? [...new Set([...values, value])] : values.filter((item) => item !== value);
}
