'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2, MailCheck } from 'lucide-react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { TCE_MUNICIPALITIES } from '@/features/analytics/pipeline/municipalities';
import { LOGIN_PATH } from './config';
import { LeadCaptureFormCard } from './lead-capture-form-card';
import { LEAD_FORM_DEFAULTS, toOnboardingRequest } from './lead-form';
import { isValidBrazilianPhone } from './phone';
import { peekReturnTo } from './return-to';

const leadSchema = z.object({
  name: z.string().trim().min(1, 'Informe seu nome.'),
  email: z.string().trim().email('Informe um e-mail válido.'),
  phone: z.string().refine(isValidBrazilianPhone, 'Informe DDD e telefone com 10 ou 11 dígitos.'),
  emailContactConsent: z.boolean(),
  municipalityTceCode: z.string().regex(/^\d{3}$/u, 'Selecione um município.'),
});

type LeadForm = z.infer<typeof leadSchema>;
type ApiProblem = {
  error?: { details?: Array<{ field?: string; message?: string }> };
  details?: Array<{ field?: string; message?: string }>;
};

export function MunicipalityLeadGate() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const municipalityCode = searchParams.get('municipality_tce_code');
  const municipality = TCE_MUNICIPALITIES.find((item) => item.code === municipalityCode);
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const [existingAccount, setExistingAccount] = useState(false);
  const { register, handleSubmit, control, setError, setValue, formState: { errors, isSubmitting } } = useForm<LeadForm>({
    resolver: zodResolver(leadSchema),
    defaultValues: LEAD_FORM_DEFAULTS,
  });

  useEffect(() => {
    if (municipality) setValue('municipalityTceCode', municipality.code);
  }, [municipality, setValue]);

  useEffect(() => {
    if (!countdown) return;
    const id = window.setInterval(() => setCountdown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(id);
  }, [countdown]);

  async function submit(data: LeadForm) {
    setServerError(null);
    setExistingAccount(false);
    try {
      const response = await fetch('/api/auth/onboarding', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(toOnboardingRequest({ ...data, municipalityTceCode: municipality?.code ?? data.municipalityTceCode })),
      });
      const body = await response.json().catch(() => ({})) as ApiProblem;
      if (response.ok) {
        setSentEmail(data.email);
        setCountdown(60);
        return;
      }
      if (response.status === 409) {
        setExistingAccount(true);
        setServerError('Você já tem cadastro. Entre para continuar sua consulta.');
        return;
      }
      if (response.status === 400) {
        const details = body.details ?? body.error?.details ?? [];
        details.forEach((detail) => {
          if (detail.field === 'name' || detail.field === 'email' || detail.field === 'phone') {
            setError(detail.field, { message: detail.message ?? 'Valor inválido.' });
          }
        });
        setServerError(details.length ? null : 'Revise os dados informados.');
        return;
      }
      setServerError('Não foi possível enviar o link agora. Tente novamente.');
    } catch {
      setServerError('Não foi possível conectar ao serviço. Tente novamente.');
    }
  }

  const loginHref = `${LOGIN_PATH}?returnTo=${encodeURIComponent(peekReturnTo() ?? '/analitico/municipios')}`;

  return sentEmail ? (
    <section className="mx-auto my-8 w-full max-w-xl rounded-2xl border bg-card p-6 shadow-sm sm:p-8" aria-labelledby="municipality-lead-title">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
        <MailCheck className="size-7" aria-hidden="true" />
      </div>
      <h1 id="municipality-lead-title" className="mt-6 text-2xl font-semibold tracking-tight sm:text-3xl">Seu acesso est? a caminho</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">Enviamos um link seguro para <strong className="text-foreground">{sentEmail}</strong>. Abra o e-mail neste navegador para continuar a an?lise{municipality ? ' de ' + municipality.name : ''}.</p>
      <p className="mt-3 text-xs text-muted-foreground">Confira tamb?m a caixa de spam. Um novo envio invalida o link anterior.</p>
      {serverError && <p role="alert" className="mt-4 text-sm text-destructive">{serverError}</p>}
      <div className="mt-7 flex flex-wrap gap-3">
        <Button type="button" disabled={countdown > 0 || isSubmitting} onClick={() => void handleSubmit(submit)()}>
          {isSubmitting && <Loader2 className="animate-spin" />}{countdown > 0 ? 'Reenviar em ' + countdown + 's' : 'Reenviar link'}
        </Button>
        <Button variant="outline" type="button" onClick={() => { setSentEmail(null); setServerError(null); }}>Corrigir e-mail</Button>
      </div>
    </section>
  ) : (
    <main className="mx-auto my-8 w-full max-w-3xl px-4">
      <LeadCaptureFormCard
        control={control}
        errors={errors}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit(submit)}
        register={register}
        selectedMunicipality={municipality}
        serverError={serverError}
        existingAccount={existingAccount}
        onExistingAccount={() => router.push(loginHref)}
        title="Veja o panorama do seu munic?pio"
        description={municipality ? 'Informe seus dados para receber acesso seguro aos indicadores de ' + municipality.name + '.' : 'Informe seus dados para receber acesso seguro aos indicadores municipais.'}
      />
      <p className="mx-auto mt-5 max-w-2xl text-center text-xs text-muted-foreground">J? possui cadastro? <Link href={loginHref} className="font-semibold text-primary hover:underline">Entrar na conta</Link></p>
    </main>
  );
}
