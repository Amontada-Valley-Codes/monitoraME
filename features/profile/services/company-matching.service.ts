import { apiRequest } from '@/lib/http/api-client';

export type Cnae = { code: string; description: string };
export type CompanyProfileDto = {
  companyId: string;
  legalName: string;
  tradeName: string | null;
  cnpj: string;
  companySize: 'MEI' | 'ME' | 'EPP' | 'DEMAIS';
  primaryCnae: Cnae | null;
  secondaryCnaes: Cnae[];
  currentUser: { role: 'COMPANY_OWNER' | 'COMPANY_MEMBER'; memberRole: 'COLABORADOR' | 'GERENTE' | null };
  subscription: { plan: 'INDIVIDUAL' | 'TEAMS' | null; status: string | null; features: string[] };
  updatedAt: string;
};
export type Offering = { id?: string; description: string; keywords: string[]; createdAt?: string; updatedAt?: string };
export type Region = { ibgeCode: string | null; uf: string };
export type MatchingProfileDto = {
  companyId: string;
  description: string | null;
  cnaePrimaryCode: string;
  cnaeSecondaryCodes: string[];
  productsAndServices: Offering[];
  regions: Region[];
  modalities: string[];
  version: number;
  updatedAt: string;
};
export type OfferingsDto = { items: Offering[]; updatedAt: string };
export type PreferencesDto = { regions: Region[]; modalities: string[]; updatedAt: string };

export const companyMatchingResources = {
  profile: '/api/companies/me/profile',
  matchingProfile: '/api/companies/me/matching-profile',
  offerings: '/api/companies/me/matching-offerings',
  preferences: '/api/companies/me/matching-preferences',
  access: '/api/opportunities/access',
} as const;

export const companyMatchingService = {
  getProfile: () => apiRequest<CompanyProfileDto>(companyMatchingResources.profile),
  patchProfile: (body: { primaryCnaeCode?: string; secondaryCnaeCodes?: string[] }) => apiRequest<{ profile: CompanyProfileDto; changedFields: string[]; updatedAt: string }>(companyMatchingResources.profile, { method: 'PATCH', body }),
  getMatchingProfile: () => apiRequest<MatchingProfileDto>(companyMatchingResources.matchingProfile),
  submitMatchingProfile: () => apiRequest<{ jobId: string; status: 'QUEUED' | 'PROCESSING' | 'FAILED'; profileVersion: number }>('/api/opportunities/matching-profile/submit', { method: 'POST' }),
  patchMatchingProfile: (body: { description?: string | null; productsAndServices?: Array<{ description: string; keywords: string[] }>; regions?: Region[]; modalities?: string[] }) => apiRequest<MatchingProfileDto>(companyMatchingResources.matchingProfile, { method: 'PATCH', body }),
  getOfferings: () => apiRequest<OfferingsDto>(companyMatchingResources.offerings),
  replaceOfferings: (items: Array<{ description: string; keywords: string[] }>) => apiRequest<OfferingsDto>(companyMatchingResources.offerings, { method: 'PATCH', body: { items } }),
  getPreferences: () => apiRequest<PreferencesDto>(companyMatchingResources.preferences),
  patchPreferences: (body: { regions?: Region[]; modalities?: string[] }) => apiRequest<PreferencesDto>(companyMatchingResources.preferences, { method: 'PATCH', body }),
};
