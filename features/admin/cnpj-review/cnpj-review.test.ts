import MockAdapter from 'axios-mock-adapter';
import { afterEach, describe, expect, it } from 'vitest';
import { adminAccessRequestsApi } from '../access-requests/access-requests.service';
import { apiCnpjReviewRepository, createDemoCnpjReviewRepository } from './cnpj-review.service';
import { cnpjReviewDemoFixture } from './demo-fixture';
import { CnpjReviewRuleError, accessFromPayment, countByVerification, recordVerification, revokeAccess } from './rules';
import type { CnpjCardReview } from './types';

const byCompany = (companyId: string) =>
  JSON.parse(JSON.stringify(cnpjReviewDemoFixture.find((item) => item.company_id === companyId))) as CnpjCardReview;

describe('acesso e verificação são independentes', () => {
  it('libera acesso apenas pelo pagamento confirmado', () => {
    expect(accessFromPayment('confirmed')).toBe('active');
    expect(accessFromPayment('pending')).toBe('inactive');
    expect(accessFromPayment('failed')).toBe('inactive');
  });

  it('mantém acesso ativo enquanto o cartão aguarda revisão', () => {
    const review = byCompany('monitora-me-tecnologia');
    expect(review).toMatchObject({ payment: { status: 'confirmed' }, access: { status: 'active' }, verification: { status: 'awaiting_review' } });
  });

  it('não concede acesso sem pagamento, mesmo com cartão enviado', () => {
    expect(byCompany('litoral-alimentos')).toMatchObject({ payment: { status: 'pending' }, access: { status: 'inactive' } });
  });
});

describe('verificação documental posterior', () => {
  it('valida quando todos os dados conferem, sem tocar no pagamento', () => {
    const review = byCompany('cariri-digital');
    const validated = recordVerification(review, { result: 'validated', divergent_fields: [], notes: '' }, 'Ana Admin', '2026-10-26T10:00:00-03:00');
    expect(validated.verification).toMatchObject({ status: 'validated', reviewer_name: 'Ana Admin', divergent_fields: [] });
    expect(validated.payment).toEqual(review.payment);
    expect(validated.access).toEqual(review.access);
    expect(validated.audit_trail[0]).toMatchObject({ action: 'verification_validated', actor_name: 'Ana Admin' });
  });

  it('exige campo e descrição para registrar divergência', () => {
    const review = byCompany('cariri-digital');
    expect(() => recordVerification(review, { result: 'divergent', divergent_fields: [], notes: 'Razão social diferente.' }, 'Ana')).toThrow(/ao menos um/);
    expect(() => recordVerification(review, { result: 'divergent', divergent_fields: ['cnpj'], notes: 'curto' }, 'Ana')).toThrow(/Descreva/);
    expect(() => recordVerification(review, { result: 'validated', divergent_fields: ['cnpj'], notes: '' }, 'Ana')).toThrow(/todos os dados/);
  });
});

describe('revogação de acesso', () => {
  it('só revoga após divergência registrada e com motivo', () => {
    const awaiting = byCompany('cariri-digital');
    expect(() => revokeAccess(awaiting, { access_request_id: awaiting.id, reason: 'Documento não pertence à empresa.' }, 'Ana')).toThrow(/Registre a divergência/);
    const divergent = byCompany('sobral-tech');
    expect(() => revokeAccess(divergent, { access_request_id: divergent.id, reason: 'curto' }, 'Ana')).toThrow(CnpjReviewRuleError);
  });

  it('revoga o acesso, preserva o pagamento e registra a auditoria', () => {
    const review = byCompany('sobral-tech');
    const revoked = revokeAccess(review, { access_request_id: review.id, reason: 'Cartão pertence a outra empresa do grupo.' }, 'Ana Admin', '2026-10-26T11:00:00-03:00');
    expect(revoked.access).toMatchObject({ status: 'revoked', revoked_at: '2026-10-26T11:00:00-03:00' });
    expect(revoked.verification.status).toBe('access_revoked');
    expect(revoked.payment).toEqual(review.payment);
    expect(revoked.audit_trail[0]).toMatchObject({ action: 'access_revoked', actor_name: 'Ana Admin', reason: 'Cartão pertence a outra empresa do grupo.' });
    expect(() => recordVerification(revoked, { result: 'validated', divergent_fields: [], notes: '' }, 'Ana')).toThrow(/revogado/);
  });

  it('atualiza a contagem da fila na demonstração', async () => {
    const repository = createDemoCnpjReviewRepository('Ana Admin', 0);
    const [review] = await repository.listReviews('divergent');
    await repository.revokeAccess(review, { access_request_id: review.id, reason: 'Divergência confirmada com a Receita.' });
    expect(countByVerification(await repository.listReviews())).toMatchObject({ divergent: 0, access_revoked: 2 });
  });
});

describe('contratos da API', () => {
  const mock = new MockAdapter(adminAccessRequestsApi);
  afterEach(() => mock.reset());
  const review = byCompany('sobral-tech');

  it('lista a fila sem cache, filtrando pela situação da verificação', async () => {
    mock.onGet('/admin/access-requests').reply(200, [review]);
    await apiCnpjReviewRepository.listReviews('divergent');
    expect(mock.history.get[0].params).toEqual({ verification_status: 'divergent' });
    expect(mock.history.get[0].headers?.['Cache-Control']).toBe('no-store');
  });

  it('consulta o cartão por link temporário e restrito', async () => {
    mock.onGet(`/admin/access-requests/${review.id}/cnpj-card`).reply(200, { url: 'https://files.example/temp', expires_at: '2026-10-26T11:05:00-03:00', mime_type: 'application/pdf', file_name: 'cartao.pdf' });
    await expect(apiCnpjReviewRepository.getDocumentLink(review)).resolves.toMatchObject({ url: 'https://files.example/temp' });
  });

  it('registra a verificação e revoga pelo identificador da empresa', async () => {
    mock.onPatch(`/admin/access-requests/${review.id}/verification`).reply(200, review);
    mock.onPost(`/admin/companies/${review.company_id}/access/revoke`).reply(200, review);
    await apiCnpjReviewRepository.recordVerification(review, { result: 'divergent', divergent_fields: ['legal_name'], notes: 'Razão social diferente.' });
    await apiCnpjReviewRepository.revokeAccess(review, { access_request_id: review.id, reason: 'Razão social diferente.' });
    expect(JSON.parse(mock.history.patch[0].data)).toEqual({ result: 'divergent', divergent_fields: ['legal_name'], notes: 'Razão social diferente.' });
    expect(JSON.parse(mock.history.post[0].data)).toEqual({ access_request_id: review.id, reason: 'Razão social diferente.' });
  });
});
