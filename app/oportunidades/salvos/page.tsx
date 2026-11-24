import { Suspense } from 'react';

import SavedOpportunitiesWorkspace from '@/features/opportunities/saved-opportunities-workspace';
import { SavedOpportunitiesList } from '@/features/opportunities/components/saved-opportunities-list';
import { OpportunityPage, OpportunityPageContent } from '@/features/opportunities/components/opportunity-ui';

export const instant = false;

type SavedOpportunitiesPageProps = {
  searchParams: Promise<{ visualizacao?: string | string[] }>;
};

export default function SavedOpportunitiesPage(props: SavedOpportunitiesPageProps) {
  return (
    <Suspense fallback={<SavedOpportunitiesLoading />}>
      <SavedOpportunitiesContent {...props} />
    </Suspense>
  );
}

async function SavedOpportunitiesContent({ searchParams }: SavedOpportunitiesPageProps) {
  const params = await searchParams;
  const requestedView = Array.isArray(params.visualizacao) ? params.visualizacao[0] : params.visualizacao;
  if (requestedView === 'list') {
    return <OpportunityPage><OpportunityPageContent className="space-y-4 p-4 sm:p-6"><header><h1 className="text-2xl font-bold tracking-tight">Editais salvos</h1><p className="mt-1 text-sm text-muted-foreground">Sua carteira sincronizada com a conta da empresa.</p></header><SavedOpportunitiesList /></OpportunityPageContent></OpportunityPage>;
  }
  const initialView = requestedView === 'agenda' || requestedView === 'kanban' ? requestedView : 'calendar';

  if (initialView === 'calendar') {
    return (
      <OpportunityPage className="h-full min-h-0 min-w-0 overflow-hidden bg-background text-foreground">
        <SavedOpportunitiesWorkspace initialView={initialView} />
      </OpportunityPage>
    );
  }

  if (initialView === 'kanban') {
    return (
      <OpportunityPage className="h-full min-h-0 overflow-hidden bg-background text-foreground">
        <SavedOpportunitiesWorkspace initialView="kanban" />
      </OpportunityPage>
    );
  }

  return <OpportunityPage><OpportunityPageContent className="p-0 sm:p-6"><SavedOpportunitiesWorkspace initialView={initialView} /></OpportunityPageContent></OpportunityPage>;
}

function SavedOpportunitiesLoading() {
  return (
    <OpportunityPage className="h-full min-h-0 overflow-hidden">
      <div className="h-full animate-pulse bg-muted" />
    </OpportunityPage>
  );
}
