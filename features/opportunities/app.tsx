'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/shared/components/states';
import { OpportunityCard } from './components/opportunity-card';
import { OpportunitySearch } from './components/opportunity-search';
import { OpportunityRightPanel } from './components/opportunity-right-panel';
import { OpportunityDemoControl, OpportunityPage, OpportunityPagination, OpportunityToolbar } from './components/opportunity-ui';
import { companyDemoFixture } from './demo-fixture';
import type { DemoScenario } from './notification-repository';

const PAGE_SIZE = 3;
export default function OpportunitiesApp() {
  const [page, setPage] = useState(1); const [scenario, setScenario] = useState<DemoScenario>('success');
  const opportunities = companyDemoFixture.opportunities; const total = Math.ceil(opportunities.length / PAGE_SIZE);
  const items = opportunities.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return <div className="flex min-h-[calc(100svh-var(--header-height))] w-full bg-background">
    <OpportunityPage className="bg-card"><OpportunitySearch />
      <OpportunityToolbar className="justify-between sm:px-6"><div><p className="text-sm font-semibold">Oportunidades para Nordeste Conecta</p><p className="text-xs text-muted-foreground">Score acompanhado dos motivos de compatibilidade · dados demonstrativos</p></div><OpportunityDemoControl label="Cenário" value={scenario} onValueChange={(value) => { setScenario(value as DemoScenario); setPage(1); }} options={[['success', 'Com dados'], ['loading', 'Carregando'], ['empty', 'Vazio'], ['error', 'Erro'], ['blocked', 'Plano bloqueado']]} /></OpportunityToolbar>
      {scenario === 'loading' && <LoadingState label="Carregando oportunidades" />}
      {scenario === 'error' && <div className="p-6"><ErrorState onRetry={() => setScenario('success')} /></div>}
      {scenario === 'empty' && <div className="p-6"><EmptyState title="Nenhuma oportunidade compatível" description="O Radar continuará monitorando o perfil da empresa." /></div>}
      {scenario === 'blocked' && <div className="p-6"><Card className="items-center p-10 text-center"><LockKeyhole className="size-8 text-muted-foreground" /><h2 className="font-semibold">Radar bloqueado neste cenário</h2><p className="text-sm text-muted-foreground">Ative um plano compatível para consultar oportunidades.</p><Button asChild variant="outline"><Link href="/analitico/planos">Conhecer planos</Link></Button></Card></div>}
      {scenario === 'success' && <><div className="divide-y">{items.map((item) => <OpportunityCard key={item.id} opportunity={item} />)}</div><OpportunityPagination page={page} total={total} onPageChange={setPage} summary={`Página ${page} de ${total}`} /></>}
    </OpportunityPage><OpportunityRightPanel /></div>;
}
