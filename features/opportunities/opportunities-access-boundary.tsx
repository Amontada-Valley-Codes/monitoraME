'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { EntitlementGate } from '@/features/subscriptions/components/entitlement-gate';
import { CompleteAccountGate } from '@/shared/auth/complete-account-gate';
import { isPublicOpportunitiesPath } from './access';
import { OpportunityShell } from './components/opportunity-sidebar';
import { OpportunityDemoProvider } from './notification-context';

const OPPORTUNITIES_FEATURE = {
  name: 'Oportunidades de licitação',
  description: 'Encontre editais do PNCP compatíveis com o seu negócio, acompanhe prazos e organize a carteira de oportunidades.',
};

export function OpportunitiesAccessBoundary({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const content = <OpportunityDemoProvider><OpportunityShell>{children}</OpportunityShell></OpportunityDemoProvider>;

  if (isPublicOpportunitiesPath(pathname)) return content;

  return (
    <CompleteAccountGate>
      <EntitlementGate entitlement="OPPORTUNITIES" feature={OPPORTUNITIES_FEATURE} standalone>
        {content}
      </EntitlementGate>
    </CompleteAccountGate>
  );
}
