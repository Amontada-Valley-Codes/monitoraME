import MockAdapter from 'axios-mock-adapter';
import { afterEach, describe, expect, it } from 'vitest';

import { commitmentsHttp } from '../commitments/api';
import { fetchComparison } from './api';
import {
  buildComparisonQuery,
  comparisonExerciseFilters,
  comparisonSeries,
  evolutionRows,
  leadingCodes,
  municipalitySummary,
  titleCaseMunicipality,
  valueSpread,
} from './model';
import { comparisonQuerySchema } from './schema';
import type { ComparisonMunicipality, ComparisonResponse } from './types';

const mock = new MockAdapter(commitmentsHttp);
afterEach(() => mock.reset());

function municipality(code: string, nome: string, missing: string[] = []): ComparisonMunicipality {
  return {
    codigo_municipio_tce: code,
    codigo_municipio_ibge: '2300000',
    nome,
    overview: {
      status_exercicio: 'FECHADO',
      municipio: { nome, uf: 'CE', codigo_tce: code },
      competencias_solicitadas: ['2025-01', '2025-02'],
      competencias_publicadas: ['2025-01', '2025-02'].filter((item) => !missing.includes(item)),
      competencias_ausentes: missing,
      totais_filtrados: { pagamentos: 4013 },
      cobertura_cadastral: { percentual: 100 },
      kpis: {},
    },
  };
}

function response(): ComparisonResponse {
  return {
    fonte: 'TCE-CE/SIM',
    origem_dados: 'BANCO_LOCAL',
    consultas_externas: false,
    parametros: {
      codigo_municipio_tce: ['009', '013', '002'],
      data_inicial: '2025-01-01',
      data_final: '2025-12-31',
      exercicio_orcamentario: 2025,
    },
    municipios: [
      municipality('009', 'Alto Santo'),
      municipality('013', 'Aquiraz', ['2025-02']),
      municipality('002', 'Abaiara'),
    ],
    comparacao: {
      kpis: [],
      participacao_por_porte_empresarial: [],
      elementos_despesa: [],
      evolucao_compras_consideradas: [
        {
          periodo: '2025-02',
          valores: [
            { codigo_municipio_tce: '009', municipio: 'Alto Santo', compras_consideradas_centavos: 0, microempresas_centavos: 0 },
            { codigo_municipio_tce: '013', municipio: 'Aquiraz', compras_consideradas_centavos: 999, microempresas_centavos: 0 },
            { codigo_municipio_tce: '002', municipio: 'Abaiara', compras_consideradas_centavos: 500, microempresas_centavos: 10 },
          ],
        },
      ],
      destino_recursos: [],
    },
  };
}

const query = { codigo_municipio_tce: ['057', '010'], data_inicial: '2025-01-01', data_final: '2025-12-31' };

describe('comparação de municípios', () => {
  it('converte o exercício em período fechado', () => {
    expect(comparisonExerciseFilters('2024')).toEqual({ data_inicial: '2024-01-01', data_final: '2024-12-31' });
    expect(comparisonExerciseFilters('inválido')).toEqual({ data_inicial: '2025-01-01', data_final: '2025-12-31' });
  });

  it('monta a consulta na ordem escolhida, sem repetidos nem códigos inválidos', () => {
    expect(buildComparisonQuery(['057', '010', '057', '', '10'], '2025')).toEqual(query);
  });

  it('aceita de 2 a 4 municípios distintos e período em ordem', () => {
    expect(comparisonQuerySchema.safeParse(query).success).toBe(true);
    expect(comparisonQuerySchema.safeParse({ ...query, codigo_municipio_tce: ['057', '010', '004', '147'] }).success).toBe(true);
    expect(comparisonQuerySchema.safeParse({ ...query, codigo_municipio_tce: ['057'] }).success).toBe(false);
    expect(comparisonQuerySchema.safeParse({ ...query, codigo_municipio_tce: ['057', '010', '004', '147', '009'] }).success).toBe(false);
    expect(comparisonQuerySchema.safeParse({ ...query, codigo_municipio_tce: ['057', '057'] }).success).toBe(false);
    expect(comparisonQuerySchema.safeParse({ ...query, data_inicial: '2025-03-01', data_final: '2025-01-31' }).success).toBe(false);
  });

  it('envia GET com codigo_municipio_tce repetido, na ordem escolhida', async () => {
    mock.onGet('/analytics/tce/comparisons').reply((config) => {
      const url = new URL(commitmentsHttp.getUri(config), 'http://localhost');
      expect(url.searchParams.getAll('codigo_municipio_tce')).toEqual(['057', '010']);
      expect(url.searchParams.get('data_inicial')).toBe('2025-01-01');
      expect(url.searchParams.get('data_final')).toBe('2025-12-31');
      return [200, response()];
    });
    await expect(fetchComparison(query)).resolves.toMatchObject({ fonte: 'TCE-CE/SIM' });
  });

  it('não chama a API com consulta inválida', async () => {
    await expect(fetchComparison({ ...query, codigo_municipio_tce: ['057'] })).rejects.toMatchObject({ status: 400 });
    expect(mock.history.get).toHaveLength(0);
  });

  it.each([422, 404, 503, 401, 403])('normaliza HTTP %i', async (status) => {
    mock.onGet('/analytics/tce/comparisons').reply(status, { error: { message: 'Falha', request_id: 'req-comparison' } });
    await expect(fetchComparison(query)).rejects.toMatchObject({ status, requestId: 'req-comparison' });
  });

  it('cria uma série por município, com cor por posição', () => {
    expect(comparisonSeries(response())).toEqual([
      { key: 'm009', code: '009', label: 'Alto Santo', color: 'var(--chart-1)' },
      { key: 'm013', code: '013', label: 'Aquiraz', color: 'var(--chart-2)' },
      { key: 'm002', code: '002', label: 'Abaiara', color: 'var(--chart-3)' },
    ]);
  });

  it('preserva zero publicado e cria lacuna para competência ausente', () => {
    const [row] = evolutionRows(response());
    expect(row).toMatchObject({ label: 'Fev/2025', m009: 0, m013: null, m002: 500 });
  });

  it('aponta o maior valor, empates e a diferença entre maior e menor', () => {
    const values = [
      { codigo_municipio_tce: '009', valor: 10 },
      { codigo_municipio_tce: '013', valor: 40 },
      { codigo_municipio_tce: '002', valor: null },
    ];
    expect(leadingCodes(values)).toEqual(['013']);
    expect(valueSpread(values)).toBe(30);
    expect(leadingCodes([{ codigo_municipio_tce: '009', valor: 5 }, { codigo_municipio_tce: '013', valor: 5 }])).toEqual([]);
    expect(valueSpread([{ valor: null }, { valor: 3 }])).toBeNull();
  });

  it('resume cada município e formata nomes do catálogo TCE', () => {
    expect(municipalitySummary(municipality('013', 'Aquiraz', ['2025-02']))).toEqual({
      location: 'Aquiraz / CE',
      status: 'FECHADO',
      payments: 4013,
      coverageLabel: 'Cobertura cadastral',
      coverage: 100,
    });
    expect(titleCaseMunicipality('JIJOCA DE JERICOACOARA')).toBe('Jijoca de Jericoacoara');
  });
});
