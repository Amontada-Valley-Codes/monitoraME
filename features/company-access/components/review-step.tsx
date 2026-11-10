'use client';

import { useState, type ComponentProps } from 'react';
import { useForm, useWatch, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { notifySessionChanged } from '@/shared/auth/session-context';
import { maskCnpj } from '../domain/cnpj';
import {
  companyRegistrationSchema,
  companySizeOptions,
  type CompanyRegistrationInput,
  type CreateCompanyDto,
} from '../domain/company-registration';
import type { CreatedRegistration, LookupNotice } from '../hooks/use-company-access';
import { CompanyAccessApiError, companyAccessApiRepository } from '../infrastructure/company-access-api';
import { CnaeAutocomplete } from './cnae-autocomplete';
import { MunicipalityPicker } from './municipality-picker';

interface ReviewStepProps {
  data: CompanyRegistrationInput;
  notice: LookupNotice;
  idempotencyKey: string;
  onChange: (data: CompanyRegistrationInput) => void;
  onCreated: (created: CreatedRegistration) => void;
  onPrev: () => void;
}

type Field = FieldPath<CompanyRegistrationInput>;

export function ReviewStep({ data, notice, idempotencyKey, onChange, onCreated, onPrev }: ReviewStepProps) {
  const [error, setError] = useState<string | null>(null);
  const [verifiedCnae, setVerifiedCnae] = useState<string | null>(null);
  const form = useForm<CompanyRegistrationInput, unknown, CreateCompanyDto>({
    resolver: zodResolver(companyRegistrationSchema),
    defaultValues: data,
  });
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError: setFieldError, getValues, setValue, trigger } = form;
  const primaryCnaeValue = useWatch({ control: form.control, name: 'primaryCnae' });
  const addressUf = useWatch({ control: form.control, name: 'address.state' });
  const addressMunicipalityCode = useWatch({ control: form.control, name: 'address.municipalityCode' });

  // O botão fica desabilitado enquanto isSubmitting, o que também bloqueia o envio repetido pelo Enter.
  const submit = async (dto: CreateCompanyDto) => {
    setError(null);
    if (dto.primaryCnae.replace(/\D/gu, '') !== verifiedCnae) {
      setFieldError('primaryCnae', { message: 'Selecione um CNAE ativo nos resultados do catálogo.' });
      setError('O cadastro exige um CNAE selecionado no catálogo oficial.');
      return;
    }
    try {
      const company = await companyAccessApiRepository.createCompany(dto, idempotencyKey);
      notifySessionChanged();
      onCreated({ company, cnpj: dto.cnpj, companySize: dto.companySize });
    } catch (err) {
      if (err instanceof CompanyAccessApiError) {
        err.fields.forEach((field) => setFieldError(field.path as Field, { message: field.message }));
        setError(err.status === 0 || err.status >= 500 ? `${err.message} Seus dados foram mantidos; tente novamente.` : err.message);
      } else {
        setError('Não foi possível cadastrar a empresa. Seus dados foram mantidos; tente novamente.');
      }
    }
  };

  const field = (name: Field, label: string, props: ComponentProps<typeof Input> = {}) => {
    const message = name.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], errors) as { message?: string } | undefined;
    return (
      <div>
        <label htmlFor={name} className="block text-sm font-medium mb-1">{label}</label>
        <Input id={name} aria-invalid={!!message} aria-describedby={message ? `${name}-error` : undefined} {...register(name)} {...props} />
        {message?.message && <p id={`${name}-error`} className="mt-1 text-xs text-destructive">{message.message}</p>}
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit(submit)} onBlur={() => onChange(getValues())} className="space-y-5" noValidate>
      <div>
        <h2 className="text-xl font-bold tracking-tight">Revisão Cadastral</h2>
        <p className="text-sm text-muted-foreground">Confira e complete os dados. A empresa será criada e vinculada à sua conta, sem depender de aprovação.</p>
      </div>

      {notice?.registrationStatus && notice.registrationStatus.toLowerCase() !== 'ativa' && (
        <p role="status" className="p-3 bg-warning-soft text-warning text-sm rounded border border-warning/30">
          Situação cadastral na Receita: <b>{notice.registrationStatus}</b>. Confira se o CNPJ está correto antes de continuar.
        </p>
      )}
      {notice?.anonymized && (
        <p className="p-3 bg-muted text-sm rounded border">Parte dos dados públicos está anonimizada (LGPD). Preencha os campos de contato e endereço.</p>
      )}
      {notice && notice.missingFields.length > 0 && (
        <p className="p-3 bg-muted text-sm rounded border">A consulta não trouxe: {notice.missingFields.join(', ')}. Preencha antes de continuar.</p>
      )}
      {!notice && <p className="p-3 bg-muted text-sm rounded border">Preenchimento manual: informe os dados conforme o cartão CNPJ.</p>}
      {error && <div role="alert" className="p-3 bg-destructive/10 text-destructive text-sm rounded border border-destructive/20">{error}</div>}

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">Dados da empresa</legend>
        <div>
          <label htmlFor="cnpj-readonly" className="block text-sm font-medium mb-1">CNPJ</label>
          <Input id="cnpj-readonly" value={maskCnpj(data.cnpj)} readOnly disabled />
        </div>
        <div>
          <label htmlFor="companySize" className="block text-sm font-medium mb-1">Porte da empresa</label>
          <NativeSelect id="companySize" className="w-full" aria-invalid={!!errors.companySize} {...register('companySize')}>
            <NativeSelectOption value="">Selecione o porte</NativeSelectOption>
            {companySizeOptions.map((option) => <NativeSelectOption key={option.value} value={option.value}>{option.label}</NativeSelectOption>)}
          </NativeSelect>
          {errors.companySize && <p className="mt-1 text-xs text-destructive">{errors.companySize.message}</p>}
        </div>
        <div className="sm:col-span-2">{field('legalName', 'Razão social')}</div>
        {field('tradeName', 'Nome fantasia (opcional)')}
        <div>
          <label htmlFor="primaryCnae" className="mb-1 block text-sm font-medium">CNAE principal</label>
          <CnaeAutocomplete id="primaryCnae" value={primaryCnaeValue} invalid={!!errors.primaryCnae} onValidityChange={setVerifiedCnae} onChange={(value) => { setValue('primaryCnae', value, { shouldDirty: true, shouldValidate: true }); void trigger('primaryCnae'); }} />
          {errors.primaryCnae && <p className="mt-1 text-xs text-destructive">{errors.primaryCnae.message}</p>}
        </div>
        {field('email', 'E-mail da empresa', { type: 'email', autoComplete: 'email' })}
        {field('phone', 'Telefone com DDD', { inputMode: 'tel', autoComplete: 'tel' })}
        {field('stateRegistration', 'Inscrição estadual (opcional)')}
        {field('municipalRegistration', 'Inscrição municipal (opcional)')}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-6 border-t pt-4">
        <legend className="text-sm font-semibold mb-2">Endereço</legend>
        <div className="sm:col-span-2">{field('address.zipCode', 'CEP', { inputMode: 'numeric', autoComplete: 'postal-code' })}</div>
        <div className="sm:col-span-4">{field('address.street', 'Logradouro', { autoComplete: 'address-line1' })}</div>
        <div className="sm:col-span-2">{field('address.number', 'Número')}</div>
        <div className="sm:col-span-4">{field('address.complement', 'Complemento (opcional)')}</div>
        <div className="sm:col-span-3">{field('address.neighborhood', 'Bairro')}</div>
        <div className="sm:col-span-6"><MunicipalityPicker uf={addressUf} municipalityCode={addressMunicipalityCode} onChange={(municipality, uf) => {
          setValue('address.state', uf, { shouldDirty: true, shouldValidate: true });
          setValue('address.city', municipality?.name ?? '', { shouldDirty: true, shouldValidate: true });
          setValue('address.municipalityCode', municipality?.ibgeCode ?? '', { shouldDirty: true, shouldValidate: true });
          void trigger(['address.state', 'address.city', 'address.municipalityCode']);
        }} />
          {errors.address?.state && <p className="mt-1 text-xs text-destructive">{errors.address.state.message}</p>}
          {errors.address?.city && <p className="mt-1 text-xs text-destructive">{errors.address.city.message}</p>}
          {errors.address?.municipalityCode && <p className="mt-1 text-xs text-destructive">{errors.address.municipalityCode.message}</p>}
        </div>
      </fieldset>

      <div className="flex justify-between pt-4">
        <Button type="button" variant="outline" disabled={isSubmitting} onClick={onPrev}>Voltar</Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {isSubmitting ? 'Cadastrando...' : 'Cadastrar empresa e continuar'}
        </Button>
      </div>
    </form>
  );
}
