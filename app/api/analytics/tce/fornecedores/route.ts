import { NextRequest } from 'next/server';
import { proxyAnalyticsGet } from '../_proxy';

export function GET(request: NextRequest) {
  return proxyAnalyticsGet(request, '/pipeline/tce/fornecedores', true);
}
