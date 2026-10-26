import type {
  AuditEntry,
  CheckedField,
  CnpjCardReview,
  CompanyAccessState,
  PaymentStatus,
  RevokeAccessPayload,
  VerificationPayload,
  VerificationStatus,
} from './types';

export class CnpjReviewRuleError extends Error {}

export const REVIEW_NOTES_MIN = 10;
export const REVOCATION_REASON_MIN = 10;

export const verificationStatusLabel: Record<VerificationStatus, string> = {
  awaiting_review: 'Aguardando revisão',
  validated: 'Validado',
  divergent: 'Divergente',
  access_revoked: 'Acesso revogado',
};

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  pending: 'Pagamento pendente',
  confirmed: 'Pagamento confirmado',
  failed: 'Pagamento recusado',
  refunded: 'Pagamento estornado',
};

export const accessStateLabel: Record<CompanyAccessState, string> = {
  inactive: 'Acesso não liberado',
  active: 'Acesso liberado',
  revoked: 'Acesso revogado',
};

export const checkedFieldLabel: Record<CheckedField, string> = {
  cnpj: 'CNPJ',
  legal_name: 'Razão social',
  trade_name: 'Nome fantasia',
  company_size: 'Porte',
  address: 'Endereço',
  registration_status: 'Situação cadastral ativa',
};

export const CHECKED_FIELDS = Object.keys(checkedFieldLabel) as CheckedField[];

/** O acesso decorre só do pagamento; a verificação documental nunca o concede nem o bloqueia antes. */
export const accessFromPayment = (payment: PaymentStatus): CompanyAccessState => (payment === 'confirmed' ? 'active' : 'inactive');

const audit = (review: CnpjCardReview, entry: Omit<AuditEntry, 'id'>): AuditEntry => ({
  id: `${review.id}-a${review.audit_trail.length + 1}`,
  ...entry,
});

export function recordVerification(review: CnpjCardReview, payload: VerificationPayload, reviewerName: string, at = new Date().toISOString()): CnpjCardReview {
  if (review.verification.status === 'access_revoked') throw new CnpjReviewRuleError('O acesso desta empresa já foi revogado.');
  if (!review.document) throw new CnpjReviewRuleError('A empresa ainda não enviou o cartão CNPJ.');
  const notes = payload.notes.trim();
  const fields = [...new Set(payload.divergent_fields)];

  if (payload.result === 'validated' && fields.length) {
    throw new CnpjReviewRuleError('Para validar, todos os dados precisam conferir com o cartão CNPJ.');
  }
  if (payload.result === 'divergent') {
    if (!fields.length) throw new CnpjReviewRuleError('Marque ao menos um dado divergente.');
    if (notes.length < REVIEW_NOTES_MIN) throw new CnpjReviewRuleError(`Descreva a divergência (mínimo de ${REVIEW_NOTES_MIN} caracteres).`);
  }

  return {
    ...review,
    verification: { status: payload.result, reviewed_at: at, reviewer_name: reviewerName, notes: notes || null, divergent_fields: payload.result === 'divergent' ? fields : [] },
    audit_trail: [
      audit(review, { action: payload.result === 'validated' ? 'verification_validated' : 'verification_divergent', actor_name: reviewerName, occurred_at: at, reason: notes || null }),
      ...review.audit_trail,
    ],
  };
}

/** Revogação só após divergência registrada. O status do pagamento é preservado. */
export function revokeAccess(review: CnpjCardReview, payload: RevokeAccessPayload, reviewerName: string, at = new Date().toISOString()): CnpjCardReview {
  if (payload.access_request_id !== review.id) throw new CnpjReviewRuleError('Solicitação de acesso inválida para esta empresa.');
  if (review.access.status !== 'active') throw new CnpjReviewRuleError('A empresa não possui acesso ativo para revogar.');
  if (review.verification.status !== 'divergent') throw new CnpjReviewRuleError('Registre a divergência do cartão CNPJ antes de revogar o acesso.');
  const reason = payload.reason.trim();
  if (reason.length < REVOCATION_REASON_MIN) throw new CnpjReviewRuleError(`Informe o motivo da revogação (mínimo de ${REVOCATION_REASON_MIN} caracteres).`);

  return {
    ...review,
    access: { ...review.access, status: 'revoked', revoked_at: at },
    verification: { ...review.verification, status: 'access_revoked' },
    audit_trail: [audit(review, { action: 'access_revoked', actor_name: reviewerName, occurred_at: at, reason }), ...review.audit_trail],
  };
}

export function countByVerification(reviews: CnpjCardReview[]): Record<VerificationStatus, number> {
  const counts: Record<VerificationStatus, number> = { awaiting_review: 0, validated: 0, divergent: 0, access_revoked: 0 };
  reviews.forEach((review) => { counts[review.verification.status] += 1; });
  return counts;
}
