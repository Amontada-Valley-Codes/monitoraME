'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, MailCheck, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LeadCaptureFormCard } from './lead-capture-form-card';
import { LOGIN_PATH } from './config';
import { LEAD_FORM_DEFAULTS, toOnboardingRequest } from './lead-form';
import { isValidBrazilianPhone } from './phone';
import { peekReturnTo } from './return-to';
import { getTceMunicipality } from '@/features/analytics/pipeline/municipalities';

const leadSchema = z.object({
  name: z.string().trim().min(1, 'Informe seu nome.'),
  email: z.string().trim().email('Informe um e-mail válido.'),
  phone: z.string().refine(isValidBrazilianPhone, 'Informe DDD e telefone com 10 ou 11 dígitos.'),
  emailContactConsent: z.boolean(),
  municipalityTceCode: z.string().regex(/^\d{3}$/u, 'Selecione um município.'),
});
type LeadForm = z.infer<typeof leadSchema>;
type ApiProblem = { error?: { details?: Array<{ field?: string; message?: string }> }; details?: Array<{ field?: string; message?: string }> };

export function LeadCtaModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedMunicipality = getTceMunicipality(
    searchParams.get('municipio')
      ?? searchParams.get('municipality_tce_code')
      ?? searchParams.get('codigo_municipio')
      ?? undefined,
  );
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const [existingAccount, setExistingAccount] = useState(false);
  const { register, handleSubmit, control, setError, setValue, formState: { errors, isSubmitting } } = useForm<LeadForm>({ resolver: zodResolver(leadSchema), defaultValues: LEAD_FORM_DEFAULTS });

  useEffect(() => {
    if (open && selectedMunicipality) setValue('municipalityTceCode', selectedMunicipality.code);
  }, [open, selectedMunicipality, setValue]);

  useEffect(() => {
    if (!countdown) return;
    const id = window.setInterval(() => setCountdown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(id);
  }, [countdown]);

  async function submit(data: LeadForm) {
    setServerError(null);
    setExistingAccount(false);
    try {
      const response = await fetch('/api/auth/onboarding', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(toOnboardingRequest({ ...data, municipalityTceCode: selectedMunicipality?.code ?? data.municipalityTceCode })) });
      const body = await response.json().catch(() => ({})) as ApiProblem;
      if (response.ok) { setSentEmail(data.email); setCountdown(60); return; }
      if (response.status === 409) { setExistingAccount(true); setServerError('Você já tem cadastro. Entre na sua conta.'); return; }
      if (response.status === 400) {
        const details = body.details ?? body.error?.details ?? [];
        details.forEach((detail) => { if (detail.field === 'name' || detail.field === 'email' || detail.field === 'phone') setError(detail.field, { message: detail.message ?? 'Valor inválido.' }); });
        setServerError(details.length ? null : 'Revise os dados informados.');
        return;
      }
      setServerError('Não foi possível enviar o link agora. Tente novamente.');
    } catch { setServerError('Não foi possível conectar ao serviço. Tente novamente.'); }
  }

  const openLogin = () => {
    const returnTo = peekReturnTo();
    router.push(`${LOGIN_PATH}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={sentEmail
          ? 'max-h-[calc(100svh-2rem)] gap-0 overflow-y-auto rounded-2xl p-0 sm:max-w-3xl'
          : 'max-h-[calc(100svh-2rem)] gap-0 overflow-y-auto rounded-2xl border-0 bg-transparent p-0 shadow-none ring-0 sm:max-w-2xl'}
        initialFocus={sentEmail ? false : undefined}
      >
        {sentEmail && <div className="absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-primary/40 via-primary to-emerald-400" />}
        {sentEmail ? (
          <div className="grid min-h-105 md:grid-cols-[1.15fr_.85fr]">
            <div className="flex flex-col justify-center p-7 sm:p-10">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><MailCheck className="size-7" aria-hidden="true" /></div>
              <DialogHeader className="mt-6 text-left"><DialogTitle className="text-2xl leading-tight tracking-tight sm:text-3xl">Seu acesso está a caminho</DialogTitle><DialogDescription className="mt-1 leading-6">Enviamos um link seguro para <strong className="font-semibold text-foreground">{sentEmail}</strong>. Abra o e-mail neste navegador para continuar.</DialogDescription></DialogHeader>
              <p className="mt-4 rounded-xl border bg-muted/35 p-3 text-xs leading-5 text-muted-foreground">Confira também a caixa de spam. Ao solicitar outro envio, o link anterior será invalidado.</p>
              {serverError && <p role="alert" className="mt-4 text-sm text-destructive">{serverError}</p>}
              <DialogFooter className="mt-6 flex-row justify-start sm:justify-start"><Button type="button" disabled={countdown > 0 || isSubmitting} onClick={() => void handleSubmit(submit)()}>{isSubmitting && <Loader2 className="animate-spin" />}{countdown > 0 ? `Reenviar em ${countdown}s` : 'Reenviar link'}</Button><Button variant="ghost" type="button" onClick={() => { setSentEmail(null); setServerError(null); }}>Corrigir e-mail</Button></DialogFooter>
            </div>
            <aside className="hidden border-l bg-gradient-to-br from-primary/10 via-secondary/60 to-background p-9 md:flex md:flex-col md:justify-center"><ShieldCheck className="size-8 text-primary" /><p className="mt-5 font-semibold">Acesso protegido</p><p className="mt-2 text-sm leading-6 text-muted-foreground">O link é pessoal, tem validade limitada e leva você de volta ao ponto em que parou.</p></aside>
          </div>
        ) : (
          <LeadCaptureFormCard
            control={control}
            errors={errors}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit(submit)}
            register={register}
            selectedMunicipality={selectedMunicipality}
            serverError={serverError}
            existingAccount={existingAccount}
            onExistingAccount={openLogin}
            title="Veja o panorama do seu município"
            description="Informe seus dados para receber um acesso seguro aos indicadores de compras públicas."
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
