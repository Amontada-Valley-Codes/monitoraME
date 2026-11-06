'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/shared/components/states';
import { OpportunityCard } from './components/opportunity-card';
import { initialOpportunitySearchFilters, OpportunitySearch, type OpportunitySearchFilters } from './components/opportunity-search';
import { OpportunityRightPanel } from './components/opportunity-right-panel';
import { OpportunityDemoControl, OpportunityPage, OpportunityPagination, OpportunityToolbar } from './components/opportunity-ui';
import { companyDemoFixture } from './demo-fixture';
import type { DemoScenario } from './notification-repository';

const PAGE_SIZE = 3;
const normalizeSearchText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');

export default function OpportunitiesApp() {
  const [page, setPage] = useState(1); const [scenario, setScenario] = useState<DemoScenario>('success');
  const [query, setQuery] = useState('');
  const [searchFilters, setSearchFilters] = useState(initialOpportunitySearchFilters);
  const opportunities = companyDemoFixture.opportunities;
  const cities = [...new Set(opportunities.map((opportunity) => opportunity.city))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const modalities = [...new Set(opportunities.map((opportunity) => opportunity.modality))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const hasActiveFilters = searchFilters.sortOrder !== 'newest' || searchFilters.cities.length > 0 || searchFilters.modalities.length > 0 || searchFilters.statuses.length > 0 || searchFilters.officialOnly;
  const filteredOpportunities = useMemo(() => {
    const terms = normalizeSearchText(query).trim().split(/\s+/).filter(Boolean);
    return opportunities.filter((opportunity) => {
      const content = normalizeSearchText([opportunity.title, opportunity.description, opportunity.organization, opportunity.city, opportunity.modality, opportunity.state, ...opportunity.relatedCnaes].join(' '));
      const matchesQuery = terms.every((term) => content.includes(term));
      const matchesCity = searchFilters.cities.length === 0 || searchFilters.cities.includes(opportunity.city);
      const matchesModality = searchFilters.modalities.length === 0 || searchFilters.modalities.includes(opportunity.modality);
      const matchesStatus = searchFilters.statuses.length === 0 || searchFilters.statuses.includes(opportunity.status);
      const matchesOfficialLink = !searchFilters.officialOnly || Boolean(opportunity.officialUrl);
      return matchesQuery && matchesCity && matchesModality && matchesStatus && matchesOfficialLink;
    }).sort((a, b) => {
      const dateA = Date.parse(a.openingDate) || 0;
      const dateB = Date.parse(b.openingDate) || 0;
      return searchFilters.sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });
  }, [opportunities, query, searchFilters]);
  const total = Math.ceil(filteredOpportunities.length / PAGE_SIZE);
  const items = filteredOpportunities.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return <div className="flex min-h-[calc(100svh-var(--header-height))] w-full bg-background">
    <OpportunityPage className="bg-muted/25"><OpportunitySearch value={query} onValueChange={(value) => { setQuery(value); setPage(1); }} onSearch={() => setPage(1)} filters={searchFilters} onFiltersChange={(value: OpportunitySearchFilters) => { setSearchFilters(value); setPage(1); }} cities={cities} modalities={modalities} />
      <OpportunityToolbar className="justify-between sm:px-6"><div><p className="text-sm font-semibold">Oportunidades para Nordeste Conecta</p><p className="text-xs text-muted-foreground">Score acompanhado dos motivos de compatibilidade · dados demonstrativos</p></div><OpportunityDemoControl label="Cenário" value={scenario} onValueChange={(value) => { setScenario(value as DemoScenario); setPage(1); }} options={[['success', 'Com dados'], ['loading', 'Carregando'], ['empty', 'Vazio'], ['error', 'Erro'], ['blocked', 'Plano bloqueado']]} /></OpportunityToolbar>
      {scenario === 'loading' && <LoadingState label="Carregando oportunidades" />}
      {scenario === 'error' && <div className="p-6"><ErrorState onRetry={() => setScenario('success')} /></div>}
      {scenario === 'empty' && <div className="p-6"><EmptyState title="Nenhuma oportunidade compatível" description="O Radar continuará monitorando o perfil da empresa." /></div>}
      {scenario === 'blocked' && <div className="p-6"><Card className="items-center p-10 text-center"><LockKeyhole className="size-8 text-muted-foreground" /><h2 className="font-semibold">Radar bloqueado neste cenário</h2><p className="text-sm text-muted-foreground">Ative um plano compatível para consultar oportunidades.</p><Button asChild variant="outline"><Link href="/analitico/planos">Conhecer planos</Link></Button></Card></div>}
      {scenario === 'success' && (items.length ? <><div className="divide-y bg-card">{items.map((item) => <OpportunityCard key={item.id} opportunity={item} />)}</div><OpportunityPagination page={page} total={total} onPageChange={setPage} summary={`Página ${page} de ${total}`} /></> : <div className="p-6"><EmptyState title="Nenhum edital encontrado" description={query || hasActiveFilters ? 'Nenhum edital corresponde à pesquisa e aos filtros selecionados. Ajuste os critérios e tente novamente.' : 'Nenhuma oportunidade disponível nesta demonstração.'} /></div>)}
    </OpportunityPage><OpportunityRightPanel /></div>;
}
