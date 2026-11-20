import source from './software-editais.fixture.json';
import type { Opportunity } from './types';

type SoftwareEdital = {
  id: string;
  objeto: string;
  orgao?: { razaoSocial?: string };
  unidade?: { municipioNome?: string; ufSigla?: string };
  modalidade?: string;
  url_oficial?: string;
  prazo_proposta_final?: string | null;
  data_publicacao?: string | null;
  derived_status?: string;
};

// Pontuação estável apenas para a demonstração; não representa avaliação do serviço de matching.
function demoScore(id: string) {
  const hash = [...id].reduce((value, character) => (value * 31 + character.charCodeAt(0)) % 997, 0);
  return 70 + (hash % 26);
}

export const softwareEditaisFallback: Opportunity[] = (source.dados as SoftwareEdital[]).map((edital): Opportunity => ({
  id: edital.id,
  organization: edital.orgao?.razaoSocial ?? 'Órgão público',
  title: edital.objeto,
  description: edital.objeto,
  modality: edital.modalidade ?? 'Modalidade não informada',
  estimatedValue: 0,
  openingDate: edital.data_publicacao ?? '',
  city: edital.unidade?.municipioNome ?? 'Município não informado',
  state: edital.unidade?.ufSigla ?? '--',
  source: 'PNCP',
  officialUrl: edital.url_oficial,
  closingDate: edital.prazo_proposta_final ?? '',
  matchScore: demoScore(edital.id),
  confidence: 0,
  matchReasons: ['Objeto relacionado a software'],
  relatedCnaes: [],
  status: edital.derived_status === 'ENCERRADA' || !edital.prazo_proposta_final || Date.parse(edital.prazo_proposta_final) <= Date.now() ? 'closed' : 'open',
})).sort((a, b) => b.matchScore - a.matchScore);
