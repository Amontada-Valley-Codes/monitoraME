import { adminAccessRequestsApi } from '../access-requests/access-requests.service';
import { cnpjReviewDemoFixture } from './demo-fixture';
import { CnpjReviewRuleError, recordVerification, revokeAccess } from './rules';
import type { CnpjCardDocumentLink, CnpjCardReview, RevokeAccessPayload, VerificationPayload, VerificationStatus } from './types';

/**
 * Contratos da verificação posterior.
 * - GET   /admin/access-requests?verification_status=…        (rota existente, filtro novo)
 * - GET   /admin/access-requests/{id}/cnpj-card               (a criar: link temporário e restrito ao documento)
 * - PATCH /admin/access-requests/{id}/verification            (a criar: substitui approve/reject como resultado)
 * - POST  /admin/companies/{companyId}/access/revoke          (a criar: revoga acesso, invalida sessões e audita)
 * Todas as consultas são privadas: sem cache compartilhado.
 */
export interface CnpjReviewRepository {
  listReviews(status?: VerificationStatus): Promise<CnpjCardReview[]>;
  getDocumentLink(review: CnpjCardReview): Promise<CnpjCardDocumentLink | null>;
  recordVerification(review: CnpjCardReview, payload: VerificationPayload): Promise<CnpjCardReview>;
  revokeAccess(review: CnpjCardReview, payload: RevokeAccessPayload): Promise<CnpjCardReview>;
}

const NO_STORE = { 'Cache-Control': 'no-store' };

export const apiCnpjReviewRepository: CnpjReviewRepository = {
  async listReviews(status) {
    const response = await adminAccessRequestsApi.get<CnpjCardReview[]>('/admin/access-requests', {
      params: status ? { verification_status: status } : undefined,
      headers: NO_STORE,
    });
    return response.data;
  },
  async getDocumentLink(review) {
    const response = await adminAccessRequestsApi.get<CnpjCardDocumentLink>(
      `/admin/access-requests/${encodeURIComponent(review.id)}/cnpj-card`,
      { headers: NO_STORE },
    );
    return response.data;
  },
  async recordVerification(review, payload) {
    const response = await adminAccessRequestsApi.patch<CnpjCardReview>(
      `/admin/access-requests/${encodeURIComponent(review.id)}/verification`,
      payload,
    );
    return response.data;
  },
  async revokeAccess(review, payload) {
    const response = await adminAccessRequestsApi.post<CnpjCardReview>(
      `/admin/companies/${encodeURIComponent(review.company_id)}/access/revoke`,
      payload,
    );
    return response.data;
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
    async listReviews(status) {
      await pause();
      return reviews.filter((item) => !status || item.verification.status === status);
    },
    async getDocumentLink() {
      await pause();
      return null;
    },
    async recordVerification(review, payload) {
      await pause();
      return save(recordVerification(current(review.id), payload, reviewerName));
    },
    async revokeAccess(review, payload) {
      await pause();
      return save(revokeAccess(current(review.id), payload, reviewerName));
    },
  };
}
