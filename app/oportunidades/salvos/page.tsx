import { Suspense } from 'react';

import SavedOpportunitiesWorkspace from '@/features/opportunities/saved-opportunities-workspace';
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
  const initialView = requestedView === 'agenda' || requestedView === 'kanban' ? requestedView : 'calendar';

  if (initialView === 'calendar') {
    return (
      <OpportunityPage className="h-full min-h-0 overflow-hidden">
        <SavedOpportunitiesWorkspace initialView={initialView} />
      </OpportunityPage>
    );
  }

  return <OpportunityPage><OpportunityPageContent className={initialView === 'agenda' || initialView === 'kanban' ? 'p-0 sm:p-6' : 'p-4 sm:p-6'}><SavedOpportunitiesWorkspace initialView={initialView} /></OpportunityPageContent></OpportunityPage>;
}

function SavedOpportunitiesLoading() {
  return (
    <OpportunityPage className="h-full min-h-0 overflow-hidden">
      <div className="h-full animate-pulse bg-muted" />
    </OpportunityPage>
  );
}
