import { describe, expect, it } from 'vitest';
import { filterMatchingOpportunities, initialMatchingFilters, type MatchingFiltersValue } from './matching-filtering';
import type { Opportunity } from './types';

function opportunity(data: Partial<Opportunity> & Pick<Opportunity, 'id'>): Opportunity {
  return {
    organization: 'Prefeitura de Fortaleza', title: 'Serviços de tecnologia', description: 'Demonstração', modality: 'Pregão Eletrônico', estimatedValue: 50_000,
    openingDate: '2026-10-20T09:00:00-03:00', city: 'Fortaleza', state: 'CE', source: 'PNCP', closingDate: '2026-11-05T18:00:00-03:00',
    matchScore: 80, confidence: 75, matchReasons: [], relatedCnaes: [], status: 'open', ...data,
  };
}

const opportunities = [
  opportunity({ id: 'high', matchScore: 95, city: 'Fortaleza', modality: 'Pregão Eletrônico', estimatedValue: 10_000, organization: 'Órgão A', closingDate: '2026-10-28T20:00:00-03:00' }),
  opportunity({ id: 'medium', matchScore: 82, city: 'Sobral', modality: 'Concorrência', estimatedValue: 50_000, organization: 'Órgão B', closingDate: '2026-10-31T18:00:00-03:00' }),
  opportunity({ id: 'lower', matchScore: 72, city: 'Caucaia', modality: 'Dispensa Eletrônica', estimatedValue: 500_000, organization: 'Órgão C', closingDate: '2026-11-20T18:00:00-03:00', status: 'suspended' }),
  opportunity({ id: 'cancelled', matchScore: 77, city: 'Fortaleza', estimatedValue: 500_001, organization: 'Órgão A', status: 'cancelled' }),
];

const now = new Date('2026-10-28T12:00:00-03:00');
const filters = (changes: Partial<MatchingFiltersValue> = {}): MatchingFiltersValue => ({ ...initialMatchingFilters, ...changes });

describe('filterMatchingOpportunities', () => {
  it('preserva o padrão de editais abertos e ordena pelo score recebido', () => {
    expect(filterMatchingOpportunities(opportunities, filters(), now).map((item) => item.id)).toEqual(['high', 'medium']);
  });

  it('combina categorias com AND e opções da mesma categoria com OR', () => {
    const result = filterMatchingOpportunities(opportunities, filters({ minimumScore: '80', cities: ['Fortaleza', 'Sobral'], modalities: ['Concorrência'] }), now);
    expect(result.map((item) => item.id)).toEqual(['medium']);
  });

  it('aplica pesquisa, órgão e situação sem inferir o estado pela data', () => {
    const result = filterMatchingOpportunities(opportunities, filters({ query: 'serviços', organizations: ['Órgão A'], statuses: ['cancelled'] }), now);
    expect(result.map((item) => item.id)).toEqual(['cancelled']);
  });

  it('respeita os limites não sobrepostos das faixas de valor', () => {
    expect(filterMatchingOpportunities(opportunities, filters({ valueRanges: ['up-to-10k'] }), now).map((item) => item.id)).toEqual(['high']);
    expect(filterMatchingOpportunities(opportunities, filters({ valueRanges: ['10k-50k'] }), now).map((item) => item.id)).toEqual(['medium']);
    expect(filterMatchingOpportunities(opportunities, filters({ valueRanges: ['over-500k'], statuses: [] }), now).map((item) => item.id)).toEqual(['cancelled']);
  });

  it('filtra encerramento pelo dia local e exclui datas inválidas ou passadas', () => {
    const invalid = opportunity({ id: 'invalid-date', closingDate: 'inválida' });
    const past = opportunity({ id: 'past', closingDate: '2026-10-28T10:00:00-03:00' });
    expect(filterMatchingOpportunities([...opportunities, invalid, past], filters({ deadline: 'today' }), now).map((item) => item.id)).toEqual(['high']);
    expect(filterMatchingOpportunities(opportunities, filters({ deadline: '3' }), now).map((item) => item.id)).toEqual(['high', 'medium']);
  });
});
