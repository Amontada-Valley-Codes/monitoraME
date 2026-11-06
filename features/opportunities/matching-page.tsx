'use client';

import { useMemo, useState } from 'react';
import { CircleHelp, Search, Sparkles, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/shared/components/states';
import { companyDemoFixture } from './demo-fixture';
import { MatchingFilters } from './components/matching-filters';
import { filterMatchingOpportunities, initialMatchingFilters } from './matching-filtering';
import { MatchingOpportunityCard } from './components/matching-opportunity-card';
import { OpportunityDemoNotice, OpportunityPage, OpportunityPageContent, OpportunityPageHeader, OpportunitySurface } from './components/opportunity-ui';

export default function MatchingPage() {
  const [filters, setFilters] = useState(initialMatchingFilters);
  const opportunities = companyDemoFixture.opportunities;
  const cities = [...new Set(opportunities.map((item) => item.city))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const modalities = [...new Set(opportunities.map((item) => item.modality))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const organizations = [...new Set(opportunities.map((item) => item.organization))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const matches = useMemo(() => filterMatchingOpportunities(opportunities, filters), [filters, opportunities]);
  const highestMatch = matches[0]?.matchScore;

  return <OpportunityPage className="bg-background px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
    <OpportunityPageHeader className="mb-4 hidden sm:flex sm:[&_h1]:text-xl sm:[&_h1]:font-semibold sm:[&_h1]:text-foreground/85 sm:[&_p]:text-sm" title="Editais compatíveis" description="Recomendações priorizadas a partir do perfil validado da sua empresa." actions={
      <Badge variant="default" className="border-primary bg-primary text-primary-foreground">
        Dados demonstrativos
      </Badge>
    } />
    <OpportunityPageContent className="space-y-4">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-10 min-w-0 flex-1 items-center rounded-lg border border-border outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0 focus-visible:border-0 focus-visible:outline-none focus-visible:ring-0 bg-muted/80">
          <Search
            className="ml-3 size-4 shrink-0 text-brand"
            aria-hidden="true"
          />

          <Input
            type="search"
            value={filters.query}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                query: event.target.value,
              }))
            }
            placeholder="Buscar por título ou órgão"
            aria-label="Pesquisar editais compatíveis"
            className="!h-full !min-h-0 !border-0 !bg-transparent !shadow-none !outline-none !ring-0 focus:!border-0 focus:!outline-none focus:!ring-0 focus-visible:!border-0 focus-visible:!outline-none focus-visible:!ring-0 sm:text-sm"
          />

          {filters.query && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="mr-1"
              onClick={() =>
                setFilters((current) => ({ ...current, query: '' }))
              }
              aria-label="Limpar pesquisa"
            >
              <X />
            </Button>
          )}
        </div>

        <MatchingFilters
          value={filters}
          cities={cities}
          modalities={modalities}
          organizations={organizations}
          onChange={setFilters}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <SummaryCard icon={Sparkles} title={`${matches.length} ${matches.length === 1 ? 'recomendação encontrada' : 'recomendações encontradas'}`} description={`${opportunities.length} editais disponíveis nesta demonstração${highestMatch ? ` · maior compatibilidade ${highestMatch}%` : ''}.`} primary />
        <SummaryCard icon={CircleHelp} title="Como as recomendações são geradas?" description="O serviço considera CNAEs, porte e interesse regional e devolve score, confiança e motivos." />
      </div>

      <OpportunitySurface className="rounded-xl shadow-none">
        <div className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2 text-xs text-muted-foreground"><span>{matches.length} {matches.length === 1 ? 'edital compatível' : 'editais compatíveis'}</span><span>Ordenados por maior score</span></div>
        {matches.length ? <div className="space-y-3 p-3 sm:p-4">{matches.map((opportunity) => <MatchingOpportunityCard key={opportunity.id} opportunity={opportunity} />)}</div> : <div className="p-6"><EmptyState title="Nenhum edital neste recorte" description="Ajuste os filtros para consultar outras oportunidades compatíveis." onReset={() => setFilters(initialMatchingFilters)} /></div>}
      </OpportunitySurface>
    </OpportunityPageContent>
    <OpportunityDemoNotice className="mx-auto mt-4 max-w-[1480px]">Ambiente demonstrativo · scores e motivos vêm do serviço de matching e não são recalculados no navegador</OpportunityDemoNotice>
  </OpportunityPage>;
}

function SummaryCard({ icon: Icon, title, description, primary = false }: { icon: typeof Sparkles; title: string; description: string; primary?: boolean }) {
  return <section className="rounded-xl border border-border bg-card p-4 shadow-sm"><div className="flex items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand"><Icon className="size-4" aria-hidden="true" /></span><div className="min-w-0"><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p></div></div></section>;
}
