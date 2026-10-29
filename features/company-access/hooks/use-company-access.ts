'use client';

import { useCallback, useEffect, useState } from 'react';
import { emptyRegistration, type CnpjLookupResult, type CompanyRegistrationInput, type RegistrationCompanySize } from '../domain/company-registration';
import type { CreatedCompany } from '../infrastructure/company-access-api';

const STORAGE_KEY = 'monitorame:company-registration';

export type LookupNotice = Omit<CnpjLookupResult, 'registration'> | null;
export type CreatedRegistration = { company: CreatedCompany; cnpj: string; companySize: RegistrationCompanySize };
type Persisted = { idempotencyKey: string; created: CreatedRegistration | null };

const newKey = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

function readPersisted(): Persisted | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Persisted) : null;
  } catch {
    return null;
  }
}

export function useCompanyAccess() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [registration, setRegistration] = useState<CompanyRegistrationInput>(() => emptyRegistration());
  const [lookupNotice, setLookupNotice] = useState<LookupNotice>(null);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [created, setCreated] = useState<CreatedRegistration | null>(null);

  useEffect(() => {
    // Retoma uma empresa já criada nesta sessão do navegador para não duplicar o cadastro.
    const persisted = readPersisted();
    /* eslint-disable react-hooks/set-state-in-effect */
    setIdempotencyKey(persisted?.idempotencyKey ?? newKey());
    if (persisted?.created) {
      setCreated(persisted.created);
      setCurrentStep(3);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!idempotencyKey) return;
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ idempotencyKey, created } satisfies Persisted)); } catch { /* sem persistência */ }
  }, [idempotencyKey, created]);

  const startWith = useCallback((cnpj: string, lookup: CnpjLookupResult | null) => {
    setRegistration(lookup ? lookup.registration : emptyRegistration(cnpj));
    setLookupNotice(lookup ? { registrationStatus: lookup.registrationStatus, anonymized: lookup.anonymized, missingFields: lookup.missingFields } : null);
    setCurrentStep(2);
  }, []);

  const markCreated = useCallback((value: CreatedRegistration) => {
    setCreated(value);
    setCurrentStep(3);
  }, []);

  const finish = useCallback(() => {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* nada a limpar */ }
  }, []);

  return {
    currentStep,
    prevStep: () => setCurrentStep((step) => Math.max(step - 1, 1)),
    registration,
    setRegistration,
    lookupNotice,
    idempotencyKey,
    created,
    startWith,
    markCreated,
    finish,
  };
}
