export type AdminDirectoryPage<T> = {
  data: T[];
  meta: { page: number; perPage: number; total: number; totalPages: number };
};

export type AdminDirectoryCompany = {
  id: string;
  cnpj: string;
  legalName: string;
  tradeName: string | null;
  companySize: 'MEI' | 'ME' | 'EEP' | 'GOV';
  status: 'ONBOARDING' | 'ACTIVE' | 'BLOCKED' | 'SUSPENDED' | 'INACTIVE';
  createdAt: string;
  activeSubscription: { planCode: 'ANALYTICS' | 'OPPORTUNITIES' | 'BUNDLE' | 'TEAMS'; currentPeriodEnd: string | null } | null;
};

export type AdminDirectoryAccount = {
  id: string;
  name: string;
  email: string;
  role: 'PERSON' | 'ADMIN' | 'REVIEWER' | 'COMPANY_OWNER' | 'COMPANY_MANAGER' | 'COMPANY_MEMBER';
  status: 'ONBOARDING' | 'ACTIVE' | 'BLOCKED' | 'SUSPENDED' | 'DISABLED';
  companyId: string | null;
  createdAt: string;
};

export type AdminDirectoryLead = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
};

export type AdminDirectoryResource = 'companies' | 'accounts' | 'leads';
export type AdminDirectorySubscription = 'all' | 'active' | 'none';
