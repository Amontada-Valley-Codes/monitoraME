'use client';

import { Suspense, type ReactNode } from 'react';
import Link from 'next/link';
import { Providers } from '@/app/providers';
import { Skeleton } from '@/components/ui/skeleton';
import { CompleteAccountGate } from '@/shared/auth/complete-account-gate';
import { LeadCtaProvider } from '@/shared/auth/lead-cta-context';
import { SessionProvider } from '@/shared/auth/session-context';
import { Logo } from '@/shared/components/logo';

/** Estrutura das telas de assinatura: exige conta concluída antes de escolher perfil ou pagar. */
export function SubscriptionShell({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <SessionProvider>
        <LeadCtaProvider>
          <div className="min-h-svh bg-secondary/30">
            <header className="border-b bg-background">
              <div className="container mx-auto flex h-14 items-center px-4">
                <Link href="/" aria-label="MonitoraME — página inicial">
                  <Logo className="h-5 w-auto text-brand-ink" />
                </Link>
              </div>
            </header>
            <main className="container mx-auto px-4 py-10">
              <Suspense fallback={<ShellSkeleton />}>
                <CompleteAccountGate>{children}</CompleteAccountGate>
              </Suspense>
            </main>
          </div>
        </LeadCtaProvider>
      </SessionProvider>
    </Providers>
  );
}

function ShellSkeleton() {
  return <div className="mx-auto max-w-5xl space-y-4"><Skeleton className="h-10 w-72" /><Skeleton className="h-96 w-full rounded-2xl" /></div>;
}
