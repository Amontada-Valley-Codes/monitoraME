'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Check, FileUp, Loader2, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notifySessionChanged } from '@/shared/auth/session-context';
import { companyRegistrationSchema, companySizeOptions, emptyRegistration, formatCnae, type CompanyRegistrationInput, type CreateCompanyDto } from '../domain/company-registration';
import { isValidCnpj, maskCnpj, normalizeCnpj } from '../domain/cnpj';
import { CompanyAccessApiError, companyAccessApiRepository } from '../infrastructure/company-access-api';
import { DocumentsStep } from './documents-step';
import type { CreatedRegistration } from '../hooks/use-company-access';
import { validateFileConstraints, validateFileSignature } from '../domain/validation';

const steps = ['Consulta', 'Dados da empresa', 'Endereço e CNAEs', 'Revisão'];
const companyFields: FieldPath<CompanyRegistrationInput>[] = ['legalName', 'companySize', 'email', 'phone'];
const locationFields: FieldPath<CompanyRegistrationInput>[] = ['address.street', 'address.number', 'address.neighborhood', 'address.city', 'address.state', 'address.zipCode', 'address.municipalityCode', 'primaryCnae', 'secondaryCnaes'];
const digits = (value: string) => value.replace(/\D/g, '');
const validNumericCnpj = (value: string) => /^\d{14}$/.test(normalizeCnpj(value)) && isValidCnpj(value);

export function CompanyRegistrationWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [consulted, setConsulted] = useState(false);
  const [edited, setEdited] = useState(false);
  const [lastLookup, setLastLookup] = useState('');
  const [retryUntil, setRetryUntil] = useState(0);
  const [retryBlocked, setRetryBlocked] = useState(false);
  const [cnae, setCnae] = useState('');
  const [created, setCreated] = useState<CreatedRegistration | null>(null);
  const [cardFile, setCardFile] = useState<File | null>(null);
  const [cardError, setCardError] = useState('');
  const submitting = useRef(false);
  const idempotencyKey = useRef<string | null>(null);
  const form = useForm<CompanyRegistrationInput, unknown, CreateCompanyDto>({ resolver: zodResolver(companyRegistrationSchema), defaultValues: emptyRegistration(), mode: 'onBlur' });
  const { register, control, getValues, setValue, setError, reset, trigger, formState: { errors } } = form;
  const cnpj = useWatch({ control, name: 'cnpj' });
  const size = useWatch({ control, name: 'companySize' });
  const secondary = useWatch({ control, name: 'secondaryCnaes' }) ?? [];

  const field = (path: FieldPath<CompanyRegistrationInput>, label: string, props: React.ComponentProps<typeof Input> = {}) => {
    const issue = path.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], errors) as { message?: string } | undefined;
    return <div className="space-y-1.5"><label htmlFor={path} className="text-sm font-medium">{label}</label><Input id={path} aria-invalid={Boolean(issue?.message)} aria-describedby={issue?.message ? `${path}-error` : undefined} {...register(path)} {...props} />{issue?.message && <p id={`${path}-error`} className="text-xs text-destructive">{issue.message}</p>}</div>;
  };

  const lookup = async () => {
    if (!validNumericCnpj(cnpj)) { setError('cnpj', { message: 'CNPJ inválido. Confira os dígitos verificadores.' }); form.setFocus('cnpj'); return; }
    if (Date.now() < retryUntil) return;
    if (edited && lastLookup && lastLookup !== normalizeCnpj(cnpj) && !window.confirm('A nova consulta substituirá os dados editados. Continuar?')) return;
    setBusy(true); setMessage('');
    try {
      const found = await companyAccessApiRepository.lookupCnpj(normalizeCnpj(cnpj));
      reset(found.registration); setLastLookup(normalizeCnpj(cnpj)); setStatus(found.registrationStatus);
      setConsulted(true); setEdited(false); setStep(2);
      toast.success('CNPJ consultado.', { action: { label: 'Ok', onClick: () => toast.dismiss() } });
    } catch (error) {
      const api = error instanceof CompanyAccessApiError ? error : null;
      const text = api?.status === 400 ? 'CNPJ inválido.' : api?.status === 404 ? 'CNPJ não encontrado. Preencha manualmente.' : api?.status === 429 ? 'Limite de consultas. Aguarde ou preencha manualmente.' : api?.status === 503 ? 'Serviço temporariamente indisponível. Tente novamente ou preencha manualmente.' : api?.status === 401 ? 'Sessão expirada. Entre novamente; seus dados permanecem aqui.' : api?.message ?? 'Não foi possível consultar o CNPJ.';
      setMessage(text);
      if (api?.status === 400) setError('cnpj', { message: text });
      if (api?.status === 429) {
        const seconds = Number(api.retryAfter);
        const delay = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 10_000;
        setRetryUntil(Date.now() + delay); setRetryBlocked(true); window.setTimeout(() => setRetryBlocked(false), delay);
      }
    } finally { setBusy(false); }
  };

  const continueTo = async () => {
    if (step === 1) {
      if (!validNumericCnpj(cnpj)) { setError('cnpj', { message: 'Informe um CNPJ válido.' }); form.setFocus('cnpj'); return; }
      setStep(2); return;
    }
    if (step < 4) {
      const fields = step === 2 ? companyFields : locationFields;
      if (step === 3 && !cardFile) { setCardError('Anexe o cartão CNPJ para continuar.'); return; }
      if (await trigger(fields)) { setMessage(''); setStep(step + 1); }
      else { setMessage('Revise os campos indicados para continuar.'); const first = fields.find((path) => path.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], form.formState.errors)); if (first) form.setFocus(first); }
      return;
    }
    if (submitting.current) return;
    if (!cardFile) { setStep(3); setCardError('Anexe o cartão CNPJ para cadastrar.'); return; }
    const result = companyRegistrationSchema.safeParse(getValues());
    if (!result.success) { const first = result.error.issues[0]?.path.join('.') as FieldPath<CompanyRegistrationInput>; setStep(companyFields.includes(first) ? 2 : 3); setMessage('Revise os campos indicados.'); await trigger(); return; }
    submitting.current = true; setBusy(true); setMessage('');
    try {
      idempotencyKey.current ??= crypto.randomUUID();
      const company = await companyAccessApiRepository.createCompany(result.data, cardFile, idempotencyKey.current);
      notifySessionChanged();
      if (company.documentUploaded === false) {
        setCreated({ company, cnpj: result.data.cnpj, companySize: result.data.companySize });
        setMessage(company.documentError ?? 'Empresa criada, mas o cartão CNPJ não foi enviado. Tente novamente.');
        setStep(5);
      } else {
        toast.success('Empresa e cartão CNPJ enviados.', { action: { label: 'Ok', onClick: () => toast.dismiss() } });
        router.push(`/request-access/company/onboarding/${encodeURIComponent(company.id)}`);
      }
    } catch (error) {
      const api = error instanceof CompanyAccessApiError ? error : null;
      api?.fields.forEach((item) => setError(item.path as FieldPath<CompanyRegistrationInput>, { message: item.message }));
      if (api?.fields.length) setStep(api.fields.some((item) => companyFields.includes(item.path as FieldPath<CompanyRegistrationInput>)) ? 2 : 3);
      setMessage(api?.status === 409 ? (api.message || 'CNPJ ou conta já vinculados a uma empresa.') : api?.status === 404 ? 'Conta não encontrada. Entre novamente.' : api?.status === 401 ? 'Sessão expirada. Entre novamente para continuar.' : api?.status === 400 ? (api.message || 'Revise os dados ou a permissão da conta.') : api?.message ?? 'Não foi possível cadastrar. Seus dados foram mantidos.');
    } finally { submitting.current = false; setBusy(false); }
  };

  return <div className="flex min-h-screen flex-col rounded-xl border bg-card shadow-sm" onChange={() => setEdited(true)}>
    <header className="flex items-center gap-4 border-b px-5 py-4"><Button variant="ghost" size="icon" aria-label="Fechar cadastro" onClick={() => router.push('/')}><X /></Button><div className="flex-1"><h1 className="font-semibold">Cadastro da empresa</h1><p className="text-xs text-muted-foreground">Consulte, complete e revise os dados</p></div><span className="text-xs text-muted-foreground">{edited ? 'Não salvo' : 'Em revisão'}</span></header>
    <nav aria-label="Etapas do cadastro" className="border-b px-4 py-4"><p className="text-center text-sm sm:hidden">{step === 5 ? 'Empresa cadastrada · Envio do cartão CNPJ' : `Etapa ${step} de 4 · ${steps[step - 1]}`}</p><ol className="hidden justify-center gap-2 sm:flex">{steps.map((label, index) => <li key={label}><button type="button" disabled={index + 1 > step || step === 5} onClick={() => setStep(index + 1)} aria-current={step === index + 1 ? 'step' : undefined} className={`rounded-full border px-3 py-1.5 text-sm ${step === index + 1 ? 'border-primary bg-primary/10 text-primary' : index + 1 < step ? 'text-primary' : 'text-muted-foreground'}`}>{index + 1 < step && <Check className="mr-1 inline size-4" />}{index + 1}. {label}</button></li>)}</ol></nav>
    <div className="mx-auto w-full max-w-[640px] flex-1 space-y-7 px-5 py-10 pb-32 sm:px-8">
      {message && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{message}</p>}
      {step === 1 && <section className="space-y-5"><div className="border-b pb-4"><h2 className="text-xl font-semibold">Consultar CNPJ</h2><p className="text-sm text-muted-foreground">Os dados encontrados poderão ser editados.</p></div><form onSubmit={(event) => { event.preventDefault(); void lookup(); }} className="space-y-4">{field('cnpj', 'CNPJ', { value: maskCnpj(cnpj), onChange: (event) => setValue('cnpj', maskCnpj(digits(event.target.value)), { shouldDirty: true }), placeholder: '00.000.000/0001-00', inputMode: 'numeric' })}<Button type="submit" disabled={busy || retryBlocked}>{busy ? <Loader2 className="animate-spin" /> : <Search />}{busy ? 'Consultando...' : 'Consultar CNPJ'}</Button></form><button type="button" className="text-sm text-primary underline" onClick={() => void continueTo()}>Preencher manualmente</button></section>}
      {step === 2 && <section className="space-y-5"><div className="border-b pb-4"><h2 className="text-xl font-semibold">Dados da empresa</h2><p className="text-sm text-muted-foreground">Confira e complete os campos obrigatórios.</p></div>{status && <p className="rounded-lg bg-muted p-3 text-sm">Situação cadastral: <b>{status}</b>{status.toUpperCase() !== 'ATIVA' && ' · Confira a situação antes de continuar.'}</p>}{consulted && <p className="text-xs text-muted-foreground">Dados preenchidos automaticamente. Todos os campos são editáveis.</p>}{field('legalName', 'Razão social')}{field('tradeName', 'Nome fantasia (opcional)')}<fieldset className="space-y-2"><legend className="text-sm font-medium">Porte da empresa</legend><div className="grid grid-cols-2 gap-2">{companySizeOptions.map((option) => <label key={option.value} className={`cursor-pointer rounded-lg border p-3 text-sm ${size === option.value ? 'border-primary bg-primary/5' : ''}`}><input type="radio" value={option.value} {...register('companySize')} className="mr-2" />{option.label}</label>)}</div>{errors.companySize && <p className="text-xs text-destructive">{errors.companySize.message}</p>}</fieldset>{field('email', 'E-mail', { type: 'email' })}{field('phone', 'Telefone com DDD', { inputMode: 'tel' })}{field('stateRegistration', 'Inscrição estadual (opcional)')}{field('municipalRegistration', 'Inscrição municipal (opcional)')}</section>}
      {step === 3 && <section className="space-y-5"><div className="border-b pb-4"><h2 className="text-xl font-semibold">Endereço e CNAEs</h2><p className="text-sm text-muted-foreground">Informe o endereço completo e as atividades da empresa.</p></div><div className="flex items-end gap-2"><div className="flex-1">{field('address.zipCode', 'CEP', { inputMode: 'numeric' })}</div><Button type="button" variant="outline" onClick={async () => { const cep = digits(getValues('address.zipCode')); if (cep.length !== 8) { setError('address.zipCode', { message: 'Informe um CEP com 8 dígitos.' }); return; } try { const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`); const data = await response.json(); if (!response.ok || data.erro) throw new Error(); const address = { street: data.logradouro, neighborhood: data.bairro, city: data.localidade, state: data.uf, municipalityCode: data.ibge }; for (const [key, value] of Object.entries(address)) if (value) setValue(`address.${key}` as FieldPath<CompanyRegistrationInput>, value as string, { shouldValidate: true }); toast.success('Endereço localizado.'); } catch { toast.error('CEP não encontrado. Preencha manualmente.'); } }}>Buscar CEP</Button></div>{field('address.street', 'Logradouro')}<div className="grid grid-cols-2 gap-3">{field('address.number', 'Número')}<div className="flex items-end"><Button type="button" variant="outline" onClick={() => setValue('address.number', 'S/N', { shouldValidate: true })}>S/N</Button></div></div>{field('address.complement', 'Complemento (opcional)')}{field('address.neighborhood', 'Bairro')}<div className="grid grid-cols-2 gap-3">{field('address.city', 'Município')}{field('address.state', 'UF', { maxLength: 2 })}</div>{field('address.municipalityCode', 'Código IBGE do município', { inputMode: 'numeric', maxLength: 7 })}{field('primaryCnae', 'CNAE principal', { placeholder: '0000-0/00' })}<div className="space-y-2"><label htmlFor="secondary-cnae" className="text-sm font-medium">CNAEs secundários ({secondary.length}/99)</label><div className="flex gap-2"><Input id="secondary-cnae" value={cnae} onChange={(event) => setCnae(event.target.value)} placeholder="0000-0/00" /><Button type="button" variant="outline" onClick={() => { const code = digits(cnae); if (code.length !== 7 || secondary.includes(code) || code === digits(getValues('primaryCnae')) || secondary.length >= 99) { toast.error('Informe um CNAE válido e diferente.'); return; } setValue('secondaryCnaes', [...secondary, code], { shouldValidate: true }); setCnae(''); }}>Adicionar</Button></div>{errors.secondaryCnaes && <p className="text-xs text-destructive">{errors.secondaryCnaes.message}</p>}<div className="flex flex-wrap gap-2">{secondary.map((code) => <button key={code} type="button" className="rounded-full border px-3 py-1 text-xs" aria-label={`Remover CNAE ${code}`} onClick={() => setValue('secondaryCnaes', secondary.filter((item) => item !== code), { shouldValidate: true })}>{formatCnae(code)} ×</button>)}</div></div></section>}
      {step === 3 && <section className="space-y-3 border-t pt-6"><h3 className="font-semibold">Cartão CNPJ</h3><p className="text-sm text-muted-foreground">Anexe o cartão CNPJ antes de revisar. Ele será enviado com o cadastro.</p><label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4 text-sm hover:bg-muted"><FileUp className="size-5 text-primary" /><span>{cardFile ? `${cardFile.name} · ${Math.round(cardFile.size / 1024)} KB` : 'Selecionar PDF, PNG ou JPEG (até 5 MB)'}</span><input type="file" className="sr-only" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={async (event) => { const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; const constraints = validateFileConstraints(file); const signature = constraints.valid ? await validateFileSignature(file) : constraints; if (!signature.valid) { setCardFile(null); setCardError(signature.error ?? 'Arquivo inválido.'); return; } setCardFile(file); setCardError(''); }} /></label>{cardFile && <Button type="button" variant="ghost" size="sm" onClick={() => setCardFile(null)}>Remover arquivo</Button>}{cardError && <p role="alert" className="text-sm text-destructive">{cardError}</p>}</section>}
      {step === 4 && <section className="space-y-5"><div className="border-b pb-4"><h2 className="text-xl font-semibold">Revisão</h2><p className="text-sm text-muted-foreground">Confira antes de cadastrar a empresa.</p></div>{([['Empresa', 2, `${getValues('legalName')} · ${getValues('companySize')}`], ['Contato', 2, `${getValues('email')} · ${getValues('phone')}`], ['Endereço', 3, `${getValues('address.street')}, ${getValues('address.number')} · ${getValues('address.city')}/${getValues('address.state')} · IBGE ${getValues('address.municipalityCode')}`], ['CNAEs', 3, `${formatCnae(getValues('primaryCnae'))} · ${secondary.length} secundário(s)`], ['Cartão CNPJ', 3, cardFile?.name ?? 'Não anexado']] as const).map(([title, target, detail]) => <div key={title} className="border-b pb-4"><div className="flex justify-between"><h3 className="font-medium">{title}</h3><button type="button" className="text-sm text-primary underline" onClick={() => setStep(target)}>Editar</button></div><p className="mt-1 text-sm text-muted-foreground">{detail}</p></div>)}</section>}
      {step === 5 && <DocumentsStep created={created} initialFile={cardFile} onFinish={() => {}} nextPath={`/request-access/company/onboarding/${encodeURIComponent(created?.company.id ?? '')}`} />}
    </div>
    {step < 5 && <footer className="sticky bottom-0 flex items-center justify-between gap-2 border-t bg-card/95 px-4 py-4 backdrop-blur"><Button type="button" variant="outline" disabled={step === 1 || busy} onClick={() => setStep(step - 1)}>Voltar</Button><span className="hidden rounded-full border px-3 py-1 text-xs text-muted-foreground sm:block">{cnpj ? maskCnpj(cnpj) : 'CNPJ pendente'} · {consulted ? 'Consultado' : 'Manual'}</span><Button type="button" disabled={busy} onClick={() => void continueTo()}>{busy && <Loader2 className="animate-spin" />}{step === 4 ? 'Cadastrar empresa' : 'Continuar'} <ArrowRight /></Button></footer>}
  </div>;
}
