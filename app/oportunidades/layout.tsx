import { Suspense, type ReactNode } from 'react';

import { Providers } from '@/app/providers';
import { OpportunitiesAccessBoundary } from '@/features/opportunities/opportunities-access-boundary';
import { LeadCtaProvider } from '@/shared/auth/lead-cta-context';
import { SessionProvider } from '@/shared/auth/session-context';

// O boundary varia conforme a rota e pode substituir os filhos enquanto sessão e assinatura carregam.
export const instant = false;

export default function OpportunitiesLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <SessionProvider>
        <LeadCtaProvider>
          <Suspense fallback={<OpportunitiesLayoutLoading />}>
            <OpportunitiesAccessBoundary>{children}</OpportunitiesAccessBoundary>
          </Suspense>
        </LeadCtaProvider>
      </SessionProvider>
    </Providers>
  );
}

function OpportunitiesLayoutLoading() {
  return <div className="h-dvh animate-pulse bg-muted" />;
}
