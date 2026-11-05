'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { notifySessionChanged } from '@/shared/auth/session-context';
import { hasEntitlement, profileForPlanCode, SUBSCRIPTION_PROFILES } from '../profiles';
import { PRESENTATION_PAYMENT_MODE } from '../presentation-mode';
import { clearCheckoutIdempotencyKey, SubscriptionApiError, subscriptionsApi } from '../subscriptions-api';
import { SUBSCRIPTION_QUERY_KEY } from '../use-subscription';

const POLL_INTERVAL_MS = 2_000;
const MAX_ATTEMPTS = 15;

type ViewState = 'confirming' | 'confirmed' | 'simulated' | 'pending' | 'failed' | 'error';

/**
 * Retorno do pagamento. O redirecionamento do Stripe não libera acesso: a tela consulta a assinatura
 * no backend até que a permissão do perfil apareça, o que só acontece após o webhook.
 */
export function ReturnPage() {
  const searchParams = useSearchParams();
  const planCode = searchParams.get('plano') ?? '';
  const redirectStatus = searchParams.get('redirect_status');
  const profile = profileForPlanCode(planCode);
  const queryClient = useQueryClient();
  const [state, setState] = useState<ViewState>(!profile ? 'error' : PRESENTATION_PAYMENT_MODE ? redirectStatus === 'simulated' ? 'simulated' : 'error' : redirectStatus === 'failed' ? 'failed' : 'confirming');
  const [message, setMessage] = useState<string | null>(null);
  const attempts = useRef(0);

  const check = useCallback(async () => {
    if (!profile) return;
    try {
      const subscription = await subscriptionsApi.current();
      if (hasEntitlement(subscription, SUBSCRIPTION_PROFILES[profile].entitlement)) {
        clearCheckoutIdempotencyKey(planCode);
        await subscriptionsApi.refreshSession();
        await queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_QUERY_KEY });
        notifySessionChanged();
        setState('confirmed');
        return;
      }
      attempts.current += 1;
      setState(attempts.current >= MAX_ATTEMPTS ? 'pending' : 'confirming');
    } catch (error) {
      setMessage(error instanceof SubscriptionApiError && error.status === 401 ? 'Sua sessão expirou. Entre novamente para consultar a assinatura.' : 'Não foi possível consultar a assinatura agora.');
      setState('error');
    }
  }, [planCode, profile, queryClient]);

  useEffect(() => {
    if (state !== 'confirming' || PRESENTATION_PAYMENT_MODE) return;
    const timer = setTimeout(() => void check(), attempts.current === 0 ? 0 : POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [check, state]);

  const retry = () => {
    attempts.current = 0;
    setMessage(null);
    setState('confirming');
  };

  const config = profile ? SUBSCRIPTION_PROFILES[profile] : null;
  const paymentHref = profile ? `/assinatura/pagamento?perfil=${profile}` : '/assinatura';

  return (
    <Card className="mx-auto w-full max-w-md p-8 text-center" aria-live="polite">
      {state === 'simulated' && config ? (
        <>
          <CheckCircle2 className="mx-auto mb-4 size-8 text-success" aria-hidden />
          <h1 className="text-xl font-semibold">Pagamento simulado concluído</h1>
          <p className="mt-2 text-sm text-muted-foreground">Esta foi uma demonstração do fluxo de assinatura. Nenhuma cobrança ou assinatura real foi criada, e o acesso a áreas restritas continua sujeito às permissões da conta.</p>
          <Button asChild className="mt-6 w-full"><Link href={config.modulePath}>Conhecer o {config.module} <ArrowRight /></Link></Button>
        </>
      ) : state === 'confirming' ? (
        <>
          <Loader2 className="mx-auto mb-4 size-8 animate-spin text-primary" aria-hidden />
          <h1 className="text-xl font-semibold">Confirmando o pagamento...</h1>
          <p className="mt-2 text-sm text-muted-foreground">Estamos aguardando a confirmação do Stripe. Não feche esta página.</p>
        </>
      ) : state === 'confirmed' && config ? (
        <>
          <CheckCircle2 className="mx-auto mb-4 size-8 text-success" aria-hidden />
          <h1 className="text-xl font-semibold">Assinatura confirmada</h1>
          <p className="mt-2 text-sm text-muted-foreground">O {config.module} já está liberado para a sua conta.</p>
          <Button asChild className="mt-6 w-full"><Link href={config.modulePath}>Acessar o {config.module} <ArrowRight /></Link></Button>
        </>
      ) : state === 'pending' ? (
        <>
          <Clock className="mx-auto mb-4 size-8 text-warning" aria-hidden />
          <h1 className="text-xl font-semibold">Pagamento em processamento</h1>
          <p className="mt-2 text-sm text-muted-foreground">A confirmação ainda não chegou. O acesso será liberado automaticamente assim que o pagamento for aprovado.</p>
          <Button className="mt-6 w-full" onClick={retry}>Verificar novamente</Button>
        </>
      ) : state === 'failed' ? (
        <>
          <AlertCircle className="mx-auto mb-4 size-8 text-destructive" aria-hidden />
          <h1 className="text-xl font-semibold">Pagamento não aprovado</h1>
          <p className="mt-2 text-sm text-muted-foreground">Nenhuma assinatura foi ativada. Revise os dados de pagamento ou use outro meio.</p>
          <Button asChild className="mt-6 w-full"><Link href={paymentHref}>Tentar novamente</Link></Button>
        </>
      ) : (
        <>
          <AlertCircle className="mx-auto mb-4 size-8 text-destructive" aria-hidden />
          <h1 className="text-xl font-semibold">Não foi possível verificar a assinatura</h1>
          <p className="mt-2 text-sm text-muted-foreground">{message ?? 'O plano informado não foi reconhecido.'}</p>
          {profile ? (
            <Button className="mt-6 w-full" onClick={retry}>Tentar novamente</Button>
          ) : (
            <Button asChild className="mt-6 w-full"><Link href="/assinatura">Voltar à escolha de perfil</Link></Button>
          )}
        </>
      )}
    </Card>
  );
}
