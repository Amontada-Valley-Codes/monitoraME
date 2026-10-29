import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  emptyOpportunityPipeline,
  moveOpportunityInPipeline,
  parseSavedOpportunityHistory,
  readSavedOpportunities,
  readOpportunityPipeline,
  reconcileSavedOpportunityHistory,
  removeSavedOpportunity,
  saveOpportunity,
  SAVED_OPPORTUNITIES_HISTORY_KEY,
  SAVED_OPPORTUNITIES_KEY,
  SAVED_OPPORTUNITIES_REVISION_KEY,
  SAVED_PIPELINE_KEY,
  synchronizeSavedOpportunityHistory,
  writeOpportunityPipeline,
} from './saved-opportunities';
import type { Opportunity } from './types';

const opportunity: Opportunity = {
  id: 'edital-1',
  organization: 'Prefeitura de Fortaleza',
  title: 'Serviços de tecnologia da informação',
  description: 'Contratação demonstrativa',
  modality: 'Pregão eletrônico',
  estimatedValue: 100_000,
  openingDate: '2026-11-10T09:00:00-03:00',
  city: 'Fortaleza',
  state: 'CE',
  source: 'PNCP',
  officialUrl: 'https://pncp.gov.br/',
  closingDate: '2026-11-10T10:00:00-03:00',
  matchScore: 90,
  confidence: 85,
  matchReasons: [],
  relatedCnaes: [],
  status: 'open',
};

describe('moveOpportunityInPipeline', () => {
  it('move a oportunidade para a etapa escolhida sem duplicá-la', () => {
    const pipeline = { ...emptyOpportunityPipeline(), saved: [opportunity] };

    const next = moveOpportunityInPipeline(pipeline, opportunity.id, 'preparing');

    expect(next.saved).toEqual([]);
    expect(next.preparing).toEqual([opportunity]);
    expect(Object.values(next).flat()).toHaveLength(1);
  });

  it('preserva o pipeline quando a oportunidade não existe', () => {
    const pipeline = emptyOpportunityPipeline();

    expect(moveOpportunityInPipeline(pipeline, 'ausente', 'submitted')).toBe(pipeline);
  });
});

describe('parseSavedOpportunityHistory', () => {
  it('ignora registros corrompidos ou com data inválida', () => {
    const validEntry = {
      id: 'edital-1:1',
      saved_at: '2026-10-28T18:30:00-03:00',
      opportunity,
    };
    const raw = JSON.stringify([
      validEntry,
      { ...validEntry, id: 'invalid-date', saved_at: 'data-invalida' },
      { id: 'missing-opportunity', saved_at: validEntry.saved_at },
    ]);

    expect(parseSavedOpportunityHistory(raw)).toEqual([validEntry]);
    expect(parseSavedOpportunityHistory('{')).toEqual([]);
  });

  it('recupera editais salvos antes da criação do histórico sem duplicar os existentes', () => {
    const recoveredAt = '2026-10-28T19:30:00-03:00';
    const secondOpportunity = { ...opportunity, id: 'edital-2', title: 'Aquisição de equipamentos' };
    const existingEntry = {
      id: 'edital-1:1',
      saved_at: '2026-10-28T18:30:00-03:00',
      saved_at_source: 'recorded' as const,
      opportunity,
    };

    const history = [existingEntry];
    const result = reconcileSavedOpportunityHistory(
      [opportunity, secondOpportunity],
      history,
      recoveredAt,
    );

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      saved_at: recoveredAt,
      saved_at_source: 'recovered',
      opportunity: secondOpportunity,
    });
    expect(result[1]).toEqual(existingEntry);
    expect(reconcileSavedOpportunityHistory([opportunity], history, recoveredAt)).toBe(history);
  });
});

describe('persistência do histórico de salvos', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { values.set(key, value); }),
    removeItem: vi.fn((key: string) => { values.delete(key); }),
  };
  const dispatchEvent = vi.fn();

  beforeEach(() => {
    values.clear();
    vi.clearAllMocks();
    storage.getItem.mockImplementation((key: string) => values.get(key) ?? null);
    storage.setItem.mockImplementation((key: string, value: string) => { values.set(key, value); });
    storage.removeItem.mockImplementation((key: string) => { values.delete(key); });
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('window', { dispatchEvent });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('descarta itens legados incompatíveis e preserva oportunidades válidas', () => {
    values.set(SAVED_OPPORTUNITIES_KEY, JSON.stringify([null, {}, 'inválido', opportunity]));

    expect(readSavedOpportunities()).toEqual([opportunity]);
  });

  it('grava a lista e o histórico antes de notificar a interface', () => {
    expect(saveOpportunity(opportunity)).toBe('saved');

    expect(JSON.parse(values.get(SAVED_OPPORTUNITIES_KEY) ?? '[]')).toEqual([opportunity]);
    const history = JSON.parse(values.get(SAVED_OPPORTUNITIES_HISTORY_KEY) ?? '[]');
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ saved_at_source: 'recorded', opportunity });
    expect(readOpportunityPipeline().saved).toEqual([opportunity]);
    expect(dispatchEvent).toHaveBeenCalledTimes(2);
  });

  it('remove o edital da lista e do pipeline e registra a ação no histórico', () => {
    expect(saveOpportunity(opportunity)).toBe('saved');
    dispatchEvent.mockClear();

    expect(removeSavedOpportunity(opportunity.id)).toBe('removed');
    expect(readSavedOpportunities()).toEqual([]);
    expect(Object.values(readOpportunityPipeline()).flat()).toEqual([]);
    const history = JSON.parse(values.get(SAVED_OPPORTUNITIES_HISTORY_KEY) ?? '[]');
    expect(history[0]).toMatchObject({ action: 'removed', opportunity });
    expect(history[1]).toMatchObject({ action: 'saved', opportunity });
    expect(dispatchEvent).toHaveBeenCalledTimes(2);
  });

  it('permite salvar novamente depois da remoção sem perder a sequência histórica', () => {
    expect(saveOpportunity(opportunity)).toBe('saved');
    expect(removeSavedOpportunity(opportunity.id)).toBe('removed');
    expect(saveOpportunity(opportunity)).toBe('saved');

    const history = JSON.parse(values.get(SAVED_OPPORTUNITIES_HISTORY_KEY) ?? '[]');
    expect(history.map((entry: { action: string }) => entry.action)).toEqual(['saved', 'removed', 'saved']);
    expect(new Set(history.map((entry: { id: string }) => entry.id)).size).toBe(3);
    expect(readSavedOpportunities()).toEqual([opportunity]);
    expect(readOpportunityPipeline().saved).toEqual([opportunity]);
  });

  it('restaura lista e histórico quando a gravação do pipeline falha', () => {
    storage.setItem.mockImplementationOnce((key: string, value: string) => { values.set(key, value); });
    storage.setItem.mockImplementationOnce((key: string, value: string) => { values.set(key, value); });
    storage.setItem.mockImplementationOnce(() => { throw new Error('pipeline blocked'); });

    expect(saveOpportunity(opportunity)).toBe('error');
    expect(values.has(SAVED_OPPORTUNITIES_HISTORY_KEY)).toBe(false);
    expect(values.has(SAVED_OPPORTUNITIES_KEY)).toBe(false);
    expect(values.has(SAVED_PIPELINE_KEY)).toBe(false);
    expect(dispatchEvent).not.toHaveBeenCalled();
  });

  it('desfaz o histórico quando a gravação da lista falha', () => {
    storage.setItem.mockImplementationOnce((key: string, value: string) => { values.set(key, value); });
    storage.setItem.mockImplementationOnce(() => { throw new Error('quota'); });

    expect(saveOpportunity(opportunity)).toBe('error');
    expect(values.has(SAVED_OPPORTUNITIES_HISTORY_KEY)).toBe(false);
    expect(values.has(SAVED_OPPORTUNITIES_KEY)).toBe(false);
    expect(dispatchEvent).not.toHaveBeenCalled();
  });

  it('sincroniza um edital legado e informa quando o armazenamento bloqueia a recuperação', () => {
    values.set(SAVED_OPPORTUNITIES_KEY, JSON.stringify([opportunity]));

    expect(synchronizeSavedOpportunityHistory()).toBe(true);
    expect(JSON.parse(values.get(SAVED_OPPORTUNITIES_HISTORY_KEY) ?? '[]')).toHaveLength(1);
    expect(dispatchEvent).toHaveBeenCalledTimes(1);

    values.delete(SAVED_OPPORTUNITIES_HISTORY_KEY);
    dispatchEvent.mockClear();
    storage.setItem.mockImplementationOnce(() => { throw new Error('blocked'); });

    expect(synchronizeSavedOpportunityHistory()).toBe(false);
    expect(dispatchEvent).not.toHaveBeenCalled();
  });

  it('retorna uma coleção vazia quando a leitura do storage é bloqueada', () => {
    storage.getItem.mockImplementationOnce(() => { throw new Error('security'); });

    expect(readSavedOpportunities()).toEqual([]);
  });

  it('desfaz o drag quando a revisão não pode ser persistida', () => {
    const pipeline = { ...emptyOpportunityPipeline(), preparing: [opportunity] };
    storage.setItem.mockImplementationOnce((key: string, value: string) => { values.set(key, value); });
    storage.setItem.mockImplementationOnce(() => { throw new Error('revision blocked'); });

    expect(writeOpportunityPipeline(pipeline, '0')).toBe(false);
    expect(values.has(SAVED_PIPELINE_KEY)).toBe(false);
    expect(values.has(SAVED_OPPORTUNITIES_REVISION_KEY)).toBe(false);
    expect(dispatchEvent).not.toHaveBeenCalled();
  });

  it('recusa um drag criado sobre uma revisão obsoleta', () => {
    values.set(SAVED_OPPORTUNITIES_REVISION_KEY, 'revision-new');
    const pipeline = { ...emptyOpportunityPipeline(), preparing: [opportunity] };

    expect(writeOpportunityPipeline(pipeline, 'revision-old')).toBe(false);
    expect(values.has(SAVED_PIPELINE_KEY)).toBe(false);
    expect(values.get(SAVED_OPPORTUNITIES_REVISION_KEY)).toBe('revision-new');
    expect(storage.setItem).not.toHaveBeenCalled();
  });
});
