import { describe, expect, it } from 'vitest';
import { evidenceItems, explainEvidence, explainReason, explanations } from './matching-explanations';

describe('explicações de recomendações', () => {
  it('apresenta os critérios conhecidos sem os códigos do Pipeline', () => {
    expect(explainReason('CATEGORY_MATCH').description).toContain('atividades da empresa');
    expect(explainEvidence({ criterion: 'category', details: 'Categorias do perfil comparadas às categorias do edital.' }).title).toBe('Área de atuação');
    expect(explainEvidence({ criterion: 'object', details: 'Objeto (peso 10%); lexical=0.0488' }).description).not.toContain('lexical');
  });

  it('converte o prazo UTC para o horário de Brasília', () => {
    expect(explainEvidence({ criterion: 'eligibility_deadline', details: 'Prazo usado no gate: 2026-12-02T12:59:00+00:00.' }).description).toContain('09:59');
  });

  it('preserva a ressalva quando a fonte do porte não foi informada', () => {
    expect(explainEvidence({ criterion: 'eligibility_company_size', details: 'Porte da empresa: EPP; fonte do critério: não informada.' }).description).toContain('fonte dessa informação não foi indicada');
  });

  it('ignora entradas incompletas sem derrubar a listagem', () => {
    expect(explanations([{ code: 'ITEMS_MATCH' }, null, { description: 'sem código' }])).toHaveLength(1);
    expect(evidenceItems([{ criterion: 'category', details: 'Comparação' }, { criterion: 'object' }])).toHaveLength(1);
  });
});
