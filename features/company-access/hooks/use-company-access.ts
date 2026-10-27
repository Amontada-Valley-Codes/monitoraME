'use client';

import { useState } from 'react';
import { CompanyAccessRequest } from '../domain/entities';

export function useCompanyAccess(initialData?: CompanyAccessRequest) {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [request, setRequest] = useState<Partial<CompanyAccessRequest>>(initialData || {
    documents: [
      { id: 'doc-cartao-cnpj', name: 'Cartão CNPJ', required: true, status: 'PENDENTE' }
    ]
  });

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 3));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  return {
    currentStep,
    nextStep,
    prevStep,
    request,
    setRequest,
  };
}
