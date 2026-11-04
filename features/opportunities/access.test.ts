import { describe, expect, it } from 'vitest';

import { isPublicOpportunitiesPath } from './access';

describe('acesso público às oportunidades', () => {
  it.each([
    '/oportunidades',
    '/oportunidades/',
    '/oportunidades/perfil',
    '/oportunidades/perfil/',
  ])('libera a rota pública em %s', (pathname) => {
    expect(isPublicOpportunitiesPath(pathname)).toBe(true);
  });

  it.each([
    '/oportunidades/edital-123',
    '/oportunidades/compativeis',
    '/oportunidades/carteira',
    '/oportunidades/salvos',
    '/oportunidades/notificacoes',
  ])('mantém a área restrita em %s', (pathname) => {
    expect(isPublicOpportunitiesPath(pathname)).toBe(false);
  });
});
