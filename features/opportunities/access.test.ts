import { describe, expect, it } from 'vitest';

import { isPublicOpportunitiesPath } from './access';

describe('acesso público às oportunidades', () => {
  it.each([
    '/oportunidades',
    '/oportunidades/',
    '/oportunidades/edital/07954480000179-1-001756/2023',
    '/oportunidades/edital/07954480000179-1-001756/2023/anexos',
  ])('libera a rota pública em %s', (pathname) => {
    expect(isPublicOpportunitiesPath(pathname)).toBe(true);
  });

  it.each([
    '/oportunidades/edital-123',
    '/oportunidades/edital',
    '/oportunidades/compativeis',
    '/oportunidades/carteira',
    '/oportunidades/perfil',
    '/oportunidades/perfil/',
    '/oportunidades/salvos',
    '/oportunidades/notificacoes',
  ])('mantém a área restrita em %s', (pathname) => {
    expect(isPublicOpportunitiesPath(pathname)).toBe(false);
  });
});
