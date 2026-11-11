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

export const companyMatchingService = {
  getProfile: () => apiRequest<CompanyProfileDto>('/api/companies/me/profile'),
  patchProfile: (body: { primaryCnaeCode?: string; secondaryCnaeCodes?: string[] }) => apiRequest<{ profile: CompanyProfileDto; changedFields: string[]; updatedAt: string }>('/api/companies/me/profile', { method: 'PATCH', body }),
  getMatchingProfile: () => apiRequest<MatchingProfileDto>('/api/companies/me/matching-profile'),
  patchMatchingProfile: (body: { description?: string | null }) => apiRequest<unknown>('/api/companies/me/matching-profile', { method: 'PATCH', body }),
  getOfferings: () => apiRequest<OfferingsDto>('/api/companies/me/matching-offerings'),
  replaceOfferings: (items: Array<{ description: string; keywords: string[] }>) => apiRequest<OfferingsDto>('/api/companies/me/matching-offerings', { method: 'PATCH', body: { items } }),
  getPreferences: () => apiRequest<PreferencesDto>('/api/companies/me/matching-preferences'),
  patchPreferences: (body: { regions?: Region[]; modalities?: string[] }) => apiRequest<PreferencesDto>('/api/companies/me/matching-preferences', { method: 'PATCH', body }),
};
