'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { EmptyState } from '@/shared/components/states';
import { OpportunityAccessGate } from './components/opportunity-access-gate';
import { MatchingFilters } from './components/matching-filters';
import { MatchingOpportunityCard } from './components/matching-opportunity-card';
import { OpportunityDemoNotice, OpportunityPage, OpportunityPageContent, OpportunityPageHeader } from './components/opportunity-ui';
import { getMatches, submitMatchingProfile, toOpportunity } from './opportunities-api';
import { initialMatchingFilters, type MatchingFiltersValue } from './matching-filtering';
import { hasOpportunityPermission } from './access-policy';
import { useOpportunityAccess } from './use-opportunity-access';
import { softwareEditaisFallback } from './software-editais';
import { ApiClientError } from '@/lib/http/api-client';

const MATCHES_KEY = ['opportunities', 'matches'] as const;
const RECOMMENDATIONS_KEY = ['opportunities', 'recommendations'] as const;

export default function MatchingPage() {
  const queryClient = useQueryClient();
  const [cursor, setCursor] = useState<string | undefined>();
  const [cursorHistory, setCursorHistory] = useState<Array<string | undefined>>([]);
  const [filters, setFilters] = useState<MatchingFiltersValue>(initialMatchingFilters);
  const [submitting, setSubmitting] = useState(false);
  const { access } = useOpportunityAccess();
  const matchesQuery = useQuery({
    queryKey: [...MATCHES_KEY, cursor],
    queryFn: () => getMatches({ cursor, limit: 20 }),
    retry: false,
  });

  const submitProfile = async () => {
    setSubmitting(true);
    try {
      await submitMatchingProfile();
      toast.success('Perfil enviado para avaliação.');
      await queryClient.invalidateQueries({ queryKey: MATCHES_KEY });
      await queryClient.invalidateQueries({ queryKey: RECOMMENDATIONS_KEY });
    } catch {
      toast.error('Não foi possível enviar o perfil para avaliação.');
    } finally {
      setSubmitting(false);
    }
  };

  const changeCursor = (next: string | null) => {
    if (!next) return;
    setCursorHistory((history) => [...history, cursor]);
    setCursor(next);
  };
  const previousCursor = () => {
    setCursorHistory((history) => {
      const copy = [...history];
      setCursor(copy.pop());
      return copy;
    });
  };
  const items = matchesQuery.data?.items ?? [];
  const useFallback = !matchesQuery.isLoading && (matchesQuery.isError && !(matchesQuery.error instanceof ApiClientError && [402, 403].includes(matchesQuery.error.status)) || matchesQuery.isSuccess && items.length === 0 && !cursor);
  const displayedItems = useFallback ? softwareEditaisFallback.filter((item) => {
    const query = filters.query.trim().toLocaleLowerCase('pt-BR');
    return !query || `${item.title} ${item.organization}`.toLocaleLowerCase('pt-BR').includes(query);
  }) : [];

  return (
    <OpportunityPage className="bg-background px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      <OpportunityPageHeader
        className="mb-5 sm:[&_h1]:text-2xl sm:[&_p]:text-sm"
        title="Editais compatíveis"
        description="Recomendações priorizadas a partir do perfil validado da sua empresa."
        actions={<Badge variant="brand">Dados demonstrativos</Badge>}
      />
      <OpportunityAccessGate permission="MATCHING_READ">
        <OpportunityPageContent className="space-y-4">
          <div className="flex min-w-0 items-center gap-2">
            <InputGroup className="h-10 min-w-0 flex-1">
              <InputGroupAddon><Search className="text-muted-foreground" aria-hidden="true" /></InputGroupAddon>
              <InputGroupInput
                type="search"
                value={filters.query}
                onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))}
                placeholder="Buscar por título ou órgão"
                aria-label="Pesquisar editais compatíveis"
                className="h-10 text-sm"
              />
              {filters.query && <InputGroupAddon align="inline-end" className="pr-1"><Button type="button" variant="ghost" size="icon-sm" className="size-7" onClick={() => setFilters((current) => ({ ...current, query: '' }))} aria-label="Limpar pesquisa"><X /></Button></InputGroupAddon>}
            </InputGroup>
            <MatchingFilters
              value={filters}
              cities={unique(useFallback ? softwareEditaisFallback.map((item) => item.city) : items.map((item) => item.municipality))}
              modalities={unique(useFallback ? softwareEditaisFallback.map((item) => item.modality) : items.map((item) => item.modality))}
              organizations={unique(useFallback ? softwareEditaisFallback.map((item) => item.organization) : items.map((item) => item.agencyName))}
              onChange={setFilters}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm text-muted-foreground">Use o perfil da empresa para atualizar as compatibilidades.</div>
            {hasOpportunityPermission(access, 'MATCHING_SUBMIT') && <Button type="button" onClick={submitProfile} disabled={submitting}>{submitting ? 'Enviando…' : 'Atualizar matching'}</Button>}
          </div>
          {matchesQuery.isError && !useFallback ? (
            <Card variant="surface" role="alert" className="flex flex-col items-center gap-4 px-6 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"><AlertCircle className="size-6" /></div>
              <div className="space-y-1"><h2 className="text-lg font-semibold">Não foi possível consultar os editais compatíveis</h2><p className="max-w-md text-sm text-muted-foreground">A consulta está indisponível no momento. Seus filtros foram preservados; tente novamente em instantes.</p></div>
              <Button type="button" variant="outline" onClick={() => void matchesQuery.refetch()}><RefreshCw /> Tentar novamente</Button>
            </Card>
          ) : (
            <Card variant="surface">
              <div className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2 text-xs text-muted-foreground">
                <span>{useFallback ? displayedItems.length : items.length} {(useFallback ? displayedItems.length : items.length) === 1 ? 'edital compatível' : 'editais compatíveis'}</span>
                <span>{useFallback ? 'Exemplos filtrados por software' : 'Ordenados por score do serviço de matching'}</span>
              </div>
              {matchesQuery.isLoading ? <div className="p-6 text-sm text-muted-foreground">Carregando editais compatíveis…</div> : useFallback && displayedItems.length ? (
                <div className="space-y-3 p-3 sm:p-4">{displayedItems.map((opportunity) => <MatchingOpportunityCard key={opportunity.id} opportunity={opportunity} demo />)}</div>
              ) : items.length && !useFallback ? (
                <div className="space-y-3 p-3 sm:p-4">{items.map((match) => {
                  const opportunity = toOpportunity(match);
                  return <MatchingOpportunityCard key={match.procurementId} opportunity={opportunity} />;
                })}</div>
              ) : (
                <div className="px-6 py-10"><EmptyState title={matchesQuery.data?.refreshStatus === 'pending' ? 'Estamos buscando editais compatíveis' : 'Ainda não há editais compatíveis'} description={matchesQuery.data?.refreshStatus === 'pending' ? 'Seu perfil está em análise. Os resultados aparecerão aqui quando a avaliação terminar.' : 'Atualize o matching para consultar novas oportunidades para sua empresa.'} />{hasOpportunityPermission(access, 'MATCHING_SUBMIT') && <div className="mt-4 flex justify-center"><Button type="button" onClick={submitProfile} disabled={submitting}>{submitting ? 'Enviando…' : 'Atualizar matching'}</Button></div>}</div>
              )}
              {!useFallback && <div className="flex items-center justify-between border-t p-3">
                <Button type="button" variant="outline" size="sm" onClick={previousCursor} disabled={cursorHistory.length === 0}><ChevronLeft /> Anterior</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => changeCursor(matchesQuery.data?.nextCursor ?? null)} disabled={!matchesQuery.data?.nextCursor}>Próxima <ChevronRight /></Button>
              </div>}
            </Card>
          )}
        </OpportunityPageContent>
      </OpportunityAccessGate>
      <OpportunityDemoNotice className="mx-auto mt-4 max-w-[1480px]">{useFallback ? 'Exemplos demonstrativos do PNCP. Scores ilustrativos; confira a situação e os prazos na publicação oficial.' : 'Os scores e motivos são fornecidos pelo serviço de matching e não são recalculados no navegador.'}</OpportunityDemoNotice>
    </OpportunityPage>
  );
}

function unique(values: Array<string | null | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}
