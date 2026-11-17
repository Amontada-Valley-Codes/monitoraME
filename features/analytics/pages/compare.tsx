'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, LoaderCircle, MapPin, Plus, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { SelectField } from '@/shared/components/select-field';
import { PageHeader } from '../components/page-header';
import { AnalyticsApiError } from '../commitments/api';
import { fetchComparison } from '../comparison/api';
import {
  buildComparisonQuery,
  COMPARISON_EXERCISES,
  MUNICIPALITY_COLORS,
  titleCaseMunicipality,
} from '../comparison/model';
import { ComparisonResults } from '../comparison/results';
import { MAX_COMPARISON_MUNICIPALITIES, MIN_COMPARISON_MUNICIPALITIES } from '../comparison/schema';
import type { ComparisonResponse } from '../comparison/types';
import { getTceMunicipality, TCE_MUNICIPALITIES } from '../pipeline/municipalities';

function codeByName(name: string) {
  return TCE_MUNICIPALITIES.find((item) => item.name === name)?.code;
}

const DEFAULT_CODES = [codeByName('FORTALEZA'), codeByName('SOBRAL')].filter(
  (code): code is string => Boolean(code),
);

function municipalityName(code: string) {
  const municipality = getTceMunicipality(code);
  return municipality ? titleCaseMunicipality(municipality.name) : code;
}

export default function Compare() {
  const [codes, setCodes] = useState<string[]>(DEFAULT_CODES);
  const [exercise, setExercise] = useState<string>(COMPARISON_EXERCISES[0]);
  const [result, setResult] = useState<ComparisonResponse | null>(null);
  const [error, setError] = useState<AnalyticsApiError | null>(null);
  const [loading, setLoading] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const valid = codes.length >= MIN_COMPARISON_MUNICIPALITIES && codes.length <= MAX_COMPARISON_MUNICIPALITIES;
  const full = codes.length >= MAX_COMPARISON_MUNICIPALITIES;

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (result && !loading) {
      document.getElementById('comparison-results')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [loading, result]);

  function addMunicipality(code: string) {
    setCodes((current) =>
      current.includes(code) || current.length >= MAX_COMPARISON_MUNICIPALITIES
        ? current
        : [...current, code],
    );
  }

  function removeMunicipality(code: string) {
    setCodes((current) => current.filter((item) => item !== code));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid || loading) return;

    controller.current?.abort();
    const requestController = new AbortController();
    controller.current = requestController;
    setLoading(true);
    setError(null);
    try {
      setResult(
        await fetchComparison(buildComparisonQuery(codes, exercise), requestController.signal),
      );
    } catch (requestError) {
      if (!requestController.signal.aborted) {
        setError(
          requestError instanceof AnalyticsApiError
            ? requestError
            : new AnalyticsApiError(500, 'Erro inesperado.'),
        );
      }
    } finally {
      if (!requestController.signal.aborted) setLoading(false);
    }
  }

  const validationMessage =
    codes.length < MIN_COMPARISON_MUNICIPALITIES
      ? `Escolha pelo menos ${MIN_COMPARISON_MUNICIPALITIES} municípios.`
      : null;

  return (
    <>
      <PageHeader
        eyebrow="Perspectiva comparativa"
        title="Comparar municípios"
        description={`Compare de ${MIN_COMPARISON_MUNICIPALITIES} a ${MAX_COMPARISON_MUNICIPALITIES} municípios no mesmo exercício usando dados públicos consolidados.`}
      />
      <form id="comparison-form" onSubmit={submit} className="panel space-y-5 p-5">
        <div className="grid gap-5 lg:grid-cols-[1fr_16rem]">
          <fieldset className="min-w-0">
            <legend className="filter-label">
              Municípios ({codes.length}/{MAX_COMPARISON_MUNICIPALITIES})
            </legend>
            <ul className="mt-2 flex flex-wrap gap-2" aria-label="Municípios selecionados">
              {codes.map((code, index) => (
                <li
                  key={code}
                  className="flex h-11 items-center gap-2 rounded-md border bg-card pl-3 pr-1 text-sm"
                >
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: MUNICIPALITY_COLORS[index] }}
                    aria-hidden="true"
                  />
                  <span className="font-medium">{municipalityName(code)}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Remover ${municipalityName(code)}`}
                    onClick={() => removeMunicipality(code)}
                  >
                    <X className="size-4" aria-hidden="true" />
                  </Button>
                </li>
              ))}
              <li>
                <AddMunicipality selected={codes} disabled={full} onSelect={addMunicipality} />
              </li>
            </ul>
            {full && (
              <p className="mt-2 text-xs text-muted-foreground">
                Limite de {MAX_COMPARISON_MUNICIPALITIES} municípios. Remova um para trocar.
              </p>
            )}
          </fieldset>
          <div>
            <Label className="filter-label">Exercício</Label>
            <SelectField
              label="Selecionar exercício da comparação"
              value={exercise}
              onChange={setExercise}
              options={COMPARISON_EXERCISES.map((item) => ({
                value: item,
                label: `Exercício ${item}`,
              }))}
              className="h-11"
            />
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-end">
          {validationMessage && (
            <p role="alert" className="text-sm text-destructive sm:mr-auto">
              {validationMessage}
            </p>
          )}
          <Button type="submit" size="lg" disabled={!valid || loading}>
            {loading ? (
              <>
                <LoaderCircle className="analytics-section-icon animate-spin" />
                Comparando dados...
              </>
            ) : (
              <>
                <ArrowLeftRight className="analytics-section-icon" aria-hidden="true" />
                Comparar municípios
              </>
            )}
          </Button>
        </div>
      </form>

      {loading && (
        <div className="panel mt-6 p-10 text-center" aria-live="polite">
          <LoaderCircle className="analytics-section-icon mx-auto mb-3 animate-spin" />
          <p className="font-medium">Comparando dados...</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Esta consulta reúne vários municípios e pode levar alguns segundos.
          </p>
        </div>
      )}
      {!loading && error && (
        <ComparisonError
          error={error}
          onRetry={() =>
            document.querySelector<HTMLFormElement>('#comparison-form')?.requestSubmit()
          }
        />
      )}
      {!loading && result && <ComparisonResults data={result} />}
    </>
  );
}

function AddMunicipality({
  selected,
  disabled,
  onSelect,
}: {
  selected: readonly string[];
  disabled: boolean;
  onSelect: (code: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-11 gap-2"
          disabled={disabled}
          aria-expanded={open}
        >
          <Plus className="size-4" aria-hidden="true" />
          Adicionar município
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <Command>
          <CommandInput placeholder="Pesquisar por nome ou código..." />
          <CommandList>
            <CommandEmpty>Município não encontrado.</CommandEmpty>
            <CommandGroup>
              {TCE_MUNICIPALITIES.map((municipality) => {
                const isSelected = selected.includes(municipality.code);
                return (
                  <CommandItem
                    key={municipality.code}
                    value={`${municipality.name} ${municipality.code}`}
                    disabled={isSelected}
                    onSelect={() => {
                      onSelect(municipality.code);
                      setOpen(false);
                    }}
                  >
                    {isSelected ? (
                      <Check className="size-4" aria-hidden="true" />
                    ) : (
                      <MapPin className={cn('size-4 text-muted-foreground')} aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1 truncate">
                      {titleCaseMunicipality(municipality.name)}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {municipality.code}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function ComparisonError({ error, onRetry }: { error: AnalyticsApiError; onRetry: () => void }) {
  const router = useRouter();
  const title =
    error.status === 422 || error.status === 400
      ? 'Combinação inválida'
      : error.status === 404
        ? 'Município não encontrado'
        : error.status === 401
          ? 'Sua sessão expirou'
          : error.status === 403
            ? 'Cadastro necessário'
            : error.status === 503
              ? 'Serviço indisponível'
              : error.status === 0
                ? 'Sem conexão'
                : 'Erro inesperado';
  const description =
    error.status === 422 || error.status === 400
      ? 'Revise os municípios e o exercício escolhidos.'
      : error.status === 503
        ? 'O serviço analítico está temporariamente indisponível.'
        : error.message;
  const action =
    error.status === 401
      ? 'Entrar novamente'
      : error.status === 403
        ? 'Concluir cadastro'
        : error.status === 422 || error.status === 404 || error.status === 400
          ? 'Revisar comparação'
          : 'Tentar novamente';

  function act() {
    if (error.status === 401 || error.status === 403) {
      const returnTo = `${window.location.pathname}${window.location.search}`;
      router.push(
        `${error.status === 401 ? '/login' : '/onboarding/complete'}?returnTo=${encodeURIComponent(returnTo)}`,
      );
    } else if (error.status === 422 || error.status === 404 || error.status === 400) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else onRetry();
  }

  return (
    <Alert role="alert" variant="destructive" className="mt-6">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <p>{description}</p>
        <Button variant="outline" className="mt-3" onClick={act}>
          {action}
        </Button>
        {error.requestId && (
          <p className="mt-3 font-mono text-xs">Código de suporte: {error.requestId}</p>
        )}
      </AlertDescription>
    </Alert>
  );
}
