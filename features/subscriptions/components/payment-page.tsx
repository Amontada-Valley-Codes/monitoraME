'use client';

import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import type { StripeElementsOptions } from '@stripe/stripe-js';
import { AlertCircle, ArrowLeft, CalendarDays, Info, Loader2, LockKeyhole, RefreshCw, Users } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useTheme } from '@/components/theme-provider';
import { formatCents } from '@/features/admin/billing/schemas';
import { EmptyState } from '@/shared/components/states';
import { chargedPrice, isSubscriptionProfile, planForProfile, SUBSCRIPTION_PROFILES, type SubscriptionProfile } from '../profiles';
import { PRESENTATION_PAYMENT_MODE } from '../presentation-mode';
import { getStripe, STRIPE_PUBLISHABLE_KEY } from '../stripe-client';
import { checkoutIdempotencyKey, SubscriptionApiError, subscriptionsApi } from '../subscriptions-api';
import type { SubscriptionPlan, SubscriptionPrice } from '../types';
import { usePlans } from '../use-subscription';

const COMPANY_REGISTRATION_PATH = '/request-access/company';

export const returnPath =(planCode: string, status?: string) =>
  `/assinatura/retorno?plano=${encodeURIComponent(planCode)}${status ? `&redirect_status=${status}` : ''}`;

export function PaymentPage() {
  const searchParams = useSearchParams();
  const requested = searchParams.get('perfil');
  const profile: SubscriptionProfile = isSubscriptionProfile(requested) ? requested : 'gestor';
  const plans = usePlans();

  if (plans.isLoading) return <PaymentSkeleton />;

  const plan = plans.data ? planForProfile(plans.data.plans, profile) : null;
  const price = plan ? chargedPrice(plan) : null;
  if (!plans.data || !plan || !price) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <EmptyState title="Nenhum plano disponível para este perfil" description="O catálogo de planos ainda não oferece esta assinatura. Tente novamente mais tarde ou fale com o suporte." />
        <div className="flex justify-center"><Button asChild variant="outline"><Link href="/assinatura"><ArrowLeft />Voltar à escolha de perfil</Link></Button></div>
      </div>
    );
  }

  const demo = plans.data.source === 'demo' ? plans.data : null;
  const unavailable = demo
    ? demo.status === 401
      ? 'Entre na sua conta para contratar. Os planos abaixo são apenas demonstrativos.'
      : `${demo.message} Os planos abaixo são apenas demonstrativos e não podem ser contratados.`
    : !STRIPE_PUBLISHABLE_KEY
      ? 'O pagamento ainda não foi configurado neste ambiente. Defina a chave pública do Stripe para habilitar a contratação.'
      : null;

  return (
    <section className="mx-auto max-w-5xl" aria-labelledby="payment-title">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link href="/assinatura"><ArrowLeft />Escolha de perfil</Link>
      </Button>
      {PRESENTATION_PAYMENT_MODE ? (
        <PresentationPayment profile={profile} plan={plan} price={price} />
      ) : unavailable ? (
        <PaymentLayout profile={profile} plan={plan} price={price} demo={Boolean(demo)} notice={unavailable} />
      ) : (
        <StripePayment profile={profile} plan={plan} price={price} />
      )}
    </section>
  );
}

function PresentationPayment({ profile, plan, price }: { profile: SubscriptionProfile; plan: SubscriptionPlan; price: SubscriptionPrice }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  return (
    <PaymentLayout
      profile={profile}
      plan={plan}
      price={price}
      demo
      simulation
      submit={
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={submitting}
          onClick={() => {
            setSubmitting(true);
            router.push(`${returnPath(plan.code)}&redirect_status=simulated`);
          }}
        >
          {submitting ? <Loader2 className="animate-spin" /> : <LockKeyhole />}
          {submitting ? 'Concluindo simulação...' : 'Simular pagamento'}
        </Button>
      }
    >
      <Alert>
        <Info />
        <AlertTitle>Pagamento de demonstração</AlertTitle>
        <AlertDescription>Esta etapa é fictícia. Nenhum cartão será solicitado, nenhuma cobrança será feita e nenhuma assinatura será ativada.</AlertDescription>
      </Alert>
    </PaymentLayout>
  );
}

function StripePayment({ profile, plan, price }: { profile: SubscriptionProfile; plan: SubscriptionPlan; price: SubscriptionPrice }) {
  const { resolvedTheme } = useTheme();
  const options = useMemo<StripeElementsOptions>(() => ({
    mode: 'subscription',
    amount: price.amountInCents,
    currency: price.currency.toLowerCase(),
    locale: 'pt-BR',
    appearance: { theme: resolvedTheme === 'dark' ? 'night' : 'stripe', variables: { borderRadius: '8px' } },
  }), [price.amountInCents, price.currency, resolvedTheme]);

  return (
    <Elements stripe={getStripe()} options={options}>
      <StripePaymentForm profile={profile} plan={plan} price={price} />
    </Elements>
  );
}

/**
 * Valida os dados no Stripe, inicia o checkout no backend e confirma o pagamento.
 * O acesso não é liberado aqui: a tela de retorno aguarda a confirmação do webhook no backend.
 */
function StripePaymentForm({ profile, plan, price }: { profile: SubscriptionProfile; plan: SubscriptionPlan; price: SubscriptionPrice }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ready, setReady] = useState(false);
  const [needsCompany, setNeedsCompany] = useState(false);
  const sending = useRef(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stripe || !elements || sending.current) return;
    sending.current = true;
    setSubmitting(true);
    setError(null);
    setNeedsCompany(false);
    try {
      const submitted = await elements.submit();
      if (submitted.error) {
        setError(submitted.error.message ?? 'Revise os dados de pagamento.');
        return;
      }
      const { clientSecret } = await subscriptionsApi.checkout(plan.code, checkoutIdempotencyKey(plan.code));
      const confirmParams = { return_url: `${window.location.origin}${returnPath(plan.code)}` };
      const result = clientSecret.startsWith('seti_')
        ? await stripe.confirmSetup({ elements, clientSecret, confirmParams, redirect: 'if_required' })
        : await stripe.confirmPayment({ elements, clientSecret, confirmParams, redirect: 'if_required' });
      if (result.error) {
        setError(result.error.message ?? 'O pagamento não foi concluído. Revise os dados e tente novamente.');
        return;
      }
      const status = 'paymentIntent' in result ? result.paymentIntent.status : result.setupIntent.status;
      router.push(returnPath(plan.code, status === 'succeeded' ? 'succeeded' : 'processing'));
    } catch (err) {
      setNeedsCompany(err instanceof SubscriptionApiError && err.code === 'COMPANY_REQUIRED');
      setError(err instanceof Error ? err.message : 'Não foi possível iniciar o pagamento.');
    } finally {
      sending.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <PaymentLayout
        profile={profile}
        plan={plan}
        price={price}
        error={error}
        errorAction={needsCompany ? <Button asChild size="sm" variant="outline"><Link href={COMPANY_REGISTRATION_PATH}>Cadastrar empresa</Link></Button> : null}
        submit={
          <Button type="submit" size="lg" className="w-full" disabled={!stripe || !ready || submitting}>
            {submitting ? <Loader2 className="animate-spin" /> : <LockKeyhole />}
            {submitting ? 'Processando...' : 'Assinar'}
          </Button>
        }
      >
        {!ready && <Skeleton className="h-56 w-full" />}
        <PaymentElement options={{ layout: 'tabs' }} onReady={() => setReady(true)} onLoadError={() => setError('Não foi possível carregar o formulário de pagamento. Recarregue a página e tente novamente.')} />
      </PaymentLayout>
    </form>
  );
}

type PaymentLayoutProps = {
  profile: SubscriptionProfile;
  plan: SubscriptionPlan;
  price: SubscriptionPrice;
  demo?: boolean;
  simulation?: boolean;
  notice?: string;
  error?: string | null;
  errorAction?: ReactNode;
  submit?: ReactNode;
  children?: ReactNode;
};

/** Layout da cobrança: dados de pagamento à esquerda e resumo com o valor cobrado à direita. */
function PaymentLayout({ profile, plan, price, demo, simulation, notice, error, errorAction, submit, children }: PaymentLayoutProps) {
  const config = SUBSCRIPTION_PROFILES[profile];
  const cycle = price.interval === 'year' ? 'ano' : 'mês';

  return (
    <Card className="grid gap-0 overflow-hidden p-0 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-6 p-6 sm:p-8">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 id="payment-title" className="text-2xl font-bold tracking-tight">{simulation ? 'Simular assinatura' : 'Assinar'} {plan.name}</h1>
            {demo && <Badge variant="outline">Dados demonstrativos</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{plan.description}</p>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold">{simulation ? 'Perfil da demonstração' : 'Cobrança para'}</h2>
          <div className="rounded-lg border bg-muted/30 p-4 text-sm">
            <p className="font-medium">Conta conectada · {config.label}</p>
            <p className="mt-1 text-muted-foreground">
              {simulation
                ? 'Este perfil é usado apenas para demonstrar a jornada de assinatura.'
                : profile === 'empresa'
                  ? 'A cobrança fica vinculada à empresa cadastrada na sua conta.'
                  : 'A cobrança fica vinculada à sua conta de gestor público.'}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold">{simulation ? 'Simulação do pagamento' : 'Dados de pagamento'}</h2>
          {notice ? (
            <Alert>
              <Info />
              <AlertTitle>Pagamento indisponível</AlertTitle>
              <AlertDescription>{notice}</AlertDescription>
            </Alert>
          ) : children}
          {error && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Pagamento não concluído</AlertTitle>
              <AlertDescription>{error}{errorAction}</AlertDescription>
            </Alert>
          )}
        </div>
      </div>

      <aside className="flex flex-col gap-5 border-t bg-muted/40 p-6 sm:p-8 lg:border-l lg:border-t-0" aria-label={simulation ? 'Resumo da simulação' : 'Resumo da cobrança'}>
        <h2 className="text-sm font-semibold">{simulation ? 'Resumo da simulação' : 'Resumo da cobrança'}</h2>
        <div className="space-y-1">
          <p className="font-medium">Plano {plan.name}</p>
          <p className="text-sm text-muted-foreground">Libera o {config.module}</p>
        </div>
        <dl className="space-y-3 text-sm">
          <SummaryRow icon={<CalendarDays />} label={simulation ? 'Período ilustrativo' : 'Cobrança'} value={price.interval === 'year' ? 'Anual' : 'Mensal'} />
          {!simulation && <SummaryRow icon={<RefreshCw />} label="Renovação" value="Automática" />}
          {plan.userLimit !== null && <SummaryRow icon={<Users />} label="Usuários" value={`Até ${plan.userLimit}`} />}
        </dl>
        <div className="flex items-end justify-between gap-4 border-t pt-4">
          <strong className="text-base">{simulation ? 'Valor ilustrativo' : 'Total'}</strong>
          <div className="text-right">
            <strong className="metric block text-2xl">{formatCents(price.amountInCents)}</strong>
            <span className="text-xs text-muted-foreground">por {cycle}</span>
          </div>
        </div>
        {submit ?? <Button size="lg" className="w-full" disabled><LockKeyhole />Assinar</Button>}
        {simulation ? (
          <p className="text-xs leading-5 text-muted-foreground">Valor ilustrativo. Esta simulação não gera cobrança recorrente nem libera acesso a recursos restritos.</p>
        ) : (
          <p className="text-xs leading-5 text-muted-foreground">
            Ao assinar, você autoriza a cobrança recorrente de {formatCents(price.amountInCents)} por {cycle} até o cancelamento.
            O pagamento é processado pelo Stripe e o MonitoraME não armazena os dados do cartão. O acesso é liberado após a confirmação do pagamento.
          </p>
        )}
      </aside>
    </Card>
  );
}

function SummaryRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="ml-auto font-medium text-foreground">{value}</dd>
    </div>
  );
}

function PaymentSkeleton() {
  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]" role="status" aria-label="Carregando pagamento">
      <Skeleton className="h-[30rem] rounded-xl" />
      <Skeleton className="h-[30rem] rounded-xl" />
    </div>
  );
}
