import { Suspense, type ReactNode } from 'react';
import { Providers } from '@/app/providers';
import { EntitlementGate } from '@/features/subscriptions/components/entitlement-gate';
import { OpportunityDemoProvider } from '@/features/opportunities/notification-context';
import { OpportunityShell } from '@/features/opportunities/components/opportunity-sidebar';
import { CompleteAccountGate } from '@/shared/auth/complete-account-gate';
import { LeadCtaProvider } from '@/shared/auth/lead-cta-context';
import { SessionProvider } from '@/shared/auth/session-context';

// The gates replace their children while the session and subscription load or when access is missing,
// so descendant segments cannot always be rendered during instant-navigation validation.
export const instant = false;

const OPPORTUNITIES_FEATURE = {
  name: 'Oportunidades de licitação',
  description: 'Encontre editais do PNCP compatíveis com o seu negócio, acompanhe prazos e organize a carteira de oportunidades.',
};

export default function OpportunitiesLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <SessionProvider>
        <LeadCtaProvider>
          <Suspense fallback={<OpportunitiesLayoutLoading />}>
            <CompleteAccountGate>
              <EntitlementGate entitlement="OPPORTUNITIES" feature={OPPORTUNITIES_FEATURE} standalone>
                <OpportunityDemoProvider>
                  <OpportunityShell>{children}</OpportunityShell>
                </OpportunityDemoProvider>
              </EntitlementGate>
            </CompleteAccountGate>
          </Suspense>
        </LeadCtaProvider>
      </SessionProvider>
    </Providers>
  );
}

function OpportunitiesLayoutLoading() {
  return <div className="h-dvh animate-pulse bg-muted" />;
}
