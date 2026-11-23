export type Explanation = { code: string; description?: string; evidence?: string };
export type Evidence = { criterion: string; details: string };

const reasons: Record<string, { title: string; description: string }> = {
  CATEGORY_MATCH: { title: 'Área de atuação', description: 'A categoria da contratação se relaciona com as atividades da empresa.' },
  OBJECT_MATCH: { title: 'Descrição do edital', description: 'O objeto da contratação tem relação com o que a empresa oferece.' },
  ITEMS_MATCH: { title: 'Itens da contratação', description: 'Há itens relacionados aos produtos ou serviços da empresa.' },
  CNAE_MATCH: { title: 'Atividade econômica', description: 'As atividades econômicas cadastradas foram consideradas na comparação.' },
  DELIVERY_MATCH: { title: 'Local de entrega', description: 'O local de entrega foi considerado compatível pelo serviço de matching.' },
};

export function explanations(value: unknown): Explanation[] {
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is Explanation =>
    entry !== null && typeof entry === 'object' && typeof entry.code === 'string');
}

export function evidenceItems(value: unknown): Evidence[] {
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is Evidence =>
    entry !== null && typeof entry === 'object' && typeof entry.criterion === 'string' && typeof entry.details === 'string');
}

export function explainReason(code: string) {
  return reasons[code] ?? { title: 'Outro critério', description: 'Este critério foi considerado pelo serviço de matching.' };
}

export function explainEvidence(item: Evidence) {
  const details = item.details;
  switch (item.criterion) {
    case 'eligibility_status': {
      const status = details.match(/Situação usada no gate:\s*([^;.]*)/i)?.[1]?.trim();
      return { title: 'Situação do edital', description: status ? `Situação considerada na análise: ${status.toLocaleLowerCase('pt-BR')}.` : 'A situação do edital foi considerada na análise.' };
    }
    case 'eligibility_deadline': {
      const raw = details.match(/Prazo usado no gate:\s*([^;.\s]*)/i)?.[1];
      const date = raw ? new Date(raw) : null;
      return { title: 'Prazo do edital', description: date && !Number.isNaN(date.getTime()) ? `Prazo considerado na análise: ${new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(date)} (horário de Brasília).` : 'O prazo do edital foi considerado na análise.' };
    }
    case 'eligibility_company_size': {
      const size = details.match(/Porte da empresa:\s*([^;.]*)/i)?.[1]?.trim();
      const sourceMissing = /fonte do critério:\s*não informada/i.test(details);
      return { title: 'Porte da empresa', description: `${size ? `Porte considerado: ${size}.` : 'O porte da empresa foi considerado.'}${sourceMissing ? ' A fonte dessa informação não foi indicada.' : ''}` };
    }
    case 'category':
      return { title: 'Área de atuação', description: 'As categorias da empresa foram comparadas com as do edital.' };
    case 'object':
      return { title: 'Descrição do edital', description: 'O texto do objeto foi comparado com o perfil da empresa.' };
    case 'items':
      return { title: 'Itens da contratação', description: 'Os itens do edital foram comparados com os produtos e serviços da empresa.' };
    case 'cnae':
      return { title: 'Atividade econômica', description: 'Os CNAEs da empresa foram comparados com as categorias da contratação.' };
    case 'delivery':
      return { title: 'Local de entrega', description: 'O local de entrega foi considerado na comparação.' };
    default:
      return { title: 'Outro dado da análise', description: 'O serviço forneceu uma informação complementar para esta recomendação.' };
  }
}
