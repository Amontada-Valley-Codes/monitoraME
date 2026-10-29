'use client';

import { useCompanyAccess } from '../hooks/use-company-access';
import { IdentificationStep } from './identification-step';
import { ReviewStep } from './review-step';
import { DocumentsStep } from './documents-step';

const STEPS = ['Identificação CNPJ', 'Revisão Cadastral', 'Cartão CNPJ'];

export function CompanyAccessShell() {
  const { currentStep, prevStep, registration, setRegistration, lookupNotice, idempotencyKey, created, startWith, markCreated, finish } = useCompanyAccess();

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <div className="mb-8">
        <nav aria-label="Progresso do cadastro" className="flex items-center justify-between">
          {STEPS.map((label, index) => (
            <div key={label} className="contents">
              {index > 0 && <div className="flex-1 h-0.5 mx-4 bg-border" />}
              <div
                className={`flex items-center space-x-2 ${currentStep >= index + 1 ? 'text-primary font-semibold' : 'text-muted-foreground'}`}
                aria-current={currentStep === index + 1 ? 'step' : undefined}
              >
                <span className="w-8 h-8 rounded-full border flex items-center justify-center text-sm">{index + 1}</span>
                <span className="hidden sm:inline">{label}</span>
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="bg-card border rounded-lg p-6 shadow-sm">
        {currentStep === 1 && <IdentificationStep initialCnpj={registration.cnpj} onContinue={startWith} />}
        {currentStep === 2 && (
          <ReviewStep
            key={registration.cnpj}
            data={registration}
            notice={lookupNotice}
            idempotencyKey={idempotencyKey}
            onChange={setRegistration}
            onCreated={markCreated}
            onPrev={prevStep}
          />
        )}
        {currentStep === 3 && <DocumentsStep created={created} onFinish={finish} />}
      </div>
    </div>
  );
}
