'use client';

import Link from 'next/link';
import { AlertCircle, ArrowRight, BarChart3, Building2, CheckCircle2, Landmark, Loader2, Radar, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCents } from '@/features/admin/billing/schemas';
import { LOGIN_PATH } from '@/shared/auth/config';
import { saveReturnTo } from '@/shared/auth/return-to';
import { planAvailability, planName, SUBSCRIPTION_PROFILES, type SubscriptionProfile } from '../profiles';
import { PRESENTATION_PAYMENT_MODE } from '../presentation-mode';
import { usePlans, useSubscription } from '../use-subscription';

const CHOICE_PATH = '/assinatura';

const COMPANY_REGISTRATION_PATH = '/request-access/company';

const PROFILE_ICONS = { gestor: Landmark, empresa: Building2 } as const;
const MODULE_ICONS = { gestor: BarChart3, empresa: Radar } as const;

const nextStep: Record<SubscriptionProfile, { href: string; label: string; hint: string }> = {
  gestor: { href: '/assinatura/pagamento?perfil=gestor', label: 'Continuar para o pagamento', hint: 'Você segue direto para o pagamento.' },
  empresa: { href: COMPANY_REGISTRATION_PATH, label: 'Cadastrar empresa', hint: 'Primeiro você cadastra a empresa e depois segue para o pagamento.' },
};

/** Escolha de perfil antes do pagamento: cada perfil libera um módulo da plataforma. */
export function ProfileChoice() {
  const plans = usePlans();
  const { subscription, isLoading, can } = useSubscription();
  const failure = plans.data?.source === 'demo' ? plans.data : null;

  return (
    <section className="mx-auto max-w-4xl" aria-labelledby="profile-choice-title">
      <div className="mx-auto max-w-2xl space-y-3 text-center">
        <h1 id="profile-choice-title" className="text-3xl font-bold tracking-tight md:text-4xl">Como você vai usar o MonitoraME?</h1>
        <p className="text-sm leading-6 text-muted-foreground md:text-base">Escolha o perfil da sua conta. Ele define o módulo liberado após a confirmação do pagamento.</p>
      </div>
      {PRESENTATION_PAYMENT_MODE && (
        <Alert className="mx-auto mt-6 max-w-2xl">
          <AlertCircle />
          <AlertTitle>Apresentação: pagamento simulado</AlertTitle>
          <AlertDescription>Os valores são ilustrativos. Nenhuma cobrança ou assinatura real será criada.</AlertDescription>
        </Alert>
      )}
      {subscription && (
        <p className="mx-auto mt-6 flex w-fit items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm" role="status">
          <CheckCircle2 className="size-4 text-success" aria-hidden />
          Plano atual: <strong>{planName(plans.data, subscription.planCode)}</strong>
        </p>
      )}

      {failure && (
        <Alert variant="destructive" className="mx-auto mt-6 max-w-2xl">
          <AlertCircle />
          <AlertTitle>Não foi possível carregar os planos</AlertTitle>
          <AlertDescription>
            {failure.status === 401 ? 'Sua sessão expirou. Entre novamente para ver os planos e contratar.' : failure.message}
            {failure.status === 401 ? (
              <Button asChild size="sm" variant="outline" className="mt-2">
                <Link href={LOGIN_PATH} onClick={() => saveReturnTo(CHOICE_PATH)}>Entrar novamente</Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" className="mt-2" onClick={() => void plans.refetch()} disabled={plans.isFetching}>
                {plans.isFetching ? <Loader2 className="animate-spin" /> : <RefreshCw />}
                Tentar novamente
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {(Object.keys(SUBSCRIPTION_PROFILES) as SubscriptionProfile[]).map((profile) => {
          const config = SUBSCRIPTION_PROFILES[profile];
          const Icon = PROFILE_ICONS[profile];
          const ModuleIcon = MODULE_ICONS[profile];
          const availability = planAvailability(plans.data, profile);
          const active = can(config.entitlement);
          const step = PRESENTATION_PAYMENT_MODE && profile === 'empresa'
            ? { href: '/assinatura/pagamento?perfil=empresa', label: 'Simular pagamento', hint: 'Demonstração sem cobrança ou cadastro de empresa.' }
            : nextStep[profile];
          const canContinue = availability.status === 'available' && (PRESENTATION_PAYMENT_MODE || !isLoading);

          return (
            <Card key={profile} className="flex flex-col gap-5 p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-6" aria-hidden />
                </div>
                {active && <Badge>Ativo</Badge>}
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-semibold tracking-tight">{config.label}</h2>
                <p className="text-sm leading-6 text-muted-foreground">{config.description}</p>
              </div>
              <p className="flex items-center gap-2 text-sm font-medium">
                <ModuleIcon className="size-4 text-primary" aria-hidden />
                Libera o {config.module}
              </p>
              <div className="mt-auto space-y-3 border-t pt-5">
                {availability.status === 'loading' ? (
                  <Skeleton className="h-7 w-32" />
                ) : availability.status === 'available' ? (
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                    <span><strong className="metric text-2xl text-foreground">{formatCents(availability.price.amountInCents)}</strong> /{availability.price.interval === 'year' ? 'ano' : 'mês'}</span>
                  </p>
                ) : (
                  <p className="text-sm font-medium text-muted-foreground">
                    {availability.status === 'error' ? 'Valor indisponível no momento' : 'Plano indisponível no momento'}
                  </p>
                )}
                {active ? (
                  <Button asChild className="w-full" variant="outline">
                    <Link href={config.modulePath}>Acessar o {config.module} <ArrowRight data-icon="inline-end" /></Link>
                  </Button>
                ) : canContinue ? (
                  <Button asChild className="w-full">
                    <Link href={step.href}>{step.label} <ArrowRight data-icon="inline-end" /></Link>
                  </Button>
                ) : (
                  <Button className="w-full" disabled>
                    {step.label} <ArrowRight data-icon="inline-end" />
                  </Button>
                )}
                {!active && (
                  <p className="text-xs text-muted-foreground">
                    {availability.status === 'unavailable' ? 'Esta assinatura ainda não está no catálogo. Tente novamente mais tarde ou fale com o suporte.' : step.hint}
                  </p>
                )}
              </div>
            </Card>
          );
        })}
      </div>

    </section>
  );
}
