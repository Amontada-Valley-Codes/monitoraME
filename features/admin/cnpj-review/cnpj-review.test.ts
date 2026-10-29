import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import { cnpjReviewHandlers } from './cnpj-review-routes.server';
import { createDemoCnpjReviewRepository, mapAccessRequest, type ApiAccessRequest, type ApiRevocation } from './cnpj-review.service';
import { cnpjReviewDemoFixture } from './demo-fixture';
import { CnpjReviewRuleError, accessFromPayment, countByVerification, revertRevocation, revokeAccess, suggestedRevocationReason, validateCard } from './rules';
import type { CnpjCardReview } from './types';

const byCompany = (companyId: string) =>
  JSON.parse(JSON.stringify(cnpjReviewDemoFixture.find((item) => item.company_id === companyId))) as CnpjCardReview;

/** Exemplos do contrato do backend (GET /admin/access-requests e /admin/companies/:id/access-revocations). */
const COMPANY_ID = 'b2f94ec2-c7d1-4d19-964a-d95f4fb0a3b1';
const REQUEST_ID = '6d102e14-41d6-4779-aa90-c52ed678c10e';
const apiRequest: ApiAccessRequest = {
  id: REQUEST_ID,
  status: 'UNDER_REVIEW',
  company: { id: COMPANY_ID, name: 'EMPRESA EXEMPLO LTDA', cnpj: '40950838000160' },
  documents: { simplifiedBoardCertificate: { id: 'e4fd98a5-83c6-43c4-93c1-4be6359cf450', fileName: 'certidao.pdf', mimeType: 'application/pdf', size: 124000, url: 'https://files.example.com/certidao.pdf' } },
};
const activeRevocation: ApiRevocation = { id: 'r1', reason: 'Acesso suspenso para análise administrativa.', revokedAt: '2026-10-27T12:00:00.000Z', active: true, reversedAt: null, reversalJustification: null };

describe('acesso e verificação são independentes', () => {
  it('libera acesso apenas pelo pagamento confirmado', () => {
    expect(accessFromPayment('confirmed')).toBe('active');
    expect(accessFromPayment('pending')).toBe('inactive');
  });

  it('mantém o acesso enquanto o cartão aguarda revisão e não concede acesso sem pagamento', () => {
    expect(byCompany('monitora-me-tecnologia')).toMatchObject({ payment: { status: 'confirmed' }, access: { status: 'active' }, verification: { status: 'awaiting_review' } });
    expect(byCompany('litoral-alimentos')).toMatchObject({ payment: { status: 'pending' }, access: { status: 'inactive' } });
  });
});

describe('verificação posterior e revogação', () => {
  it('valida sem alterar pagamento nem acesso', () => {
    const review = byCompany('cariri-digital');
    const validated = validateCard(review, { review_comment: 'Cartão confere.' }, 'Ana Admin', '2026-10-27T10:00:00.000Z');
    expect(validated.verification).toMatchObject({ status: 'validated', reviewer_name: 'Ana Admin', notes: 'Cartão confere.' });
    expect(validated.payment).toEqual(review.payment);
    expect(validated.access).toEqual(review.access);
  });

  it('monta o motivo da revogação a partir dos campos divergentes', () => {
    expect(suggestedRevocationReason(['legal_name', 'cnpj'], 'Cartão de outra empresa.')).toBe('Divergência no cartão CNPJ: razão social, cnpj. Cartão de outra empresa.');
    expect(suggestedRevocationReason([], '')).toBe('');
  });

  it('revoga com motivo obrigatório, preserva o pagamento e permite reverter', () => {
    const review = byCompany('sobral-tech');
    expect(() => revokeAccess(review, { reason: 'curto' }, 'Ana')).toThrow(CnpjReviewRuleError);
    const revoked = revokeAccess(review, { reason: 'Divergência no cartão CNPJ: razão social.' }, 'Ana Admin', '2026-10-27T11:00:00.000Z');
    expect(revoked).toMatchObject({ access: { status: 'revoked' }, verification: { status: 'access_revoked' }, payment: review.payment });
    expect(revoked.audit_trail[0]).toMatchObject({ action: 'access_revoked', reason: 'Divergência no cartão CNPJ: razão social.' });
    expect(() => validateCard(revoked, { review_comment: '' }, 'Ana')).toThrow(/Reverta/);
    const reverted = revertRevocation(revoked, { justification: 'Cartão atualizado enviado.' }, 'Ana Admin');
    expect(reverted).toMatchObject({ access: { status: 'active' }, verification: { status: 'awaiting_review' } });
    expect(reverted.audit_trail[0]).toMatchObject({ action: 'revocation_reverted' });
  });

  it('atualiza a contagem da fila na demonstração', async () => {
    const repository = createDemoCnpjReviewRepository('Ana Admin', 0);
    const [review] = (await repository.listReviews()).filter((item) => item.verification.status === 'awaiting_review');
    await repository.revoke(review, { reason: 'Divergência confirmada com a Receita.' });
    expect(countByVerification(await repository.listReviews())).toMatchObject({ access_revoked: 2 });
  });
});

describe('contrato do backend', () => {
  it('converte a solicitação com documentos em objeto e sem revogação', () => {
    const review = mapAccessRequest(apiRequest, []);
    expect(review).toMatchObject({ id: REQUEST_ID, company_id: COMPANY_ID, cnpj: '40.950.838/0001-60', payment: null, access: { status: 'unknown' }, verification: { status: 'awaiting_review' } });
    expect(review.documents).toEqual([{ id: 'e4fd98a5-83c6-43c4-93c1-4be6359cf450', file_name: 'certidao.pdf', mime_type: 'application/pdf', size_in_bytes: 124000, url: 'https://files.example.com/certidao.pdf' }]);
  });

  it('reflete revogação vigente, validação e histórico', () => {
    const revoked = mapAccessRequest({ ...apiRequest, documents: [] }, [activeRevocation]);
    expect(revoked).toMatchObject({ access: { status: 'revoked', revoked_at: '2026-10-27T12:00:00.000Z' }, verification: { status: 'access_revoked', notes: activeRevocation.reason } });
    const reversed = { ...activeRevocation, active: false, reversedAt: '2026-10-27T12:10:00.000Z', reversalJustification: 'Revisão concluída.' };
    const approved = mapAccessRequest({ ...apiRequest, status: 'APPROVED', reviewComment: 'Documentação conferida.', reviewedAt: '2026-10-27T13:00:00.000Z' }, [reversed]);
    expect(approved.verification).toMatchObject({ status: 'validated', notes: 'Documentação conferida.' });
    expect(approved.audit_trail.map((entry) => entry.action)).toEqual(['verification_validated', 'revocation_reverted', 'access_revoked']);
  });
});

describe('rotas internas', () => {
  const BACKEND = 'http://localhost:3333';
  const mock = new MockAdapter(axios);
  afterEach(() => mock.reset());
  const token = (role: string) => `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.y`;
  const request = (url: string, method: string, body?: unknown, role = 'ADMIN') =>
    new NextRequest(`http://localhost${url}`, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: { cookie: role ? `access_token=${token(role)}` : '', 'content-type': 'application/json' } });

  it('lista por situação com paginação e o token da sessão', async () => {
    mock.onGet(`${BACKEND}/admin/access-requests`).reply(200, { data: [apiRequest], meta: { page: 1, perPage: 100, total: 1 } });
    const response = await cnpjReviewHandlers.list(request('/api/admin/access-requests?status=pending', 'GET'));
    expect(response.status).toBe(200);
    expect(mock.history.get[0].params).toEqual({ status: 'pending', page: '1', perPage: '100' });
    expect(mock.history.get[0].headers?.Authorization).toBe(`Bearer ${token('ADMIN')}`);
  });

  it('valida, revoga e reverte com os corpos do contrato', async () => {
    mock.onPatch(`${BACKEND}/admin/access-requests/${REQUEST_ID}/approve`).reply(200, { id: REQUEST_ID, status: 'APPROVED' });
    mock.onPost(`${BACKEND}/admin/companies/${COMPANY_ID}/access-revocations`).reply(201, activeRevocation);
    mock.onPost(`${BACKEND}/admin/companies/${COMPANY_ID}/access-revocations/revert`).reply(200, { ...activeRevocation, active: false });
    await cnpjReviewHandlers.validate(request('/x', 'PATCH', { reviewComment: 'Documentação conferida.' }), REQUEST_ID);
    expect((await cnpjReviewHandlers.revoke(request('/x', 'POST', { reason: 'Acesso suspenso para análise.' }), COMPANY_ID)).status).toBe(201);
    await cnpjReviewHandlers.revert(request('/x', 'POST', { justification: '' }), COMPANY_ID);
    expect(JSON.parse(mock.history.patch[0].data)).toEqual({ reviewComment: 'Documentação conferida.' });
    expect(JSON.parse(mock.history.post[0].data)).toEqual({ reason: 'Acesso suspenso para análise.' });
    expect(JSON.parse(mock.history.post[1].data)).toEqual({});
  });

  it('bloqueia quem não é admin e valida antes de chamar o backend', async () => {
    expect((await cnpjReviewHandlers.list(request('/api/admin/access-requests?status=pending', 'GET', undefined, 'MONITOR'))).status).toBe(403);
    expect((await cnpjReviewHandlers.list(request('/api/admin/access-requests?status=pending', 'GET', undefined, ''))).status).toBe(401);
    expect((await cnpjReviewHandlers.list(request('/api/admin/access-requests?status=x', 'GET'))).status).toBe(400);
    expect((await cnpjReviewHandlers.revoke(request('/x', 'POST', { reason: 'curto' }), COMPANY_ID)).status).toBe(422);
    expect((await cnpjReviewHandlers.revoke(request('/x', 'POST', { reason: 'Motivo suficiente.' }), 'abc')).status).toBe(400);
    expect(mock.history.get.length + mock.history.post.length).toBe(0);
  });

  it('repassa a mensagem do backend em conflitos', async () => {
    mock.onPost(`${BACKEND}/admin/companies/${COMPANY_ID}/access-revocations`).reply(409, { statusCode: 409, error: 'Conflict', message: 'Empresa já possui revogação ativa.' });
    const response = await cnpjReviewHandlers.revoke(request('/x', 'POST', { reason: 'Motivo suficiente.' }), COMPANY_ID);
    expect(response.status).toBe(409);
    expect((await response.json()).message).toBe('Empresa já possui revogação ativa.');
  });
});
