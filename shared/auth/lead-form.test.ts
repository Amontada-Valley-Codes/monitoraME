import { describe, expect, it } from 'vitest';

import { LEAD_FORM_DEFAULTS, toOnboardingRequest } from './lead-form';

const lead = { name: 'Luiz Artur', email: 'luiz@example.com', phone: '+55 (88) 99999-9999', municipalityTceCode: '010' };

describe('toOnboardingRequest', () => {
  it('começa sem consentimento de contato por e-mail', () => {
    expect(LEAD_FORM_DEFAULTS.emailContactConsent).toBe(false);
  });

  it('envia o consentimento marcado e o telefone normalizado', () => {
    expect(toOnboardingRequest({ ...lead, emailContactConsent: true })).toEqual({
      name: 'Luiz Artur',
      email: 'luiz@example.com',
      phone: '88999999999',
      municipalityTceCode: '010',
      emailContactConsent: true,
    });
  });

  it('envia false explícito quando a caixa não foi marcada', () => {
    expect(toOnboardingRequest({ ...lead, emailContactConsent: false }).emailContactConsent).toBe(false);
  });

  it('não repassa campos fora do contrato do backend', () => {
    const values = { ...lead, emailContactConsent: true, cpf: '52998224725' } as Parameters<typeof toOnboardingRequest>[0];
    expect(Object.keys(toOnboardingRequest(values)).sort()).toEqual(['email', 'emailContactConsent', 'municipalityTceCode', 'name', 'phone']);
  });
});
