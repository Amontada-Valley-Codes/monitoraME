'use client';

import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/shared/components/states';
import { companyDemoFixture } from './demo-fixture';
import { MatchingFilters, type MatchingFiltersValue } from './components/matching-filters';
import { MatchingOpportunityCard } from './components/matching-opportunity-card';
import { MatchingProfilePanel } from './components/matching-profile-panel';
import { OpportunityDemoNotice, OpportunityPage, OpportunityPageContent, OpportunityPageHeader, OpportunitySurface } from './components/opportunity-ui';

const initialFilters: MatchingFiltersValue = { query: '', minimumScore: '0', city: 'all', modality: 'all' };

export default function MatchingPage() {
  const [filters, setFilters] = useState(initialFilters);
  const opportunities = companyDemoFixture.opportunities.filter((item) => item.status === 'open');
  const cities = [...new Set(opportunities.map((item) => item.city))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const modalities = [...new Set(opportunities.map((item) => item.modality))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const matches = useMemo(() => {
    const query = filters.query.trim().toLocaleLowerCase('pt-BR');
    return opportunities
      .filter((item) => (!query || `${item.title} ${item.organization}`.toLocaleLowerCase('pt-BR').includes(query)) && item.matchScore >= Number(filters.minimumScore) && (filters.city === 'all' || item.city === filters.city) && (filters.modality === 'all' || item.modality === filters.modality))
      .sort((left, right) => right.matchScore - left.matchScore);
  }, [filters, opportunities]);

  return <OpportunityPage className="px-3 py-3 sm:px-6 sm:py-5 lg:px-8">
    <OpportunityPageHeader className="hidden sm:flex" title="Editais compatíveis" description="Oportunidades priorizadas pelo perfil validado da sua empresa, com score e motivos compreensíveis." actions={<Badge variant="secondary">Dados demonstrativos</Badge>} />
    <OpportunityPageContent className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <MatchingProfilePanel />
      <OpportunitySurface className="rounded-xl">
        <MatchingFilters value={filters} cities={cities} modalities={modalities} onChange={setFilters} onReset={() => setFilters(initialFilters)} />
        <div className="flex items-center justify-between border-b px-4 py-3 text-xs text-muted-foreground"><span>{matches.length} {matches.length === 1 ? 'edital compatível' : 'editais compatíveis'}</span><span>Ordenados por maior score</span></div>
        {matches.length ? matches.map((opportunity) => <MatchingOpportunityCard key={opportunity.id} opportunity={opportunity} />) : <div className="p-6"><EmptyState title="Nenhum edital neste recorte" description="Ajuste os filtros para consultar outras oportunidades compatíveis." onReset={() => setFilters(initialFilters)} /></div>}
      </OpportunitySurface>
    </OpportunityPageContent>
    <OpportunityDemoNotice className="mx-auto mt-4 max-w-[1480px]">Ambiente demonstrativo · scores e motivos vêm do serviço de matching e não são recalculados no navegador</OpportunityDemoNotice>
  </OpportunityPage>;
}
