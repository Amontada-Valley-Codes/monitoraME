import type { PipelineTceOverview } from './types';

/** Temporary correction for the state overview while the Pipeline KPI returns zero. */
export function withStateLocalPercentage(data: PipelineTceOverview): PipelineTceOverview {
  if (data.parametros.codigo_municipio != null
    || data.kpis.percentual_compras_fornecedores_locais !== 0) {
    return data;
  }

  const stateDestination = data.destino_recursos.find((item) => item.destino === 'NO_CEARA');
  if (stateDestination?.percentual === undefined) return data;

  return {
    ...data,
    kpis: {
      ...data.kpis,
      percentual_compras_fornecedores_locais: stateDestination.percentual,
    },
  };
}
