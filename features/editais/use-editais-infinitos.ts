'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { listarEditais, ListarEditaisError } from './api/listarEditais';
import type { EditaisFiltros } from './types';

const PAGE_SIZE = 20;

export function useEditaisInfinitos(filtros: EditaisFiltros) {
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const refreshController = useRef<AbortController | null>(null);
  const queryKey = useMemo(() => ['editais-publicos', filtros.busca, filtros.ano_publicacao, filtros.ano_compra] as const, [filtros]);
  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => listarEditais({ ...filtros, pagina: pageParam, tamanho_pagina: PAGE_SIZE }, { signal }),
    getNextPageParam: (lastPage) => {
      const { pagina, tamanho_pagina, total } = lastPage.paginacao;
      const totalPaginas = Math.ceil(total / tamanho_pagina);
      return lastPage.dados.length > 0 && pagina < totalPaginas ? pagina + 1 : undefined;
    },
    retry: false,
  });

  useEffect(() => () => refreshController.current?.abort(), []);

  const editar = useMemo(() => {
    const seen = new Set<string>();
    return (query.data?.pages.flatMap((page) => page.dados) ?? []).filter((edital) => {
      if (seen.has(edital.id)) return false;
      seen.add(edital.id);
      return true;
    });
  }, [query.data]);

  const refresh = useCallback(async () => {
    refreshController.current?.abort();
    const controller = new AbortController();
    refreshController.current = controller;
    setRefreshing(true);
    await queryClient.cancelQueries({ queryKey });
    try {
      await queryClient.fetchInfiniteQuery({
        queryKey,
        initialPageParam: 1,
        queryFn: ({ signal }) => {
          const relayAbort = () => controller.abort();
          signal.addEventListener('abort', relayAbort, { once: true });
          return listarEditais({ ...filtros, pagina: 1, tamanho_pagina: PAGE_SIZE }, { signal: controller.signal, forceRefresh: true })
            .finally(() => signal.removeEventListener('abort', relayAbort));
        },
        getNextPageParam: (lastPage) => lastPage.dados.length > 0 && lastPage.paginacao.pagina < Math.ceil(lastPage.paginacao.total / lastPage.paginacao.tamanho_pagina) ? lastPage.paginacao.pagina + 1 : undefined,
        pages: 1,
      });
    } finally {
      if (refreshController.current === controller) refreshController.current = null;
      setRefreshing(false);
    }
  }, [filtros, queryClient, queryKey]);

  const initialError = query.isError && !query.data;
  const nextError = query.isFetchNextPageError;
  const requestId = query.error instanceof ListarEditaisError ? query.error.requestId : null;

  return {
    ...query,
    items: editar,
    total: query.data?.pages[0]?.paginacao.total ?? 0,
    initialError,
    nextError,
    requestId,
    isRefreshing: refreshing,
    refresh,
  };
}
