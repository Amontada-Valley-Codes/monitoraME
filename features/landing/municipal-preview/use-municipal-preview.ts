'use client';

import { useCallback, useEffect, useState } from 'react';

import type { MunicipalPreview } from './model';

export const MUNICIPAL_PREVIEW_BFF_PATH = '/api/pipeline/tce/municipal-preview';

type SettledState =
  | { status: 'ready'; preview: MunicipalPreview }
  | { status: 'empty' }
  | { status: 'error'; message: string };

export type MunicipalPreviewState = { status: 'idle' } | { status: 'loading' } | SettledState;

type PreviewBody = { preview?: MunicipalPreview | null; error?: { message?: string } };

/**
 * Loads the public preview for one municipality. Loading is derived from the
 * request key, so the effect only sets state from the fetch callbacks.
 */
export function useMunicipalPreview(municipalityCode: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<{ key: string; state: SettledState } | null>(null);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const requestKey = municipalityCode ? `${municipalityCode}:${attempt}` : null;

  useEffect(() => {
    if (!municipalityCode || !requestKey) return;
    const controller = new AbortController();
    const settle = (state: SettledState) => setSettled({ key: requestKey, state });

    fetch(`${MUNICIPAL_PREVIEW_BFF_PATH}?codigo_municipio=${encodeURIComponent(municipalityCode)}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json().catch(() => ({})) as PreviewBody;
        if (!response.ok) {
          settle({ status: 'error', message: body.error?.message ?? 'Não foi possível carregar os dados do município.' });
          return;
        }
        settle(body.preview ? { status: 'ready', preview: body.preview } : { status: 'empty' });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        settle({ status: 'error', message: 'Sem conexão com o serviço. Tente novamente.' });
      });
    return () => controller.abort();
  }, [municipalityCode, requestKey]);

  const state: MunicipalPreviewState = !requestKey
    ? { status: 'idle' }
    : settled?.key === requestKey
      ? settled.state
      : { status: 'loading' };

  return { state, retry };
}
