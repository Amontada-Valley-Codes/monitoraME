import { describe, expect, it } from 'vitest';
import { withStateLocalPercentage } from './state-local-percentage';
import type { PipelineTceOverview } from './types';

const overview = {
  parametros: { codigo_municipio: null },
  kpis: { percentual_compras_fornecedores_locais: 0 },
  destino_recursos: [
    { destino: 'NO_CEARA', percentual: 97.4747639176812 },
    { destino: 'FORA_DO_CEARA', percentual: 2.525236082318793 },
  ],
} as PipelineTceOverview;

describe('withStateLocalPercentage', () => {
  it('uses the state destination percentage for a zero state KPI', () => {
    const result = withStateLocalPercentage(overview);
    expect(result.kpis.percentual_compras_fornecedores_locais).toBe(97.4747639176812);
    expect(overview.kpis.percentual_compras_fornecedores_locais).toBe(0);
  });

  it('preserves municipal and already populated KPIs', () => {
    expect(withStateLocalPercentage({
      ...overview,
      parametros: { ...overview.parametros, codigo_municipio: '2304400' },
    }).kpis.percentual_compras_fornecedores_locais).toBe(0);
    expect(withStateLocalPercentage({
      ...overview,
      kpis: { percentual_compras_fornecedores_locais: 42 },
    }).kpis.percentual_compras_fornecedores_locais).toBe(42);
  });

  it('leaves the KPI unchanged when the state category is unavailable', () => {
    expect(withStateLocalPercentage({
      ...overview,
      destino_recursos: [{ destino: 'FORA_DO_CEARA', percentual: 2.5 }],
    }).kpis.percentual_compras_fornecedores_locais).toBe(0);
  });
});
