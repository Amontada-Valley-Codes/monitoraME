import type { NextRequest } from 'next/server';
import { adminProxyError, forwardAsAdmin, isUuid, requireAdmin } from '../server/admin-proxy.server';
import { REVOCATION_REASON_MIN } from './rules';

const readJson = async (request: NextRequest) => (await request.json().catch(() => null)) as Record<string, unknown> | null;
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** Primeiro a permissão, depois o identificador da rota. */
function guard(request: NextRequest, id: string) {
  const auth = requireAdmin(request);
  if ('token' in auth) return isUuid(id) ? null : adminProxyError(400, 'Identificador inválido.');
  return auth;
}

export const cnpjReviewHandlers = {
  /** GET /admin/access-requests?status=pending|completed&page&perPage */
  list(request: NextRequest) {
    const query = request.nextUrl.searchParams;
    const status = query.get('status');
    if (status !== 'pending' && status !== 'completed') return adminProxyError(400, 'Informe status=pending ou status=completed.');
    const page = Math.max(1, Number(query.get('page')) || 1);
    const perPage = Math.min(100, Math.max(1, Number(query.get('perPage')) || 100));
    return forwardAsAdmin(request, 'GET', '/admin/access-requests', { params: { status, page: String(page), perPage: String(perPage) } });
  },

  /** PATCH /admin/access-requests/:id/approve — registra o cartão como validado. Não libera nem bloqueia acesso. */
  async validate(request: NextRequest, id: string) {
    const blocked = guard(request, id);
    if (blocked) return blocked;
    const reviewComment = text((await readJson(request))?.reviewComment);
    if (reviewComment.length > 2000) return adminProxyError(422, 'O comentário deve ter no máximo 2000 caracteres.');
    return forwardAsAdmin(request, 'PATCH', `/admin/access-requests/${encodeURIComponent(id)}/approve`, { body: reviewComment ? { reviewComment } : {} });
  },

  /** GET /admin/companies/:companyId/access-revocations — histórico, mais recente primeiro. */
  history(request: NextRequest, companyId: string) {
    return guard(request, companyId) ?? forwardAsAdmin(request, 'GET', `/admin/companies/${encodeURIComponent(companyId)}/access-revocations`);
  },

  /** POST /admin/companies/:companyId/access-revocations — revogação com motivo obrigatório. */
  async revoke(request: NextRequest, companyId: string) {
    const blocked = guard(request, companyId);
    if (blocked) return blocked;
    const reason = text((await readJson(request))?.reason);
    if (reason.length < REVOCATION_REASON_MIN || reason.length > 2000) return adminProxyError(422, `Informe o motivo da revogação com até 2000 caracteres.`);
    return forwardAsAdmin(request, 'POST', `/admin/companies/${encodeURIComponent(companyId)}/access-revocations`, { body: { reason } });
  },

  /** POST /admin/companies/:companyId/access-revocations/revert — justificativa opcional. */
  async revert(request: NextRequest, companyId: string) {
    const blocked = guard(request, companyId);
    if (blocked) return blocked;
    const justification = text((await readJson(request))?.justification);
    if (justification.length > 2000) return adminProxyError(422, 'A justificativa deve ter no máximo 2000 caracteres.');
    return forwardAsAdmin(request, 'POST', `/admin/companies/${encodeURIComponent(companyId)}/access-revocations/revert`, { body: justification ? { justification } : {} });
  },
};
