'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { useForm, type FieldValues, type Path, type UseFormSetError } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { BillingApiError } from '../billing-api';
import { createPriceSchema, createProductSchema, intervalLabel, updateProductSchema } from '../schemas';
import type { BillingProduct, CreatePriceDto, CreateProductDto, UpdateProductDto } from '../types';

/** Leva os erros da API para os campos do formulário; o restante vira mensagem geral. */
export function applyApiError<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>, fields: string[]) {
  if (!(error instanceof BillingApiError)) return 'Não foi possível concluir a operação.';
  error.fields.filter((field) => fields.includes(field.path)).forEach((field) => setError(field.path as Path<T>, { message: field.message }));
  return error.message;
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      {children}
      {error ? <p id={`${id}-error`} className="mt-1 text-xs text-destructive">{error}</p> : hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function FormShell({ open, onOpenChange, title, description, error, submitting, submitDisabled = false, submitLabel, onSubmit, children }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; error: string | null;
  submitting: boolean; submitDisabled?: boolean; submitLabel: string; onSubmit: () => void; children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(value) => !submitting && onOpenChange(value)}>
      <DialogContent>
        <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }} className="grid gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          {children}
          <DialogFooter>
            <Button type="button" variant="outline" className="h-9 min-h-9!" disabled={submitting} onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" className="h-9 min-h-9!" disabled={submitting || submitDisabled}>
              {submitting && <Loader2 className="animate-spin" />}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const IntervalSelect = (props: ComponentProps<typeof NativeSelect>) => (
  <NativeSelect className="h-9 w-full" {...props}>
    {(['month', 'year'] as const).map((value) => <NativeSelectOption key={value} value={value}>{intervalLabel[value]}</NativeSelectOption>)}
  </NativeSelect>
);

type ProductFormInput = { code: string; name: string; description: string; amountInCents: string; currency: 'BRL'; interval: 'month' | 'year' };

export function CreateProductDialog({ open, onOpenChange, onSubmit }: { open: boolean; onOpenChange: (open: boolean) => void; onSubmit: (dto: CreateProductDto) => Promise<unknown> }) {
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ProductFormInput, unknown, CreateProductDto>({
    resolver: zodResolver(createProductSchema),
    defaultValues: { code: '', name: '', description: '', amountInCents: '', currency: 'BRL', interval: 'month' },
  });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = form;
  const submit = handleSubmit(async (dto) => {
    setError(null);
    try { await onSubmit(dto); form.reset(); onOpenChange(false); } catch (err) { setError(applyApiError(err, form.setError, Object.keys(dto))); }
  });

  return (
    <FormShell open={open} onOpenChange={onOpenChange} title="Novo produto" description="Cria o produto de billing e o primeiro preço." error={error} submitting={isSubmitting} submitLabel="Criar produto" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="code" label="Código" error={errors.code?.message} hint="Ex.: ANALYTICS. Não pode ser alterado depois.">
          <Input id="code" className="uppercase" aria-invalid={!!errors.code} {...register('code')} />
        </Field>
        <Field id="name" label="Nome" error={errors.name?.message}><Input id="name" aria-invalid={!!errors.name} {...register('name')} /></Field>
      </div>
      <Field id="description" label="Descrição" error={errors.description?.message}><Textarea id="description" aria-invalid={!!errors.description} {...register('description')} /></Field>
      <fieldset className="grid gap-4 rounded-lg border p-3 sm:grid-cols-3">
        <legend className="px-1 text-xs font-medium text-muted-foreground">Primeiro preço</legend>
        <Field id="amount" label="Valor (R$)" error={errors.amountInCents?.message}><Input id="amount" inputMode="decimal" placeholder="49,90" aria-invalid={!!errors.amountInCents} {...register('amountInCents')} /></Field>
        <Field id="currency" label="Moeda"><Input id="currency" value="BRL" readOnly disabled /></Field>
        <Field id="interval" label="Periodicidade" error={errors.interval?.message}><IntervalSelect id="interval" {...register('interval')} /></Field>
      </fieldset>
    </FormShell>
  );
}

export function EditProductDialog({ product, onOpenChange, onSubmit }: { product: BillingProduct | null; onOpenChange: (open: boolean) => void; onSubmit: (dto: UpdateProductDto) => Promise<unknown> }) {
  const [error, setError] = useState<string | null>(null);
  const form = useForm<UpdateProductDto>({ resolver: zodResolver(updateProductSchema), values: { name: product?.name ?? '', description: product?.description ?? '' } });
  const { register, handleSubmit, formState: { errors, isSubmitting, isDirty } } = form;
  const submit = handleSubmit(async (dto) => {
    setError(null);
    try { await onSubmit(dto); onOpenChange(false); } catch (err) { setError(applyApiError(err, form.setError, Object.keys(dto))); }
  });

  return (
    <FormShell open={product !== null} onOpenChange={onOpenChange} title="Editar produto" description={`Código ${product?.code ?? ''} · os preços são alterados separadamente.`} error={error} submitting={isSubmitting} submitDisabled={!isDirty} submitLabel="Salvar alterações" onSubmit={submit}>
      <Field id="edit-name" label="Nome" error={errors.name?.message}><Input id="edit-name" aria-invalid={!!errors.name} {...register('name')} /></Field>
      <Field id="edit-description" label="Descrição" error={errors.description?.message}><Textarea id="edit-description" aria-invalid={!!errors.description} {...register('description')} /></Field>
    </FormShell>
  );
}

type PriceFormInput = { amountInCents: string; currency: 'BRL'; interval: 'month' | 'year' };

export function AddPriceDialog({ product, onOpenChange, onSubmit }: { product: BillingProduct | null; onOpenChange: (open: boolean) => void; onSubmit: (dto: CreatePriceDto) => Promise<unknown> }) {
  const [error, setError] = useState<string | null>(null);
  const form = useForm<PriceFormInput, unknown, CreatePriceDto>({ resolver: zodResolver(createPriceSchema), defaultValues: { amountInCents: '', currency: 'BRL', interval: 'month' } });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = form;
  const submit = handleSubmit(async (dto) => {
    setError(null);
    try { await onSubmit(dto); form.reset(); onOpenChange(false); } catch (err) { setError(applyApiError(err, form.setError, Object.keys(dto))); }
  });

  return (
    <FormShell open={product !== null} onOpenChange={onOpenChange} title="Adicionar preço" description={`Novo preço para ${product?.name ?? ''}.`} error={error} submitting={isSubmitting} submitLabel="Adicionar preço" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="price-amount" label="Valor (R$)" error={errors.amountInCents?.message}><Input id="price-amount" inputMode="decimal" placeholder="99,90" aria-invalid={!!errors.amountInCents} {...register('amountInCents')} /></Field>
        <Field id="price-currency" label="Moeda"><Input id="price-currency" value="BRL" readOnly disabled /></Field>
        <Field id="price-interval" label="Periodicidade" error={errors.interval?.message}><IntervalSelect id="price-interval" {...register('interval')} /></Field>
      </div>
    </FormShell>
  );
}
