import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { PIPELINE_CACHE_SECONDS, PIPELINE_OVERVIEW_TAG, overviewCacheTag } from '@/features/analytics/pipeline/cache';
import { pipelineApi } from '@/lib/http/pipeline-api';

import { previewPeriods, toMunicipalPreview, type MunicipalPreview } from './model';

export const MUNICIPAL_PREVIEW_PIPELINE_PATH = '/pipeline/tce/overview/municipal';

async function readPeriodPreview(
  municipalityCode: string,
  year: number,
  data_inicial: string,
  data_final: string,
  partial: boolean,
): Promise<MunicipalPreview | null> {
  'use cache';

  const response = await pipelineApi.get<unknown>(MUNICIPAL_PREVIEW_PIPELINE_PATH, {
    params: { data_inicial, data_final, codigo_municipio_tce: municipalityCode },
  });
  const preview = toMunicipalPreview(response.data, { year, data_inicial, data_final, partial }, municipalityCode);
  const revalidate = preview === null
    ? PIPELINE_CACHE_SECONDS.partial
    : partial
      ? PIPELINE_CACHE_SECONDS.current
      : PIPELINE_CACHE_SECONDS.closed;

  cacheLife({ revalidate, expire: revalidate * 2 });
  // Same tags as the overview, so the existing revalidation endpoint also
  // refreshes the landing preview after a pipeline load.
  cacheTag(PIPELINE_OVERVIEW_TAG, overviewCacheTag({ data_inicial, data_final, codigo_municipio: municipalityCode }));
  return preview;
}

/**
 * Tries the current (partial) year first and falls back to the previous
 * closed year when the current one has no published payments or fails.
 * Errors are not cached: they are thrown before the cached function returns.
 */
export async function getMunicipalPreview(municipalityCode: string, now = new Date()): Promise<MunicipalPreview | null> {
  const [current, previous] = previewPeriods(now);
  let currentError: unknown = null;
  try {
    const preview = await readPeriodPreview(municipalityCode, current.year, current.data_inicial, current.data_final, current.partial);
    if (preview) return preview;
  } catch (error) {
    currentError = error;
  }

  const fallback = await readPeriodPreview(municipalityCode, previous.year, previous.data_inicial, previous.data_final, 
    previous.partial);
  if (fallback) return { ...fallback, fallback_from_year: current.year };
  if (currentError) throw currentError;
  return null;
}
