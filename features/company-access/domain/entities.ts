export type CompanyStatus = 'PENDENTE' | 'LIBERADO' | 'SUSPENSO';

export type DocumentSubStatus = 'PENDENTE' | 'ENVIADO' | 'EM_ANALISE' | 'CORRECAO_SOLICITADA';

export interface CompanyDocument {
  id: string;
  name: string;
  required: boolean;
  status: DocumentSubStatus;
  fileUrl?: string;
  rejectionReason?: string;
}

export type CompanySize = 'mei' | 'me' | 'eep' | 'gov';

/** Situações independentes: o pagamento libera o acesso; a verificação do cartão CNPJ é posterior. */
export type PaymentStatus = 'PENDENTE' | 'CONFIRMADO' | 'RECUSADO';
export type CnpjVerificationStatus = 'AGUARDANDO_REVISAO' | 'VALIDADO' | 'DIVERGENTE' | 'ACESSO_REVOGADO';

export interface CompanyAccessRequest {
  cnpj: string;
  legalName: string;
  tradeName?: string;
  companySize?: CompanySize;
  paymentStatus?: PaymentStatus;
  verificationStatus?: CnpjVerificationStatus;
  verificationNote?: string;
  status: CompanyStatus;
  documents: CompanyDocument[];
  protocol: string;
  estimatedAnalysisDays: number;
}
