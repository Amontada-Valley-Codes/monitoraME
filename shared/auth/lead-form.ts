import { normalizeBrazilianPhone } from './phone';

/** Values shared by every lead capture form (landing CTA, municipal gate, /register/onboarding). */
export type LeadFormValues = {
  name: string;
  municipalityTceCode: string;
  email: string;
  phone: string;
  /** Optional opt-in to future e-mail contact. The access link is sent either way. */
  emailContactConsent: boolean;
};

export const LEAD_FORM_DEFAULTS: LeadFormValues = { name: '', email: '', phone: '', municipalityTceCode: '', emailContactConsent: false };

/** Body of POST /accounts/onboarding. */
export type OnboardingRequest = {
  name: string;
  municipalityTceCode: string;
  email: string;
  phone: string;
  emailContactConsent: boolean;
};

export function toOnboardingRequest(values: LeadFormValues): OnboardingRequest {
  return {
    name: values.name,
    municipalityTceCode: values.municipalityTceCode,
    email: values.email,
    phone: normalizeBrazilianPhone(values.phone),
    emailContactConsent: values.emailContactConsent === true,
  };
}
