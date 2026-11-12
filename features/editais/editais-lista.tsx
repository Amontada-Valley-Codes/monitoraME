'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, LoaderCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EditalCard } from './edital-card';
import { EditaisFiltros } from './editais-filtros';
import { useEditaisInfinitos } from './use-editais-infinitos';
import { useIntersectionObserver } from './use-intersection-observer';
import type { EditaisFiltros as Filtros } from './types';

const initialFilters: Filtros = { busca: '', ano_publicacao: undefined, ano_compra: undefined };

export function EditaisLista() {
  const [filters, setFilters] = useState(initialFilters);
  const stableSetFilters = useCallback((next: Filtros) => setFilters((current) => JSON.stringify(current) === JSON.stringify(next) ? current : next), []);
  const list = useEditaisInfinitos(filters);
  const sentinel = useIntersectionObserver('300px');

  const loadNext = useCallback(() => {
    if (list.hasNextPage && !list.isFetchingNextPage && !list.isFetchNextPageError) void list.fetchNextPage();
  }, [list]);

  // IntersectionObserver cannot trigger a failed next-page request repeatedly.
  useEffect(() => {
    if (sentinel.isIntersecting && list.hasNextPage && !list.isFetchingNextPage && !list.isFetchNextPageError) loadNext();
  }, [list.hasNextPage, list.isFetchingNextPage, list.isFetchNextPageError, loadNext, sentinel.isIntersecting]);

  return <div className="flex min-h-[calc(100svh-var(--header-height))] w-full">
    <main className="min-w-0 flex-1">
      <EditaisFiltros onChange={stableSetFilters} onRefresh={() => void list.refresh()} isRefreshing={list.isRefreshing} />
      <section className="mx-auto w-full max-w-370 space-y-4 p-3 sm:p-6" aria-label="Editais públicos">
        <div className="flex flex-wrap items-center justify-between gap-2 px-2">
          <h1 className="text-lg font-semibold">Editais públicos do PNCP</h1>
          {!list.initialError && <p className="text-sm text-muted-foreground" aria-live="polite">{list.total} {list.total === 1 ? 'edital encontrado' : 'editais encontrados'}</p>}
        </div>

        {list.isPending && <div className="space-y-3" aria-label="Carregando editais">{Array.from({ length: 3 }, (_, index) => <Card key={index} className="h-52 animate-pulse bg-muted/60" />)}</div>}
        {list.initialError && <Alert variant="destructive"><AlertCircle className="text-destructive" /><AlertTitle>Não foi possível carregar os editais</AlertTitle><AlertDescription className="space-y-3">{list.error?.message}{list.requestId && <p className="text-xs">Identificador da solicitação: {list.requestId}</p>}<Button variant="outline" size="sm" onClick={() => void list.refetch()}>Tentar novamente</Button></AlertDescription></Alert>}
        {!list.initialError && !list.isPending && list.items.length === 0 && <Card className="p-8 text-center"><h2 className="font-semibold">Nenhum edital encontrado</h2><p className="mt-2 text-sm text-muted-foreground">Tente outra busca ou limpe os filtros para ampliar os resultados.</p><Button variant="outline" className="mt-4" onClick={() => stableSetFilters(initialFilters)}>Limpar filtros</Button></Card>}
        {list.items.length > 0 && <>
          <div className="space-y-3" aria-live="polite" aria-busy={list.isFetchingNextPage}>
            {list.items.map((edital) => <EditalCard key={edital.id} edital={edital} />)}
          </div>
          <div ref={(node) => sentinel.setTarget(node)} className="flex min-h-16 flex-col items-center justify-center gap-2 py-3" aria-live="polite">
            {list.isFetchingNextPage && <><LoaderCircle className="size-5 animate-spin text-[var(--icon-accent)]" aria-hidden="true" /><span className="text-sm text-muted-foreground">Carregando mais editais…</span></>}
            {list.nextError && <><p className="text-sm text-destructive">Não foi possível carregar mais editais.</p>{list.requestId && <p className="text-xs text-muted-foreground">Solicitação: {list.requestId}</p>}<Button variant="outline" size="sm" onClick={() => void list.fetchNextPage()}>Tentar novamente</Button></>}
            {!list.isFetchingNextPage && list.hasNextPage && !list.nextError && <Button variant="outline" onClick={loadNext}>Carregar mais</Button>}
            {!list.hasNextPage && <p className="text-sm text-muted-foreground">Você chegou ao fim.</p>}
          </div>
        </>}
      </section>
    </main>
  </div>;
}
