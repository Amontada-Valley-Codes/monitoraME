import { describe, expect, it } from 'vitest';
import { pipelineOverviewSchema } from './types';
import { toOverviewViewModel } from './view-model';

describe('toOverviewViewModel', () => {
  it('accepts the Pipeline destination alias without losing the unknown-origin category', () => {
    const destination = pipelineOverviewSchema.shape.destino_recursos.parse([
      { destino: 'NAO_IDENTIFICADA', valor_centavos: 0, percentual: 0 },
    ]);

    expect(destination[0].destino).toBe('ORIGEM_NAO_IDENTIFICADA');
  });

  it('preserves monetary values in cents across overview sections', () => {
    const response = {
      fonte: 'TCE-CE',
      parametros: {
        data_inicial: '2026-01-01',
        data_final: '2026-12-31',
        codigo_municipio: null,
      },
      base_analitica: { municipio_comprador: null },
      kpi: 'compras',
      escopo: {},
      unidade_monetaria: 'CENTAVOS',
      kpis: {
        total_compras_consideradas_centavos: 2_000,
        total_compras_ME_centavos: 1_000,
      },
      participacao_por_porte_empresarial: [
        { porte_empresarial: 'ME', valor_centavos: 1_000, percentual: 50 },
      ],
      elementos_despesa: [
        { codigo: '01', valor_liquido_centavos: 400 },
      ],
      evolucao_compras_consideradas: [
        { competencia: '2026-01', compras_consideradas_centavos: 600, microempresas_centavos: 300 },
      ],
      destino_recursos: [
        { destino: 'NO_CEARA', valor_centavos: 700, percentual: 35 },
      ],
      ranking_municipios_me: [
        {
          posicao: 1,
          codigo_municipio_tce: '001',
          municipio: 'Amontada',
          compras_me_centavos: 500,
          quantidade_empenhos: 1,
          percentual_total_me: 25,
        },
      ],
      competencias_ausentes: [],
      falhas_competencias: [],
    };
    const parsedResponse = pipelineOverviewSchema.parse(response);

    const view = toOverviewViewModel(parsedResponse);

    expect(view.totalCents).toBe(2_000);
    expect(view.kpis.mePurchasesCents).toBe(1_000);
    expect(view.businessSizes[0].value).toBe(1_000);
    expect(view.expenseElements[0].value).toBe(400);
    expect(view.monthly[0]).toMatchObject({ total: 600, mpe: 300 });
    expect(view.destinations[0].value).toBe(700);
    expect(view.municipalityRanking[0].purchasesCents).toBe(500);
  });
});
