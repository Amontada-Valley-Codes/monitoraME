export type Unit = 'CENTAVOS' | 'PONTOS_PERCENTUAIS';

/** Consulta de `GET /analytics/tce/comparisons`: 2 a 4 municípios no mesmo período. */
export interface ComparisonQuery {
  codigo_municipio_tce: string[];
  data_inicial: string;
  data_final: string;
}

export interface ComparisonQuality {
  coverage: string;
  missing_competencies: string[];
}

export interface MunicipalityOverview {
  status_exercicio?: string | null;
  municipio?: { nome?: string; uf?: string; codigo_ibge?: string; codigo_tce?: string } | null;
  competencias_solicitadas: string[];
  competencias_publicadas: string[];
  competencias_ausentes: string[];
  totais_filtrados?: { pagamentos?: number } | null;
  totais_brutos?: { pagamentos?: number } | null;
  cobertura_cadastral?: { percentual?: number } | null;
  quality?: ComparisonQuality | null;
  kpis: Record<string, number>;
  elementos_despesa?: Array<{ codigo: string; nome: string; valor_final_centavos: number }>;
}

export interface ComparisonMunicipality {
  codigo_municipio_tce: string;
  codigo_municipio_ibge: string;
  nome: string;
  overview: MunicipalityOverview;
}

/** Valor de um município em uma linha da comparação. */
export type MunicipalityValue<T> = { codigo_municipio_tce: string; municipio: string } & T;

export interface ComparisonResponse {
  fonte: string;
  origem_dados: string;
  consultas_externas: boolean;
  data_available?: boolean;
  is_stale?: boolean;
  medida?: string;
  parametros: {
    codigo_municipio_tce: string[];
    data_inicial: string;
    data_final: string;
    exercicio_orcamentario?: number;
  };
  municipios: ComparisonMunicipality[];
  comparacao: {
    kpis: Array<{
      indicador: string;
      unidade: Unit;
      valores: Array<MunicipalityValue<{ valor: number | null }>>;
    }>;
    participacao_por_porte_empresarial: Array<{
      porte: string;
      valores: Array<MunicipalityValue<{ valor_centavos: number; percentual: number }>>;
    }>;
    elementos_despesa: Array<{
      codigo: string;
      valores: Array<MunicipalityValue<{ valor_final_centavos: number }>>;
    }>;
    evolucao_compras_consideradas: Array<{
      periodo: string;
      valores: Array<
        MunicipalityValue<{ compras_consideradas_centavos: number; microempresas_centavos: number }>
      >;
    }>;
    destino_recursos: Array<{
      destino: string;
      valores: Array<MunicipalityValue<{ valor_centavos: number; percentual: number }>>;
    }>;
  };
  quality?: {
    municipios: Array<{
      codigo_municipio_tce: string;
      municipio: string;
      quality: ComparisonQuality;
      competencias_ausentes: string[];
    }>;
  };
}
