import { NextRequest } from 'next/server';
import { proxyAnalyticsGet } from '../_proxy';

export async function GET(request: NextRequest) {
  return proxyAnalyticsGet(request, '/analytics/tce/comparisons', true);
}
