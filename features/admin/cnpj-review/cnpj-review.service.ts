import { formatCnpj } from '../rules';
import { cnpjReviewDemoFixture } from './demo-fixture';
import { CnpjReviewRuleError, revertRevocation, revokeAccess, validateCard } from './rules';
import type { AuditEntry, CnpjCardDocument, CnpjCardReview, RevertRevocationPayload, RevokeAccessPayload, ValidatePayload } from './types';

/** Formatos do backend (ver docs/backend-mapping: /admin/access-requests e /admin/companies/:id/access-revocations). */
type ApiDocument = { id: string; fileName: string; mimeType: string; size: number; url?: string | null };
export type ApiAccessRequest = {
  id: string;
  status: string;
  company: { id: string; legalName: string; cnpj: string; tradeName?: string | null; companySize?: string | null };
  documents?: ApiDocument[] | Record<string, ApiDocument>;
  reviewComment?: string | null;
  reviewedAt?: string | null;
  createdAt?: string | null;
};
export type ApiRevocation = {
  id: string;
  reason: string;
  revokedAt: string;
  active: boolean;
  reversedAt: string | null;
  reversalJustification: string | null;
};
type Page<T> = { data: T[]; meta: { page: number; perPage: number; total: number; totalPages: number } };

export interface CnpjReviewRepository {
  listReviews(): Promise<CnpjCardReview[]>;
  validate(review: CnpjCardReview, payload: ValidatePayload): Promise<CnpjCardReview>;
  revoke(review: CnpjCardReview, payload: RevokeAccessPayload): Promise<CnpjCardReview>;
  revert(review: CnpjCardReview, payload: RevertRevocationPayload): Promise<CnpjCardReview>;
}

export class CnpjReviewApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const SIZES = new Set(['MEI', 'ME', 'EPP', 'GOV']);
const ADMIN_NAME = 'Administração MonitoraME';

const documentsOf = (documents: ApiAccessRequest['documents']): CnpjCardDocument[] =>
  (Array.isArray(documents) ? documents : Object.values(documents ?? {})).filter((doc): doc is ApiDocument => Boolean(doc && typeof doc === 'object')).map((doc) => ({
    id: doc.id, file_name: doc.fileName, mime_type: doc.mimeType, size_in_bytes: doc.size, url: doc.url ?? null,
  }));

/** Converte a solicitação e o histórico de revogações no modelo da tela. O backend não expõe o pagamento aqui. */
export function mapAccessRequest(item: ApiAccessRequest, revocations: ApiRevocation[]): CnpjCardReview {
  const active = revocations.find((revocation) => revocation.active);
  const validated = item.status === 'APPROVED';
  const rejected = item.status === 'REJECTED';
  const companyName = item.company.legalName;
  const trail: Omit<AuditEntry, 'id'>[] = [];
  if (item.createdAt) trail.push({ action: 'document_submitted', actor_name: companyName, occurred_at: item.createdAt });
  if ((validated || rejected) && item.reviewedAt) trail.push({ action: validated ? 'verification_validated' : 'access_rejected', actor_name: ADMIN_NAME, occurred_at: item.reviewedAt, reason: item.reviewComment ?? null });
  [...revocations].reverse().forEach((revocation) => {
    trail.push({ action: 'access_revoked', actor_name: ADMIN_NAME, occurred_at: revocation.revokedAt, reason: revocation.reason });
    if (revocation.reversedAt) trail.push({ action: 'revocation_reverted', actor_name: ADMIN_NAME, occurred_at: revocation.reversedAt, reason: revocation.reversalJustification });
  });
  trail.sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));

  return {
    id: item.id,
    company_id: item.company.id,
    company_name: companyName,
    cnpj: formatCnpj(item.company.cnpj),
    protocol: null,
    trade_name: item.company.tradeName ?? null,
    company_size: item.company.companySize && SIZES.has(item.company.companySize) ? (item.company.companySize as CnpjCardReview['company_size']) : null,
    address_label: null,
    submitted_at: item.createdAt ?? null,
    payment: null,
    access: active ? { status: 'revoked', revoked_at: active.revokedAt } : { status: validated ? 'active' : 'inactive', revoked_at: null },
    verification: active
      ? { status: 'access_revoked', reviewed_at: active.revokedAt, reviewer_name: ADMIN_NAME, notes: active.reason }
      : { status: validated ? 'validated' : rejected ? 'rejected' : 'awaiting_review', reviewed_at: item.reviewedAt ?? null, reviewer_name: validated || rejected ? ADMIN_NAME : null, notes: item.reviewComment ?? null },
    approval_available: item.status === 'UNDER_REVIEW',
    documents: documentsOf(item.documents),
    audit_trail: trail.map((entry, index) => ({ id: `${item.id}-a${trail.length - index}`, ...entry })),
  };
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/admin${path}`, {
    ...init,
    cache: 'no-store',
    credentials: 'same-origin',
    headers: init.body ? { 'Content-Type': 'application/json' } : undefined,
  }).catch(() => null);
  if (!response) throw new CnpjReviewApiError(0, 'Sem conexão. Verifique a internet e tente novamente.');
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new CnpjReviewApiError(response.status, typeof data?.message === 'string' ? data.message : 'Não foi possível concluir a operação.');
  return data as T;
}

const revocationsPath = (companyId: string) => `/companies/${encodeURIComponent(companyId)}/access-revocations`;

export const apiCnpjReviewRepository: CnpjReviewRepository = {
  async listReviews() {
    const listAll = async (status: 'pending' | 'completed') => {
      const items: ApiAccessRequest[] = [];
      let page = 1;
      let totalPages = 1;
      do {
        const result = await call<Page<ApiAccessRequest>>(`/access-requests?status=${status}&page=${page}&perPage=100`);
        items.push(...result.data);
        totalPages = result.meta.totalPages;
        page += 1;
      } while (page <= totalPages);
      return items;
    };
    const [pending, completed] = await Promise.all([listAll('pending'), listAll('completed')]);
    const items = [...pending, ...completed];
    const companyIds = [...new Set(items.map((item) => item.company.id))];
    const histories = new Map(await Promise.all(companyIds.map(async (id) => [id, await call<ApiRevocation[]>(revocationsPath(id))] as const)));
    return items.map((item) => mapAccessRequest(item, histories.get(item.company.id) ?? []));
  },
  async validate(review, payload) {
    const result = await call<{ reviewedAt?: string }>(`/access-requests/${encodeURIComponent(review.id)}/approve`, {
      method: 'PATCH',
      body: JSON.stringify({ reviewComment: payload.review_comment }),
    });
    return validateCard(review, payload, ADMIN_NAME, result.reviewedAt);
  },
  async revoke(review, payload) {
    const result = await call<ApiRevocation>(revocationsPath(review.company_id), { method: 'POST', body: JSON.stringify({ reason: payload.reason }) });
    return revokeAccess(review, payload, ADMIN_NAME, result.revokedAt);
  },
  async revert(review, payload) {
    const result = await call<ApiRevocation>(`${revocationsPath(review.company_id)}/revert`, { method: 'POST', body: JSON.stringify({ justification: payload.justification }) });
    return revertRevocation(review, payload, ADMIN_NAME, result.reversedAt ?? undefined);
  },
};

/** Repositório local da demonstração: aplica as mesmas regras sem chamar a API. */
export function createDemoCnpjReviewRepository(reviewerName: string, latency = 350): CnpjReviewRepository {
  let reviews = JSON.parse(JSON.stringify(cnpjReviewDemoFixture)) as CnpjCardReview[];
  const pause = () => new Promise((resolve) => setTimeout(resolve, latency));
  const current = (id: string) => {
    const found = reviews.find((item) => item.id === id);
    if (!found) throw new CnpjReviewRuleError('Solicitação não encontrada.');
    return found;
  };
  const save = (updated: CnpjCardReview) => {
    reviews = reviews.map((item) => (item.id === updated.id ? updated : item));
    return updated;
  };

  return {
    async listReviews() { await pause(); return JSON.parse(JSON.stringify(reviews)); },
    async validate(review, payload) { await pause(); return save(validateCard(current(review.id), payload, reviewerName)); },
    async revoke(review, payload) { await pause(); return save(revokeAccess(current(review.id), payload, reviewerName)); },
    async revert(review, payload) { await pause(); return save(revertRevocation(current(review.id), payload, reviewerName)); },
  };
}
