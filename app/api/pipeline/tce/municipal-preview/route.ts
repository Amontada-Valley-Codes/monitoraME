import { NextRequest, NextResponse } from 'next/server';

import { getTceMunicipality } from '@/features/analytics/pipeline/municipalities';
import { MunicipalPreviewResponseError } from '@/features/landing/municipal-preview/model';
import { getMunicipalPreview } from '@/features/landing/municipal-preview/service';
import { PipelineApiError } from '@/lib/http/pipeline-api';

/** Public, unauthenticated preview for the landing page (no subscriber data). */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('codigo_municipio') ?? '';
  if (!/^\d{3}$/.test(code) || !getTceMunicipality(code)) {
    return NextResponse.json(
      { error: { code: 'VALIDATION', message: 'Selecione um município válido do Ceará.' } },
      { status: 400 },
    );
  }

  try {
    const preview = await getMunicipalPreview(code);
    return NextResponse.json({ preview });
  } catch (error) {
    if (error instanceof MunicipalPreviewResponseError) {
      return NextResponse.json({ error: { code: 'INVALID_RESPONSE', message: error.message } }, { status: 502 });
    }
    if (error instanceof PipelineApiError) {
      const timeout = error.kind === 'timeout';
      return NextResponse.json(
        {
          error: {
            code: timeout ? 'TIMEOUT' : 'UNAVAILABLE',
            message: 'Os dados deste município estão temporariamente indisponíveis.',
          },
        },
        { status: timeout ? 504 : 503 },
      );
    }
    return NextResponse.json(
      { error: { code: 'UNKNOWN', message: 'Não foi possível carregar os dados solicitados.' } },
      { status: 500 },
    );
  }
}
