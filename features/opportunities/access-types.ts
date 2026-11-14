export type OpportunityPermission =
  | 'OPPORTUNITIES_READ'
  | 'OPPORTUNITIES_SAVE'
  | 'OPPORTUNITIES_ARCHIVE'
  | 'OPPORTUNITIES_ASSIGN'
  | 'OPPORTUNITIES_STAGE_MOVE'
  | 'OPPORTUNITIES_BLOCK'
  | 'OPPORTUNITY_STAGES_MANAGE'
  | 'MATCHING_READ'
  | 'MATCHING_SUBMIT'
  | 'MATCHING_MANAGE'
  | 'ACTIVITY_READ';

export type OpportunityAccessDto = {
  /** Bypass temporário de integração, validado pela sessão ADMIN e pelo perfil empresarial ativo no Backend. */
  developmentBypass: boolean;
  accountRole: 'COMPANY_OWNER' | 'COMPANY_MEMBER';
  memberRole: 'COLABORADOR' | 'GERENTE' | null;
  plan: 'INDIVIDUAL' | 'TEAMS' | null;
  subscriptionStatus: string | null;
  features: string[];
  permissions: OpportunityPermission[];
};

export type OpportunityAccessProfileDto = {
  currentUser: {
    role: 'COMPANY_OWNER' | 'COMPANY_MEMBER';
    memberRole: 'COLABORADOR' | 'GERENTE' | null;
  };
  subscription: {
    plan: 'INDIVIDUAL' | 'TEAMS' | null;
    status: string | null;
    features: string[];
  };
};
