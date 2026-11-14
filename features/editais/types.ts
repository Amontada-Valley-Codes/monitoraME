export type EditalResumo = {
  id: string;
  source: string;
  url_oficial: string | null;
  orgao: { cnpj: string | null; nome: string | null; razaoSocial?: string | null } | null;
  unidade: { codigo: string | null; nome: string | null; codigoUnidade?: string | null; nomeUnidade?: string | null; municipioNome?: string | null; ufSigla?: string | null } | null;
  dados_semanticos?: { data_publicacao?: { valor?: string | null } | null; valor_total_estimado?: string | number | null } | null;
  objeto: string | null;
  informacao_complementar?: string | null;
  modalidade: string | null;
  situacao: string | null;
  official_status: string | null;
  derived_status: string | null;
  data_quality_status: string | null;
  reason_codes: string[];
  data_confidence: number | null;
  status_evaluated_at: string | null;
  status_rule_version: string | null;
  sync_status: string | null;
  data_publicacao: string | null;
  ano_compra: number | null;
  prazo_proposta_final: string | null;
  atualizado_em: string | null;
  itens_disponiveis: boolean;
  anexos_disponiveis: boolean;
};

export type ListarEditaisResponse = {
  dados: EditalResumo[];
  paginacao: { pagina: number; tamanho_pagina: number; total: number };
};

export type EditaisFiltros = {
  busca: string;
  ano_publicacao: number | undefined;
  ano_compra: number | undefined;
};

export type EditaisQuery = EditaisFiltros & {
  pagina: number;
  tamanho_pagina: number;
};
