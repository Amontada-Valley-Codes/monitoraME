import { adminDemoFixture } from '../demo-fixture';
import { formatCnpj } from '../rules';
import type { AdminCompany } from '../types';
import type { AuditEntry, CnpjCardReview, CompanySizeCode, PaymentStatus, VerificationStatus } from './types';

/** Dados exclusivamente demonstrativos, derivados das empresas fictícias do painel administrativo. */
const SIZE: Record<AdminCompany['company_size'], CompanySizeCode> = { mei: 'MEI', me: 'ME', epp: 'EPP', other: 'GOV' };

type Seed = {
  company_id: string; protocol: string; submitted_at: string; payment: PaymentStatus; plan?: string;
  verification?: VerificationStatus; reviewer?: string; reviewed_at?: string; notes?: string;
};

function review(seed: Seed): CnpjCardReview {
  const company = (adminDemoFixture.companies as readonly AdminCompany[]).find((item) => item.id === seed.company_id);
  if (!company) throw new Error(`Empresa ${seed.company_id} ausente da fixture administrativa.`);
  const id = `ar-${seed.company_id}`;
  const confirmedAt = seed.payment === 'confirmed' ? new Date(new Date(seed.submitted_at).getTime() + 20 * 60000).toISOString() : null;
  const status = seed.verification ?? 'awaiting_review';
  const trail: Omit<AuditEntry, 'id'>[] = [{ action: 'document_submitted', actor_name: company.trade_name ?? company.legal_name, occurred_at: seed.submitted_at }];
  if (confirmedAt) {
    trail.push({ action: 'payment_confirmed', actor_name: 'Gateway de pagamento', occurred_at: confirmedAt });
  }
  if ((status === 'validated' || status === 'access_revoked') && seed.reviewed_at) {
    trail.push({ action: 'access_granted', actor_name: seed.reviewer ?? 'Equipe MonitoraME', occurred_at: new Date(new Date(seed.reviewed_at).getTime() - 60000).toISOString() });
    trail.push({ action: status === 'validated' ? 'verification_validated' : 'access_revoked', actor_name: seed.reviewer ?? 'Equipe MonitoraME', occurred_at: seed.reviewed_at, reason: seed.notes ?? null });
  }

  return {
    id,
    company_id: company.id,
    company_name: company.legal_name,
    cnpj: formatCnpj(company.cnpj),
    protocol: seed.protocol,
    trade_name: company.trade_name,
    company_size: SIZE[company.company_size],
    address_label: `${company.municipality.name}/${company.municipality.uf}`,
    submitted_at: seed.submitted_at,
    payment: { status: seed.payment, plan_name: seed.plan ?? (seed.payment === 'confirmed' ? 'Essencial' : null), confirmed_at: confirmedAt },
    access: { status: status === 'access_revoked' ? 'revoked' : status === 'validated' ? 'active' : 'inactive', revoked_at: status === 'access_revoked' ? seed.reviewed_at ?? null : null },
    verification: { status, reviewed_at: seed.reviewed_at ?? null, reviewer_name: seed.reviewer ?? null, notes: seed.notes ?? null },
    documents: [{ id: `${id}-doc`, file_name: `cartao-cnpj-${company.cnpj.slice(-6)}.pdf`, mime_type: 'application/pdf', size_in_bytes: 182_000, url: null }],
    audit_trail: trail.reverse().map((entry, index, list) => ({ id: `${id}-a${list.length - index}`, ...entry })),
  };
}

export const cnpjReviewDemoFixture: CnpjCardReview[] = [
  review({ company_id: 'monitora-me-tecnologia', protocol: 'REQ-2026-88A9F', submitted_at: '2026-10-17T09:20:00-03:00', payment: 'confirmed', plan: 'Equipe' }),
  review({ company_id: 'cariri-digital', protocol: 'REQ-2026-91C2D', submitted_at: '2026-10-14T16:05:00-03:00', payment: 'confirmed' }),
  review({ company_id: 'sobral-tech', protocol: 'REQ-2026-52D19', submitted_at: '2026-06-10T13:00:00-03:00', payment: 'confirmed', plan: 'Equipe' }),
  review({ company_id: 'litoral-alimentos', protocol: 'REQ-2026-94A7B', submitted_at: '2026-10-20T14:30:00-03:00', payment: 'pending' }),
  review({ company_id: 'company-demo-nordeste', protocol: 'REQ-2026-61E08', submitted_at: '2026-08-04T10:12:00-03:00', payment: 'confirmed', plan: 'Equipe', verification: 'validated', reviewer: 'Marina Alves', reviewed_at: '2026-08-05T15:40:00-03:00' }),
  review({ company_id: 'maracanau-obras', protocol: 'REQ-2026-40A77', submitted_at: '2026-03-03T10:00:00-03:00', payment: 'confirmed', verification: 'access_revoked', reviewer: 'Rafael Costa', reviewed_at: '2026-10-09T17:05:00-03:00', notes: 'Divergência no cartão CNPJ: cnpj, situação cadastral ativa. Indício de adulteração no número de inscrição.' }),
];
