import type { OpportunityAccessDto, OpportunityAccessProfileDto, OpportunityPermission } from './access-types';

const ownerAndManagerPermissions: OpportunityPermission[] = [
  'OPPORTUNITIES_READ',
  'OPPORTUNITIES_SAVE',
  'OPPORTUNITIES_ARCHIVE',
  'OPPORTUNITIES_ASSIGN',
  'OPPORTUNITIES_STAGE_MOVE',
  'OPPORTUNITIES_BLOCK',
  'OPPORTUNITY_STAGES_MANAGE',
  'MATCHING_READ',
  'MATCHING_SUBMIT',
  'MATCHING_MANAGE',
  'ACTIVITY_READ',
];

const collaboratorPermissions: OpportunityPermission[] = [
  'OPPORTUNITIES_READ',
  'OPPORTUNITIES_SAVE',
  'OPPORTUNITIES_ARCHIVE',
  'MATCHING_READ',
];

/** Espelha a matriz documentada em backend/src/infra/http/opportunities/opportunity-access.ts. */
export function permissionsForAccess(
  accountRole: OpportunityAccessDto['accountRole'],
  memberRole: OpportunityAccessDto['memberRole'],
): OpportunityPermission[] {
  if (accountRole === 'COMPANY_OWNER' || memberRole === 'GERENTE') return [...ownerAndManagerPermissions];
  return [...collaboratorPermissions];
}

export function toOpportunityAccessDto(profile: OpportunityAccessProfileDto, developmentBypass = false): OpportunityAccessDto {
  const { role, memberRole } = profile.currentUser;
  return {
    developmentBypass,
    accountRole: role,
    memberRole,
    plan: profile.subscription.plan,
    subscriptionStatus: profile.subscription.status,
    features: profile.subscription.features,
    permissions: permissionsForAccess(role, memberRole),
  };
}

export function hasOpportunityPermission(
  access: OpportunityAccessDto | null | undefined,
  permission: OpportunityPermission,
): boolean {
  return Boolean(access?.permissions.includes(permission));
}

export function hasOpportunityFeature(access: OpportunityAccessDto | null | undefined): boolean {
  return Boolean(access?.features.includes('OPPORTUNITIES'));
}

export function hasActiveOpportunityPlan(access: OpportunityAccessDto | null | undefined): boolean {
  return Boolean(access?.plan && access.subscriptionStatus === 'ACTIVE' && hasOpportunityFeature(access));
}

export function hasActivePaidPlan(access: OpportunityAccessDto | null | undefined): boolean {
  return Boolean(access?.plan && access.subscriptionStatus === 'ACTIVE');
}

export function requiredOpportunityPermission(pathname: string): OpportunityPermission {
  if (pathname.startsWith('/oportunidades/perfil')) return 'MATCHING_READ';
  return 'OPPORTUNITIES_READ';
}
