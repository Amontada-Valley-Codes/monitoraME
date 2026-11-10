import { describe, expect, it } from 'vitest';
import { hasActiveOpportunityPlan, hasOpportunityFeature, hasOpportunityPermission, permissionsForAccess, toOpportunityAccessDto } from './access-policy';

describe('política de apresentação do acesso a Oportunidades', () => {
  it('espelha permissões de owner e gerente do guard backend', () => {
    const expected = ['OPPORTUNITIES_READ', 'OPPORTUNITIES_SAVE', 'OPPORTUNITIES_ARCHIVE', 'OPPORTUNITIES_ASSIGN', 'OPPORTUNITIES_STAGE_MOVE', 'OPPORTUNITIES_BLOCK', 'OPPORTUNITY_STAGES_MANAGE', 'MATCHING_READ', 'MATCHING_SUBMIT', 'MATCHING_MANAGE', 'ACTIVITY_READ'];
    expect(permissionsForAccess('COMPANY_OWNER', null)).toEqual(expected);
    expect(permissionsForAccess('COMPANY_MEMBER', 'GERENTE')).toEqual(expected);
  });

  it('limita colaborador a leitura, salvar/arquivar e leitura de matching', () => {
    const permissions = permissionsForAccess('COMPANY_MEMBER', 'COLABORADOR');
    expect(permissions).toEqual(['OPPORTUNITIES_READ', 'OPPORTUNITIES_SAVE', 'OPPORTUNITIES_ARCHIVE', 'MATCHING_READ']);
    expect(hasOpportunityPermission({ accountRole: 'COMPANY_MEMBER', memberRole: 'COLABORADOR', plan: 'TEAMS', subscriptionStatus: 'ACTIVE', features: ['OPPORTUNITIES'], permissions }, 'OPPORTUNITIES_ARCHIVE')).toBe(true);
    expect(hasOpportunityPermission({ accountRole: 'COMPANY_MEMBER', memberRole: 'COLABORADOR', plan: 'TEAMS', subscriptionStatus: 'ACTIVE', features: ['OPPORTUNITIES'], permissions }, 'OPPORTUNITIES_STAGE_MOVE')).toBe(false);
  });

  it('monta o DTO de acesso sem companyId usando o perfil autenticado', () => {
    const access = toOpportunityAccessDto({
      currentUser: { role: 'COMPANY_MEMBER', memberRole: 'GERENTE' },
      subscription: { plan: 'TEAMS', status: 'ACTIVE', features: ['OPPORTUNITIES'] },
    });
    expect(access).toMatchObject({ accountRole: 'COMPANY_MEMBER', memberRole: 'GERENTE', plan: 'TEAMS', subscriptionStatus: 'ACTIVE', features: ['OPPORTUNITIES'] });
    expect(access).not.toHaveProperty('companyId');
    expect(hasOpportunityFeature(access)).toBe(true);
    expect(hasActiveOpportunityPlan(access)).toBe(true);
  });

  it('não concede feature sem assinatura ACTIVE que inclua oportunidades', () => {
    const access = { accountRole: 'COMPANY_OWNER' as const, memberRole: null, plan: 'INDIVIDUAL' as const, subscriptionStatus: 'PAST_DUE', features: [], permissions: permissionsForAccess('COMPANY_OWNER', null) };
    expect(hasOpportunityFeature(access)).toBe(false);
    expect(hasActiveOpportunityPlan(access)).toBe(false);
  });
});
