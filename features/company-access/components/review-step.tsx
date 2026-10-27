'use client';

import { useState, type ComponentProps } from 'react';
import { useForm, type FieldPath } from 'react-hook-form';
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
  const form = useForm<CompanyRegistrationInput, unknown, CreateCompanyDto>({
    resolver: zodResolver(companyRegistrationSchema),
    defaultValues: data,
  });
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError: setFieldError, getValues } = form;

  // O botão fica desabilitado enquanto isSubmitting, o que também bloqueia o envio repetido pelo Enter.
  const submit = async (dto: CreateCompanyDto) => {
    setError(null);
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
        {field('primaryCnae', 'CNAE principal', { placeholder: '0000-0/00' })}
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
        <div className="sm:col-span-3">{field('address.city', 'Município')}</div>
        <div className="sm:col-span-2">{field('address.state', 'UF', { maxLength: 2 })}</div>
        <div className="sm:col-span-4">{field('address.municipalityCode', 'Código IBGE do município', { inputMode: 'numeric', placeholder: '2304400' })}</div>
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
