/**
 * Verificação posterior do cartão CNPJ. Os três eixos são independentes:
 * - pagamento: vem da assinatura e é o que libera o acesso;
 * - acesso: ativo após pagamento confirmado, revogável pela administração;
 * - verificação: conferência documental feita depois, sem bloquear cadastro, checkout ou acesso.
 */
export type PaymentStatus = 'pending' | 'confirmed' | 'failed' | 'refunded';
export type CompanyAccessState = 'inactive' | 'active' | 'revoked';
export type VerificationStatus = 'awaiting_review' | 'validated' | 'divergent' | 'access_revoked';
export type CompanySizeCode = 'MEI' | 'ME' | 'EPP' | 'GOV';

/** Campos cadastrais conferidos manualmente contra o cartão CNPJ. */
export type CheckedField = 'cnpj' | 'legal_name' | 'trade_name' | 'company_size' | 'address' | 'registration_status';

export type AuditEntry = {
  id: string;
  action: 'document_submitted' | 'payment_confirmed' | 'access_granted' | 'verification_validated' | 'verification_divergent' | 'access_revoked';
  actor_name: string;
  occurred_at: string;
  reason?: string | null;
};

export type CnpjCardReview = {
  id: string;
  protocol: string;
  company_id: string;
  company_name: string;
  trade_name: string | null;
  cnpj: string;
  company_size: CompanySizeCode;
  address_label: string;
  municipality_name: string;
  uf: string;
  applicant_name: string;
  applicant_email: string;
  submitted_at: string;
  payment: { status: PaymentStatus; plan_name: string | null; confirmed_at: string | null };
  access: { status: CompanyAccessState; granted_at: string | null; revoked_at: string | null };
  verification: {
    status: VerificationStatus;
    reviewed_at: string | null;
    reviewer_name: string | null;
    notes: string | null;
    divergent_fields: CheckedField[];
  };
  document: { file_name: string; mime_type: string; size_in_bytes: number; uploaded_at: string } | null;
  audit_trail: AuditEntry[];
};

/** Link temporário para consulta restrita do documento. Nunca deve ser armazenado. */
export type CnpjCardDocumentLink = { url: string; expires_at: string; mime_type: string; file_name: string };

export type VerificationPayload = { result: 'validated' | 'divergent'; divergent_fields: CheckedField[]; notes: string };
export type RevokeAccessPayload = { access_request_id: string; reason: string };
