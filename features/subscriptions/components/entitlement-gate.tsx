'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { AlertCircle, ArrowRight, BarChart3, LockKeyhole, Radar, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useSession } from '@/shared/auth/session-context';
import type { RestrictedFeature } from '@/shared/config/access';
import { resolveEntitlementAccess } from '../entitlement-access';
import { SUBSCRIPTION_PROFILES } from '../profiles';
import type { Entitlement } from '../types';
import { useSubscription } from '../use-subscription';
import { BrandHeader } from './subscription-shell';

const SUBSCRIPTION_PATH = '/assinatura';
const MODULE_ICONS = { ANALYTICS: BarChart3, OPPORTUNITIES: Radar } as const;

const moduleFor = (entitlement: Entitlement) =>
  Object.values(SUBSCRIPTION_PROFILES).find((profile) => profile.entitlement === entitlement)?.module ?? 'módulo';

type EntitlementGateProps = {
  entitlement: Entitlement;
  feature: RestrictedFeature;
  /** Destino do botão secundário, para a pessoa continuar no que é gratuito. */
  backHref?: string;
  backLabel?: string;
  /** Página própria com o cabeçalho da marca, para áreas que não têm layout em volta. */
  standalone?: boolean;
  children: ReactNode;
};

/** Libera a área conforme a assinatura confirmada no backend (GET /subscriptions/me). */
export function EntitlementGate({ entitlement, feature, backHref = '/', backLabel = 'Voltar ao início', standalone = false, children }: EntitlementGateProps) {
  const session = useSession();
  const { subscription, isLoading, isError, refetch } = useSubscription();
  const access = resolveEntitlementAccess({
    sessionStatus: session.status,
    accountRole: session.accountRole,
    subscription,
    subscriptionLoading: isLoading,
    subscriptionError: isError,
  }, entitlement);

  if (access === 'granted') return children;

  const content = access === 'loading' ? (
    <div className="mx-auto w-full max-w-xl space-y-4" role="status" aria-label="Verificando assinatura">
      <Skeleton className="h-12 w-12 rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  ) : access === 'error' ? (
    <Card role="alert" className="mx-auto w-full max-w-xl items-center gap-4 p-8 text-center">
      <AlertCircle className="size-8 text-destructive" aria-hidden />
      <h1 className="text-lg font-semibold">Não foi possível verificar sua assinatura</h1>
      <p className="text-sm text-muted-foreground">O acesso depende da confirmação no servidor. Tente novamente em instantes.</p>
      <Button variant="outline" onClick={() => void refetch()}><RefreshCw />Tentar novamente</Button>
    </Card>
  ) : (
    <LockedFeature entitlement={entitlement} feature={feature} backHref={backHref} backLabel={backLabel} />
  );

  if (!standalone) return <div className="px-4 py-8 sm:py-10">{content}</div>;
  return (
    <div className="min-h-svh bg-background">
      <BrandHeader />
      <main className="container mx-auto px-4 py-10 sm:py-16">{content}</main>
    </div>
  );
}

function LockedFeature({ entitlement, feature, backHref, backLabel }: { entitlement: Entitlement; feature: RestrictedFeature; backHref: string; backLabel: string }) {
  const Icon = MODULE_ICONS[entitlement];
  return (
    <Card className="mx-auto w-full max-w-xl gap-5 p-6 sm:p-8" aria-labelledby="entitlement-gate-title">
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-6" aria-hidden />
        </div>
        <Badge variant="outline" className="gap-1.5"><LockKeyhole className="size-3.5" aria-hidden />Recurso da assinatura</Badge>
      </div>
      <div className="space-y-2">
        <h1 id="entitlement-gate-title" className="text-xl font-semibold [word-spacing:0.08em] sm:text-2xl">{feature.name}</h1>
        <p className="text-sm leading-6 text-muted-foreground">{feature.description}</p>
      </div>
      <p className="text-sm font-medium">Disponível no {moduleFor(entitlement)}. O acesso é liberado após a confirmação do pagamento.</p>
      <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
        <Button asChild variant="outline" className="w-full sm:w-auto"><Link href={backHref}>{backLabel}</Link></Button>
        <Button asChild className="w-full sm:w-auto"><Link href={SUBSCRIPTION_PATH}>Ver planos <ArrowRight data-icon="inline-end" /></Link></Button>
      </div>
    </Card>
  );
}
