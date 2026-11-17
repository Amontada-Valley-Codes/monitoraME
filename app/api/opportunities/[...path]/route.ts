import type { NextRequest } from 'next/server';
import { opportunitiesRequest } from '@/features/opportunities/opportunities-routes.server';

type Context = { params: Promise<unknown> };

async function routePath(context: Context) {
  const params = await context.params;
  if (!params || typeof params !== 'object') return [];
  const path = (params as { path?: unknown }).path;
  return Array.isArray(path) && path.every((part): part is string => typeof part === 'string') ? path : [];
}

export async function GET(request: NextRequest, { params }: Context) {
  const path = await routePath({ params });
  return opportunitiesRequest(request, path, 'GET');
}

export async function POST(request: NextRequest, { params }: Context) {
  const path = await routePath({ params });
  return opportunitiesRequest(request, path, 'POST');
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const path = await routePath({ params });
  return opportunitiesRequest(request, path, 'DELETE');
}
