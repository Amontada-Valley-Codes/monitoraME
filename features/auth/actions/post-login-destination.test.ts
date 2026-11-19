import { describe, expect, it } from 'vitest';
import { postLoginDestination } from './post-login-destination';

function token(claims: Record<string, unknown>) {
  return `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;
}

describe('postLoginDestination', () => {
  it('envia a assinatura de oportunidades para o módulo correspondente', () => {
    expect(postLoginDestination(token({ role: 'COMPANY_OWNER', subscriptionPlan: 'OPPORTUNITIES', entitlements: ['OPPORTUNITIES'] }), '')).toBe('/oportunidades');
    expect(postLoginDestination(token({ role: 'COMPANY_MEMBER', subscriptionPlan: 'TEAMS', entitlements: ['TEAM_MANAGEMENT', 'OPPORTUNITIES'] }), null)).toBe('/oportunidades');
  });

  it('envia a assinatura de gestor para o módulo analítico', () => {
    expect(postLoginDestination(token({ role: 'PERSON', subscriptionPlan: 'ANALYTICS', entitlements: ['ANALYTICS'] }), '')).toBe('/analitico');
  });

  it('respeita destino explícito válido e mantém admin na administração', () => {
    const accessToken = token({ role: 'PERSON', entitlements: ['ANALYTICS'] });
    expect(postLoginDestination(accessToken, '/analitico/municipios')).toBe('/analitico/municipios');
    expect(postLoginDestination(accessToken, '/assinatura')).toBe('/assinatura');
    expect(postLoginDestination(token({ role: 'ADMIN', entitlements: ['OPPORTUNITIES'] }), '/oportunidades')).toBe('/admin');
  });

  it('mantém a escolha de perfil sem permissão e ignora destino inválido', () => {
    expect(postLoginDestination(token({ role: 'PERSON', entitlements: [] }), '')).toBe('/assinatura');
    expect(postLoginDestination(token({ role: 'PERSON', entitlements: ['OPPORTUNITIES'] }), 'https://evil.example')).toBe('/oportunidades');
    expect(postLoginDestination('invalid', null)).toBe('/assinatura');
  });
});
