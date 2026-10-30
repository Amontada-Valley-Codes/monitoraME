import { z } from 'zod';
import type { NextRequest } from 'next/server';
import { adminProxyError, forwardAsAdmin, requireAdmin } from '@/features/admin/server/admin-proxy.server';

const listLeadsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  perPage: z.coerce.number().int().positive().max(100).default(20),
});

/** GET /api/admin/leads proxies the paginated onboarding leads directory. */
export function GET(request: NextRequest) {
  const access = requireAdmin(request);
  if (!('token' in access)) return access;

  const parsed = listLeadsQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return adminProxyError(400, 'Parâmetros de página inválidos.');
  return forwardAsAdmin(request, 'GET', '/admin/leads', { params: { page: String(parsed.data.page), perPage: String(parsed.data.perPage) } });
}
