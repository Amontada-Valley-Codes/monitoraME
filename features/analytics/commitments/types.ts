export const COMMITMENT_SORT_FIELDS = [
  'date',
  'municipality',
  'supplier',
  'expense_element',
  'final_value',
] as const;

export type CommitmentSortField = (typeof COMMITMENT_SORT_FIELDS)[number];
export type SortOrder = 'asc' | 'desc';

export interface CommitmentListFilters {
  uf: string;
  municipality_tce_code?: string;
  start_date: string;
  end_date: string;
  company_sizes: string[];
  supplier_origins: string[];
  expense_element_codes: string[];
  search?: string;
  page: number;
  page_size: 20;
  sort_by: CommitmentSortField;
  sort_order: SortOrder;
}

export interface CommitmentListItem {
  chave_despesa: string;
  display_id: string;
  numero_despesa: string;
  data_despesa: string;
  municipio_comprador: {
    codigo_ibge: string;
    codigo_tce: string;
    nome: string;
    uf: string;
  };
  fornecedor: {
    documento: string;
    cnpj: string | null;
    nome: string;
    porte: string;
    origem: string;
  };
  elemento_despesa: {
    codigo_natureza: string;
    codigo_exibicao: string;
    codigo_elemento: string;
    nome: string;
  };
  valores: {
    valor_final_centavos: number;
  };
}

export interface CommitmentListResponse {
  source: string;
  data_source: string;
  external_requests: boolean;
  filters: {
    uf: string;
    municipality_tce_code: string | null;
    start_date: string;
    end_date: string;
    company_sizes: string[];
    supplier_origins: string[];
    expense_element_codes: string[];
    search: string | null;
  };
  pagination: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
    has_previous: boolean;
    has_next: boolean;
  };
  sorting: { sort_by: string; sort_order: SortOrder };
  items: CommitmentListItem[];
}

export interface CommitmentDetail {
  source: string;
  data_source: string;
  external_requests: boolean;
  chave_despesa: string;
  display_id: string;
  numero_despesa: string;
  data_despesa: string;
  municipio_comprador: CommitmentListItem['municipio_comprador'];
  fornecedor: CommitmentListItem['fornecedor'] & {
    cpf: string | null;
    tipo_documento: string;
    municipio_sede: string | null;
    uf_sede: string | null;
    cnae_principal_codigo: string | null;
    cnae_principal_descricao: string | null;
    observado_em: string | null;
  };
  elemento_despesa: CommitmentListItem['elemento_despesa'];
  valores: CommitmentListItem['valores'];
  competencia: string;
  classificacao_orcamentaria: {
    exercicio: number;
    exercicio_orcamento_tce: number;
    codigo_orgao: string;
    codigo_unidade_orcamentaria: string;
    codigo_natureza: string;
    codigo_exibicao: string;
    codigo_elemento: string;
    nome: string;
  };
  referencias: {
    estado_despesa: string | null;
    numero_contrato: string | null;
    numero_licitacao: string | null;
    numero_despesa_substituta: string | null;
  };
  publicacao: { run_id: string; status: string };
}

