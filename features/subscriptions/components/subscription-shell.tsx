'use client';

import { Suspense, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Providers } from '@/app/providers';
import { Skeleton } from '@/components/ui/skeleton';
import { CompleteAccountGate } from '@/shared/auth/complete-account-gate';
import { LeadCtaProvider } from '@/shared/auth/lead-cta-context';
import { SessionProvider } from '@/shared/auth/session-context';

/** Estrutura das telas de assinatura: exige conta concluída antes de escolher perfil ou pagar. */
export function SubscriptionShell({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <SessionProvider>
        <LeadCtaProvider>
          <div className="min-h-svh bg-background">
            <BrandHeader />
            <main className="container mx-auto px-4 py-8 sm:py-10">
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

/** Cabeçalho com a marca usado nas telas de assinatura e nos avisos de acesso. */
export function BrandHeader() {
  return (
    <header className="border-b border-border/80 bg-background">
      <div className="container mx-auto flex h-16 items-center px-4">
        <Link href="/" aria-label="MonitoraME — página inicial" className="inline-flex h-11 items-center rounded-md px-1">
          <Image src="/brand/default-text-dark.svg" alt="" width={772} height={93} priority className="h-auto w-[206px] dark:hidden" />
          <Image src="/brand/light-horizontal-logo.svg" alt="" width={772} height={93} priority className="hidden h-auto w-[206px] dark:block" />
        </Link>
      </div>
    </header>
  );
}

function ShellSkeleton() {
  return <div className="mx-auto max-w-5xl space-y-4"><Skeleton className="h-10 w-72" /><Skeleton className="h-96 w-full rounded-2xl" /></div>;
}
