/**
 * Revisão das solicitações empresariais conforme o fluxo administrativo:
 * - pagamento: informação da assinatura, sem endpoint nesta consulta;
 * - acesso: liberado pela aprovação da solicitação, revogável pela administração;
 * - verificação: resultado da análise documental que antecede a ativação.
 * Divergências não têm estado próprio no backend: ficam registradas como motivo da revogação.
 */
export type PaymentStatus = 'pending' | 'confirmed' | 'failed' | 'refunded';
export type CompanyAccessState = 'unknown' | 'inactive' | 'active' | 'revoked';
export type VerificationStatus = 'awaiting_review' | 'validated' | 'rejected' | 'access_revoked';
export type CompanySizeCode = 'MEI' | 'ME' | 'EPP' | 'GOV';

/** Campos cadastrais conferidos manualmente contra o cartão CNPJ. */
export type CheckedField = 'cnpj' | 'legal_name' | 'trade_name' | 'company_size' | 'address' | 'registration_status';

export type AuditEntry = {
  id: string;
  action: 'document_submitted' | 'payment_confirmed' | 'access_granted' | 'verification_validated' | 'access_rejected' | 'access_revoked' | 'revocation_reverted';
  actor_name: string;
  occurred_at: string;
  reason?: string | null;
};

export type CnpjCardDocument = { id: string; file_name: string; mime_type: string; size_in_bytes: number; url: string | null };

export type CnpjCardReview = {
  id: string;
  company_id: string;
  company_name: string;
  cnpj: string;
  protocol: string | null;
  trade_name: string | null;
  company_size: CompanySizeCode | null;
  address_label: string | null;
  submitted_at: string | null;
  /** O backend não expõe o pagamento por solicitação; null indica "não informado". */
  payment: { status: PaymentStatus; plan_name: string | null; confirmed_at: string | null } | null;
  access: { status: CompanyAccessState; revoked_at: string | null };
  verification: { status: VerificationStatus; reviewed_at: string | null; reviewer_name: string | null; notes: string | null };
  approval_available?: boolean;
  documents: CnpjCardDocument[];
  audit_trail: AuditEntry[];
};

export type ValidatePayload = { review_comment: string };
export type RevokeAccessPayload = { reason: string };
export type RevertRevocationPayload = { justification: string };
