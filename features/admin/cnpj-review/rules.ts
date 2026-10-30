import type {
  AuditEntry,
  CheckedField,
  CnpjCardReview,
  CompanyAccessState,
  PaymentStatus,
  RevertRevocationPayload,
  RevokeAccessPayload,
  ValidatePayload,
  VerificationStatus,
} from './types';

export class CnpjReviewRuleError extends Error {}

export const REVOCATION_REASON_MIN = 1;
export const REVOCATION_REASON_MAX = 2000;

export const verificationStatusLabel: Record<VerificationStatus, string> = {
  awaiting_review: 'Aguardando revisão',
  validated: 'Aprovada',
  rejected: 'Rejeitada',
  access_revoked: 'Acesso revogado',
};

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  pending: 'Pagamento pendente',
  confirmed: 'Pagamento confirmado',
  failed: 'Pagamento recusado',
  refunded: 'Pagamento estornado',
};

export const accessStateLabel: Record<CompanyAccessState, string> = {
  unknown: 'Acesso conforme assinatura',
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

/** Acesso empresarial é liberado após a aprovação da solicitação de acesso. */

/** Motivo de revogação sugerido a partir dos campos divergentes marcados na conferência. */
export function suggestedRevocationReason(fields: CheckedField[], notes = '') {
  if (!fields.length) return notes.trim();
  const list = fields.map((field) => checkedFieldLabel[field].toLowerCase()).join(', ');
  return [`Divergência no cartão CNPJ: ${list}.`, notes.trim()].filter(Boolean).join(' ');
}

const audit = (review: CnpjCardReview, entry: Omit<AuditEntry, 'id'>): AuditEntry => ({
  id: `${review.id}-a${review.audit_trail.length + 1}`,
  ...entry,
});

/** Aprova a solicitação e ativa a empresa, conforme a transação do backend. */
export function validateCard(review: CnpjCardReview, payload: ValidatePayload, reviewerName: string, at = new Date().toISOString()): CnpjCardReview {
  if (review.verification.status === 'access_revoked') throw new CnpjReviewRuleError('O acesso desta empresa está revogado. Reverta a revogação antes de aprovar novamente.');
  if (review.approval_available === false) throw new CnpjReviewRuleError('A solicitação ainda não está em análise e não pode ser aprovada.');
  if (!review.documents.length) throw new CnpjReviewRuleError('A empresa ainda não enviou o cartão CNPJ.');
  const notes = payload.review_comment.trim() || null;
  if ((notes?.length ?? 0) > 2000) throw new CnpjReviewRuleError('O comentário deve ter no máximo 2000 caracteres.');
  return {
    ...review,
    access: { status: 'active', revoked_at: null },
    verification: { status: 'validated', reviewed_at: at, reviewer_name: reviewerName, notes },
    audit_trail: [
      audit(review, { action: 'verification_validated', actor_name: reviewerName, occurred_at: at, reason: notes }),
      ...review.audit_trail,
    ],
  };
}

/** Revoga por divergência ou fraude, com motivo obrigatório. O pagamento é preservado. */
export function revokeAccess(review: CnpjCardReview, payload: RevokeAccessPayload, reviewerName: string, at = new Date().toISOString()): CnpjCardReview {
  if (review.access.status === 'revoked') throw new CnpjReviewRuleError('O acesso desta empresa já está revogado.');
  if (review.access.status !== 'active') throw new CnpjReviewRuleError('Somente empresas com acesso ativo podem ser suspensas.');
  const reason = payload.reason.trim();
  if (reason.length < REVOCATION_REASON_MIN) throw new CnpjReviewRuleError(`Informe o motivo da revogação (mínimo de ${REVOCATION_REASON_MIN} caracteres).`);
  if (reason.length > REVOCATION_REASON_MAX) throw new CnpjReviewRuleError(`O motivo deve ter no máximo ${REVOCATION_REASON_MAX} caracteres.`);
  return {
    ...review,
    access: { status: 'revoked', revoked_at: at },
    verification: { ...review.verification, status: 'access_revoked', reviewed_at: at, reviewer_name: reviewerName, notes: reason },
    audit_trail: [audit(review, { action: 'access_revoked', actor_name: reviewerName, occurred_at: at, reason }), ...review.audit_trail],
  };
}

/** Reverte a revogação vigente; a justificativa é opcional no backend. */
export function revertRevocation(review: CnpjCardReview, payload: RevertRevocationPayload, reviewerName: string, at = new Date().toISOString()): CnpjCardReview {
  if (review.access.status !== 'revoked') throw new CnpjReviewRuleError('Não há revogação vigente para reverter.');
  const justification = payload.justification.trim() || null;
  if ((justification?.length ?? 0) > 2000) throw new CnpjReviewRuleError('A justificativa deve ter no máximo 2000 caracteres.');
  return {
    ...review,
    access: { status: 'active', revoked_at: null },
    verification: { ...review.verification, status: 'validated' },
    audit_trail: [audit(review, { action: 'revocation_reverted', actor_name: reviewerName, occurred_at: at, reason: justification }), ...review.audit_trail],
  };
}

export function countByVerification(reviews: CnpjCardReview[]): Record<VerificationStatus, number> {
  const counts: Record<VerificationStatus, number> = { awaiting_review: 0, validated: 0, rejected: 0, access_revoked: 0 };
  reviews.forEach((review) => { counts[review.verification.status] += 1; });
  return counts;
}
