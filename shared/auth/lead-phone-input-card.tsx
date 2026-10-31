'use client';

import { useState } from 'react';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { PhoneInput } from '@/components/phone-input';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { maskBrazilianPhone } from './phone';
type LeadPhoneInputCardProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  disabled?: boolean;
  id: string;
};

export function LeadPhoneInputCard<TFieldValues extends FieldValues>({
  control,
  disabled,
  id,
}: LeadPhoneInputCardProps<TFieldValues>) {
  const [useLegacyInput, setUseLegacyInput] = useState(false);

  return (
    <Card className="gap-4 py-4 sm:col-span-2">
      <CardHeader className="px-4">
        <CardTitle className="text-sm">Telefone de contato</CardTitle>
        <CardDescription>Informe um número brasileiro com DDD.</CardDescription>
      </CardHeader>
      <CardContent className="px-4">
        <FieldGroup className="gap-2">
          <Controller
            name={'phone' as Path<TFieldValues>}
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={id}>Telefone</FieldLabel>
                {useLegacyInput ? (
                  <Input
                    id={id}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="(85) 99999-9999"
                    value={maskBrazilianPhone(typeof field.value === 'string' ? field.value : '')}
                    onChange={(event) => field.onChange(maskBrazilianPhone(event.target.value))}
                    onBlur={field.onBlur}
                    disabled={disabled}
                    aria-invalid={fieldState.invalid}
                  />
                ) : (
                  <PhoneInput
                    id={id}
                    type="tel"
                    autoComplete="tel"
                    defaultCountry="BR"
                    placeholder="(85) 99999-9999"
                    value={toBrazilianE164(typeof field.value === 'string' ? field.value : '')}
                    onChange={(phone) => field.onChange(phone ?? '')}
                    onBlur={field.onBlur}
                    disabled={disabled}
                    aria-invalid={fieldState.invalid}
                  />
                )}
                <FieldDescription>
                  {useLegacyInput ? 'Formato nacional com DDD.' : 'O código do país pode ser alterado no seletor.'}
                </FieldDescription>
                <button
                  type="button"
                  className="w-fit text-xs font-medium text-primary underline-offset-4 hover:underline"
                  onClick={() => setUseLegacyInput((current) => !current)}
                  disabled={disabled}
                >
                  {useLegacyInput ? 'Usar novo seletor de país' : 'Usar campo de telefone anterior'}
                </button>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function toBrazilianE164(value: string): string | undefined {
  if (!value) return undefined;
  return value.startsWith('+') ? value : `+55${value.replace(/\D/g, '')}`;
}
