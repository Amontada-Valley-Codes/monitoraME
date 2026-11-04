export interface OpportunityItem {
  id: string;
  descricao: string;
  quantidade: number;
  valorUnitarioEstimado: number;
  statusParticipacao: 
    | 'nao_selecionado' 
    | 'interesse' 
    | 'preparando_proposta' 
    | 'proposta_enviada' 
    | 'aguardando_resultado' 
    | 'vencedor' 
    | 'nao_vencedor' 
    | 'cancelado' 
    | 'deserto' 
    | 'nao_confirmado';
  origem: 'pncp' | 'manual';
  resultadoOficial?: 'vencedor' | 'nao_vencedor' | 'cancelado' | 'deserto';
}

export interface OpportunityLot {
  id: string;
  nome: string;
  itens: OpportunityItem[];
}

export interface OpportunityDemo {
  id: string;
  titulo: string;
  orgao: string;
  modalidade: string;
  tipoJulgamento: 'global' | 'lote' | 'item';
  valorTotal: number;
  dataLimite: string;
  statusGlobalParticipacao?: OpportunityItem['statusParticipacao'];
  lotes?: OpportunityLot[];
  itens?: OpportunityItem[];
}

export const COMPANY_DEMO_NORDESTE = {
  id: 'company-demo-nordeste',
  razaoSocial: 'Nordeste Soluções e Suprimentos Ltda',
  nomeFantasia: 'Nordeste Conecta',
  cnpj: '00.000.000/0001-91',
  porte: 'Microempresa - ME',
  situacao: 'Empresa validada e acesso ativo',
  planoDemonstrado: 'Equipe R$ 119,99/mês',
  municipio: 'Fortaleza/CE',
  codigoIbge: '2304400',
  contato: 'contato@nordeste-conecta.example',
  telefone: '(85) 3000-0000',
  perfil: {
    cnaePrincipal: '6201-5/01 - Desenvolvimento de programas de computador sob encomenda',
    regioesInteresse: ['Fortaleza', 'Caucaia', 'Maracanaú'],
    modalidadesPreferidas: ['Pregão Eletrônico', 'Dispensa Eletrônica'],
  },
  workspace: {
    responsavelPrincipal: 'Ana Martins (Administradora)',
    oportunidadesAtivas: 42,
  }
};

export const MOCK_OPPORTUNITIES_PARTICIPATION: OpportunityDemo[] = [
  {
    id: 'op-01',
    titulo: 'Aquisição de Equipamentos de Informática (Global)',
    orgao: 'Prefeitura Municipal de Fortaleza',
    modalidade: 'Pregão Eletrônico',
    tipoJulgamento: 'global',
    valorTotal: 150000.00,
    dataLimite: '2026-06-15',
    statusGlobalParticipacao: 'proposta_enviada',
  },
  {
    id: 'op-02',
    titulo: 'Contratação de Soluções de Software por Lotes',
    orgao: 'Governo do Estado do Ceará',
    modalidade: 'Pregão Eletrônico',
    tipoJulgamento: 'lote',
    valorTotal: 340000.00,
    dataLimite: '2026-06-20',
    lotes: [
      {
        id: 'lote-1',
        nome: 'Lote 01 - Licenças de Software',
        itens: [
          { id: 'item-1', descricao: 'Licença de Sistema ERP', quantidade: 10, valorUnitarioEstimado: 5000, statusParticipacao: 'vencedor', origem: 'pncp', resultadoOficial: 'vencedor' },
          { id: 'item-2', descricao: 'Módulo Fiscal', quantidade: 10, valorUnitarioEstimado: 3000, statusParticipacao: 'vencedor', origem: 'pncp', resultadoOficial: 'vencedor' }
        ]
      }
    ]
  },
  {
    id: 'op-03',
    titulo: 'Prestação de Serviços de TI por Item',
    orgao: 'Secretaria de Educação do Ceará',
    modalidade: 'Dispensa Eletrônica',
    tipoJulgamento: 'item',
    valorTotal: 45000.00,
    dataLimite: '2026-06-25',
    itens: [
      { id: 'item-3', descricao: 'Suporte Técnico Presencial', quantidade: 5, valorUnitarioEstimado: 4000, statusParticipacao: 'interesse', origem: 'manual' },
      { id: 'item-4', descricao: 'Consultoria Cloud', quantidade: 2, valorUnitarioEstimado: 12500, statusParticipacao: 'nao_selecionado', origem: 'manual' }
    ]
  }
];
