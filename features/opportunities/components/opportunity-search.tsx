'use client';

import { useMemo, useState } from 'react';
import { CalendarDays, MapPin, Mic, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { companyDemoFixture } from '../demo-fixture';
import { useSpeechTranscription } from '../use-speech-transcription';
import { findVoiceCommandSuggestions } from '../voice-command-suggestions';

const filters = [
  { label: 'Município', icon: MapPin },
  { label: 'Cota MPE', icon: Star },
  { label: 'Modalidade', icon: SlidersHorizontal },
  { label: 'Data', icon: CalendarDays },
];

const normalizeSearchText = (value: string) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR');

type OpportunitySearchProps = {
  value: string;
  onValueChange: (value: string) => void;
  onSearch: () => void;
};

export function OpportunitySearch({ value, onValueChange, onSearch }: OpportunitySearchProps) {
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

  const handleMic = () => {
    clearError();
    if (listening) stop();
    else start();
  };

  return (
    <section className="border-b bg-card p-4 sm:p-6" aria-label="Buscar editais">
      <div className="mx-auto flex w-full max-w-[1480px] gap-3 sm:gap-4">
        <div className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground sm:flex" aria-hidden="true">
          SN
        </div>

        <div className="min-w-0 flex-1">
          <label htmlFor="opportunity-search" className="sr-only">Buscar por objeto, CNAE ou município</label>
          <div className="relative">
            <Input
              id="opportunity-search"
              type="search"
              autoComplete="off"
              placeholder="O que sua empresa quer fornecer? Busque por objeto, CNAE, órgão ou município..."
              className="h-12 w-full bg-background pr-24 text-base sm:h-14 sm:pr-28"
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
            <div className="absolute inset-y-0 right-2 flex items-center gap-1">
              {value && <Button type="button" variant="ghost" size="icon-sm" onClick={() => onValueChange('')} aria-label="Limpar pesquisa"><X /></Button>}
              <Button
                type="button"
                variant={listening ? 'secondary' : 'ghost'}
                size="icon-sm"
                onClick={handleMic}
                disabled={supported === false}
                aria-label={listening ? 'Parar busca por voz' : 'Buscar por voz'}
                aria-pressed={listening}
                title={supported === false ? 'Busca por voz indisponível neste navegador' : undefined}
                className={cn(listening && 'text-primary')}
              ><Mic className={cn(listening && 'animate-pulse')} /></Button>
              <Button type="button" size="icon-sm" onClick={onSearch} aria-label="Buscar editais"><Search /></Button>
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

          {error && <p id="opportunity-search-error" role="status" className="mt-2 text-xs text-destructive">{error}</p>}
          {listening && <p role="status" aria-live="polite" className="mt-2 text-xs text-primary">Ouvindo… sua fala aparece aqui em tempo real.</p>}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
            <div className="flex items-center gap-1">
              {filters.map(({ label, icon: Icon }) => <Button key={label} type="button" variant="ghost" size="icon" title={label} aria-label={label} className="text-primary"><Icon className="size-4" /></Button>)}
            </div>
            <Button type="button" className="rounded-md" onClick={onSearch}>Buscar editais</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
