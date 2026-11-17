import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import { GET } from '../../app/api/opportunities/board/route';
import { PATCH } from '../../app/api/opportunities/saved/[savedOpportunityId]/stage/route';
import { getBackendApiUrl } from '../../lib/http/service-urls.server';

const mock = new MockAdapter(axios);
afterEach(() => mock.reset());
const backend = getBackendApiUrl();
const boardUrl = `${backend}/companies/me/opportunities/board`;
const cookie = 'access_token=token-empresa';
const board = {
  columns: [
    { stage: { id: 'nova', name: 'Novas', order: 0, category: 'OPEN', isActive: true }, cards: [{ savedOpportunityId: 'salvo-1', noticeId: 'pncp/2026', title: 'Edital', stageId: 'nova', lastActivityAt: '2026-11-17T12:00:00.000Z' }], nextCursor: null },
    { stage: { id: 'preparo', name: 'Preparando documentação', order: 1, category: 'OPEN', isActive: true }, cards: [], nextCursor: null },
  ],
  summary: { total: 1 }, asOf: '2026-11-17T12:00:00.000Z',
};

describe('proxy autenticado do Kanban', () => {
  it('não consulta dados sem sessão', async () => {
    const response = await GET(new NextRequest('http://localhost/api/opportunities/board'));
    expect(response.status).toBe(401);
    expect(mock.history.get).toHaveLength(0);
  });

  it('lê as colunas da empresa do token, sem aceitar companyId livre', async () => {
    mock.onGet(`${boardUrl}?limit=30`).reply(200, board);
    const response = await GET(new NextRequest('http://localhost/api/opportunities/board?limit=30&companyId=outra-empresa', { headers: { cookie } }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(board);
    expect(mock.history.get[0].headers?.Authorization).toBe('Bearer token-empresa');
    expect(mock.history.get[0].url).toBe(`${boardUrl}?limit=30`);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it('repassa 403 do Backend sem mostrar cartões de outra empresa', async () => {
    mock.onGet(boardUrl).reply(403, { code: 'ROLE_FORBIDDEN', message: 'Sem acesso.' });
    const response = await GET(new NextRequest('http://localhost/api/opportunities/board', { headers: { cookie } }));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'ROLE_FORBIDDEN', message: 'Sem acesso.' });
  });

  it('identifica timeout do servidor para mensagem amigável no quadro', async () => {
    mock.onGet(boardUrl).timeoutOnce();
    const response = await GET(new NextRequest('http://localhost/api/opportunities/board', { headers: { cookie } }));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ code: 'UPSTREAM_TIMEOUT' });
  });

  it('persiste a movimentação com idempotência e versão, propagando conflitos', async () => {
    const path = `${backend}/companies/me/opportunities/saved/salvo-1/stage`;
    mock.onPatch(path).replyOnce(200, { stageId: 'preparo' }).onPatch(path).replyOnce(409, { code: 'OPPORTUNITY_VERSION_CONFLICT', message: 'Conflito.' });
    const request = () => new NextRequest('http://localhost/api/opportunities/saved/salvo-1/stage', { method: 'PATCH', headers: { cookie, 'content-type': 'application/json', 'idempotency-key': 'acao-1' }, body: JSON.stringify({ targetStageId: 'preparo', expectedUpdatedAt: '2026-11-17T12:00:00.000Z' }) });
    const context = { params: Promise.resolve({ savedOpportunityId: 'salvo-1' }) };
    expect((await PATCH(request(), context)).status).toBe(200);
    expect(mock.history.patch[0].headers?.['Idempotency-Key']).toBe('acao-1');
    expect(JSON.parse(mock.history.patch[0].data)).toEqual({ targetStageId: 'preparo', expectedUpdatedAt: '2026-11-17T12:00:00.000Z' });
    const conflict = await PATCH(request(), context);
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({ code: 'OPPORTUNITY_VERSION_CONFLICT' });
  });
});
