import { normalizeBrazilianPhone } from './phone';

/** Values shared by every lead capture form (landing CTA, municipal gate, /register/onboarding). */
export type LeadFormValues = {
  name: string;
  email: string;
  phone: string;
  /** Optional opt-in to future e-mail contact. The access link is sent either way. */
  emailContactConsent: boolean;
};

export const LEAD_FORM_DEFAULTS: LeadFormValues = { name: '', email: '', phone: '', emailContactConsent: false };

/** Body of POST /accounts/onboarding. */
export type OnboardingRequest = {
  name: string;
  email: string;
  phone: string;
  emailContactConsent: boolean;
};

export function toOnboardingRequest(values: LeadFormValues): OnboardingRequest {
  return {
    name: values.name,
    email: values.email,
    phone: normalizeBrazilianPhone(values.phone),
    emailContactConsent: values.emailContactConsent === true,
  };
}
