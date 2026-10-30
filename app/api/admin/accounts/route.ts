import { z } from 'zod';
import type { NextRequest } from 'next/server';
import { adminProxyError, forwardAsAdmin, requireAdmin } from '@/features/admin/server/admin-proxy.server';

const createAdminAccountSchema = z.object({
  name: z.string().trim().min(3),
  cpf: z.string().trim().min(11),
  email: z.string().trim().email(),
  password: z.string().min(6),
});

/** POST /api/admin/accounts proxies the backend's POST /admin/accounts. */
export async function POST(request: NextRequest) {
  const access = requireAdmin(request);
  if (!('token' in access)) return access;

  const parsed = createAdminAccountSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return adminProxyError(400, 'Informe nome, CPF, e-mail e senha válidos conforme os requisitos.');
  }

  return forwardAsAdmin(request, 'POST', '/admin/accounts', { body: parsed.data });
}
