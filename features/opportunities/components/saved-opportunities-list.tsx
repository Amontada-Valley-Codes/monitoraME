'use client';

import Link from 'next/link';
import { useInfiniteQuery } from '@tanstack/react-query';
import { AlertCircle, ExternalLink } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getSavedOpportunities } from '../opportunities-api';
import { SaveOpportunityButton } from './save-opportunity-button';

function text(snapshot: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = snapshot[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return null;
}

export function SavedOpportunitiesList() {
  const query = useInfiniteQuery({
    queryKey: ['opportunities', 'saved', 'list'],
    queryFn: ({ pageParam }) => getSavedOpportunities({ status: 'ACTIVE', limit: 50, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: false,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  if (query.isLoading) {
    return <div className="space-y-3" role="status" aria-label="Carregando editais salvos">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-32 rounded-xl" />)}</div>;
  }
  if (query.isError) {
    return <Alert variant="destructive"><AlertCircle /><AlertTitle>Não foi possível carregar sua carteira</AlertTitle><AlertDescription className="flex flex-wrap items-center justify-between gap-3"><span>Confira sua conexão e tente novamente.</span><Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>Tentar novamente</Button></AlertDescription></Alert>;
  }
  if (!items.length) {
    return <div className="rounded-xl border border-dashed px-4 py-12 text-center"><p className="font-medium">Nenhum edital salvo</p><p className="mt-1 text-sm text-muted-foreground">Salve editais na área de oportunidades para encontrá-los aqui.</p><Button asChild variant="outline" size="sm" className="mt-3"><Link href="/oportunidades">Ver oportunidades</Link></Button></div>;
  }

  const total = query.data?.pages.at(0)?.summary?.total;
  const itemCount = typeof total === 'number' ? total : items.length;
  return <section className="space-y-3" aria-label="Editais salvos na carteira">
    <p className="text-xs text-muted-foreground">{itemCount} edital(is) na carteira</p>
    {items.map((item) => {
      const title = text(item.snapshot, 'title', 'objectText', 'objeto') ?? item.procurementId;
      const organization = text(item.snapshot, 'agencyName', 'organizationName', 'orgaoEntidadeNome');
      const municipality = text(item.snapshot, 'municipality', 'municipioNome');
      const deadline = text(item.snapshot, 'proposalDeadline', 'deadline', 'dataEncerramentoProposta');
      const officialUrl = text(item.snapshot, 'publicUrl', 'officialUrl', 'linkSistemaOrigem');
      return <Card key={item.id} className="flex flex-col gap-3 p-4 shadow-none sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><Badge variant="outline">PNCP</Badge><p className="text-xs text-muted-foreground">{item.procurementId}</p></div>
          <h2 className="mt-2 line-clamp-2 text-sm font-semibold">{title}</h2>
          {(organization || municipality || deadline) && <p className="mt-1 text-xs text-muted-foreground">{[organization, municipality, deadline ? `Prazo: ${deadline}` : null].filter(Boolean).join(' · ')}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {officialUrl && <Button asChild type="button" variant="outline" size="sm"><a href={officialUrl} target="_blank" rel="noreferrer">Fonte oficial<ExternalLink /></a></Button>}
          <SaveOpportunityButton procurementId={item.procurementId} compact />
        </div>
      </Card>;
    })}
    {query.hasNextPage && <div className="flex justify-center"><Button type="button" variant="outline" onClick={() => void query.fetchNextPage()} disabled={query.isFetchingNextPage}>{query.isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}</Button></div>}
  </section>;
}
