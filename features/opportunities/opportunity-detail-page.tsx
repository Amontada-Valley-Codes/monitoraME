'use client';

import { useQuery } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiClientError } from '@/lib/http/api-client';
import { getMatch } from './opportunities-api';
import { OpportunityDetails } from './components/opportunity-details';

export function OpportunityDetailPage({ procurementId }: { procurementId: string }) {
  const query = useQuery({ queryKey: ['opportunities', 'match', procurementId], queryFn: () => getMatch(procurementId), retry: false });
  if (query.isLoading) return <main className="mx-auto min-h-screen max-w-5xl space-y-4 p-6"><Skeleton className="h-10 w-44" /><Skeleton className="h-96 w-full" /></main>;
  if (query.isError) {
    const message = query.error instanceof ApiClientError && query.error.status === 402
      ? 'A assinatura da empresa precisa incluir Oportunidades.'
      : query.error instanceof ApiClientError && query.error.status === 403
        ? 'Seu vínculo ou permissão não permite consultar este edital.'
        : query.error instanceof ApiClientError && query.error.status === 409
          ? 'Os dados da oportunidade foram atualizados. Volte à lista e tente novamente.'
          : 'Não foi possível carregar os detalhes. Confira se o identificador pertence a uma compatibilidade disponível.';
    return <main className="mx-auto min-h-screen max-w-5xl p-6"><Alert variant="destructive"><AlertCircle /><AlertTitle>Detalhes indisponíveis</AlertTitle><AlertDescription>{message}</AlertDescription></Alert></main>;
  }
  return query.data ? <OpportunityDetails opportunity={query.data} /> : null;
}
