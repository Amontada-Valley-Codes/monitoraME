'use client';

import { useEffect, useState } from 'react';
import { AdminDirectoryApiError, listAdminDirectory } from './directory-api';
import type { AdminDirectoryPage, AdminDirectoryResource, AdminDirectorySubscription } from './types';

type State<T> = { status: 'loading' } | { status: 'error'; key: string; message: string } | { status: 'ready'; key: string; result: AdminDirectoryPage<T> };

export function useAdminDirectory<T>(resource: AdminDirectoryResource, page: number, perPage: number, subscription: AdminDirectorySubscription = 'all', enabled = true) {
  const [state, setState] = useState<State<T>>({ status: 'loading' });
  const [revision, setRevision] = useState(0);
  const key = `${resource}:${page}:${perPage}:${subscription}`;

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    void listAdminDirectory<T>(resource, { page, perPage, subscription }, controller.signal)
      .then((result) => setState({ status: 'ready', key, result }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setState({ status: 'error', key, message: error instanceof AdminDirectoryApiError ? error.message : 'Não foi possível carregar a lista.' });
      });
    return () => controller.abort();
  }, [enabled, key, page, perPage, resource, revision, subscription]);

  const visibleState = !enabled || state.status === 'loading' || state.key === key ? state : { status: 'loading' as const };
  return { state: visibleState, reload: () => { setState({ status: 'loading' }); setRevision((value) => value + 1); } };
}
