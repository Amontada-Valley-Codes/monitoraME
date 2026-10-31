'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { getPlanRestrictedFeature } from '@/shared/config/access';
import { EntitlementGate } from './entitlement-gate';

/** Aplica a assinatura do Módulo Analítico só às áreas restritas; a visão geral continua aberta. */
export function AnalyticsPlanGate({ children }: { children: ReactNode }) {
  const feature = getPlanRestrictedFeature(usePathname());
  if (!feature) return children;
  return (
    <EntitlementGate entitlement="ANALYTICS" feature={feature} backHref="/analitico" backLabel="Voltar à visão geral">
      {children}
    </EntitlementGate>
  );
}
