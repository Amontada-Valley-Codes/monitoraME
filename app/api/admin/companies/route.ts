import { z } from 'zod';
import type { NextRequest } from 'next/server';
import { adminProxyError, forwardAsAdmin, requireAdmin } from '@/features/admin/server/admin-proxy.server';

const listCompaniesQuerySchema = z.object({
  subscription: z.enum(['active', 'none', 'all']).default('all'),
  page: z.coerce.number().int().positive().default(1),
  perPage: z.coerce.number().int().positive().max(100).default(20),
});

/** GET /api/admin/companies proxies the paginated company directory. */
export function GET(request: NextRequest) {
  const access = requireAdmin(request);
  if (!('token' in access)) return access;

  const parsed = listCompaniesQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return adminProxyError(400, 'Filtros ou parâmetros de página inválidos.');
  const { subscription, page, perPage } = parsed.data;
  return forwardAsAdmin(request, 'GET', '/admin/companies', { params: { subscription, page: String(page), perPage: String(perPage) } });
}
