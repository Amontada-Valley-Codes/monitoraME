'use client';

import { useId, type FormEventHandler } from 'react';
import {
  Controller,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PhoneInput } from '@/components/phone-input';

export type LeadFormValues = {
  name: string;
  email: string;
  phone: string;
};

type LeadCaptureFormCardProps = {
  control: Control<LeadFormValues>;
  errors: FieldErrors<LeadFormValues>;
  isSubmitting: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  register: UseFormRegister<LeadFormValues>;
  serverError?: string | null;
  existingAccount?: boolean;
  onExistingAccount?: () => void;
  title?: string;
  description?: string;
};

export function LeadCaptureFormCard({
  control,
  errors,
  isSubmitting,
  onSubmit,
  register,
  serverError,
  existingAccount = false,
  onExistingAccount,
  title = 'Receba seu acesso gratuito',
  description = 'Informe seus dados para receber um link seguro de acesso.',
}: LeadCaptureFormCardProps) {
  const id = useId();
  const nameId = `${id}-name`;
  const phoneId = `${id}-phone`;
  const emailId = `${id}-email`;

  return (
    <Card className="mx-auto w-full max-w-2xl gap-0 overflow-hidden rounded-2xl border-border bg-card p-0 text-card-foreground shadow-sm">
        <CardHeader className="gap-3 px-6 pt-8 sm:px-10 sm:pt-10">
          <CardTitle className="text-xl font-semibold tracking-tight sm:text-2xl">
            {title}
          </CardTitle>
          <CardDescription className="max-w-prose text-sm leading-6">
            {description}
          </CardDescription>
        </CardHeader>

        <CardContent className="px-6 pt-6 pb-8 sm:px-10 sm:pt-8 sm:pb-10">
          <form onSubmit={onSubmit} noValidate>
            <FieldGroup className="gap-6">
              <Field data-invalid={Boolean(errors.name)}>
                <FieldLabel htmlFor={nameId}>Nome</FieldLabel>
                <Input
                  id={nameId}
                  autoComplete="name"
                  placeholder="Como devemos chamar você?"
                  className="border-input bg-background text-foreground placeholder:text-muted-foreground"
                  aria-invalid={Boolean(errors.name)}
                  required
                  {...register('name')}
                />
                {errors.name && <FieldError errors={[errors.name]} />}
              </Field>

              <div className="grid gap-5 sm:grid-cols-2">
                <Controller
                  name="phone"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={phoneId}>Telefone</FieldLabel>
                      <PhoneInput
                        id={phoneId}
                        type="tel"
                        autoComplete="tel"
                        defaultCountry="BR"
                        placeholder="WhatsApp com DDD"
                        className="[&_input]:border-input [&_input]:bg-background [&_input]:text-foreground [&_input]:placeholder:text-muted-foreground"
                        value={toBrazilianE164(field.value)}
                        onChange={(phone) => field.onChange(phone ?? '')}
                        onBlur={field.onBlur}
                        disabled={isSubmitting}
                        aria-invalid={fieldState.invalid}
                        required
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />

                <Field data-invalid={Boolean(errors.email)}>
                  <FieldLabel htmlFor={emailId}>Email</FieldLabel>
                  <Input
                    id={emailId}
                    type="email"
                    autoComplete="email"
                    placeholder="Seu melhor e-mail"
                    className="border-input bg-background text-foreground placeholder:text-muted-foreground"
                    aria-invalid={Boolean(errors.email)}
                    required
                    {...register('email')}
                  />
                  {errors.email && <FieldError errors={[errors.email]} />}
                </Field>
              </div>

              {serverError && (
                <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                  {serverError}
                </p>
              )}

              {existingAccount && onExistingAccount && (
                <Button variant="link" className="w-fit p-0" type="button" onClick={onExistingAccount}>
                  Entrar na minha conta
                </Button>
              )}

              <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={isSubmitting}>
                  {isSubmitting ? 'Enviando...' : 'Receber link de acesso'}
                </Button>
                <p className="max-w-md text-xs leading-5 text-muted-foreground">
                  Seus dados serão usados para viabilizar seu acesso e a comunicação sobre a plataforma.
                </p>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
    </Card>
  );
}

function toBrazilianE164(value: string): string | undefined {
  if (!value) return undefined;
  return value.startsWith('+') ? value : `+55${value.replace(/\D/g, '')}`;
}
