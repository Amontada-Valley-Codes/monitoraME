'use client';

import { useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BillingApiError } from '../billing-api';
import { formatCents, intervalLabel, replacePriceSchema } from '../schemas';
import type { BillingPrice, BillingProduct } from '../types';

const message = (error: unknown) => (error instanceof BillingApiError ? error.message : 'Não foi possível concluir a operação.');

export function ReplacePriceDialog({
  target,
  onCancel,
  onConfirm,
}: {
  target: { product: BillingProduct; price: BillingPrice } | null;
  onCancel: () => void;
  onConfirm: (priceId: string, amountInCents: number) => Promise<unknown>;
}) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const parsed = replacePriceSchema.safeParse({ amountInCents: value });
  const newAmount = parsed.success ? parsed.data.amountInCents : null;
  const unchanged = newAmount !== null && target !== null && newAmount === target.price.amountInCents;

  const confirm = async () => {
    if (!target || newAmount === null || unchanged) {
      setError(unchanged ? 'Informe um valor diferente do atual.' : parsed.success ? null : parsed.error.issues[0].message);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onConfirm(target.price.id, newAmount);
      onCancel();
    } catch (err) {
      setError(message(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <AlertDialog open={target !== null} onOpenChange={(open) => !open && !pending && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Substituir valor do preço?</AlertDialogTitle>
          <AlertDialogDescription>
            {target && <>Produto <b className="font-semibold text-foreground">{target.product.name}</b> · {intervalLabel[target.price.interval]}. Novas contratações passam a usar o novo valor.</>}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <label htmlFor="new-amount" className="text-sm font-medium">Novo valor (R$)</label>
          <Input id="new-amount" inputMode="decimal" placeholder="99,90" value={value} disabled={pending} aria-invalid={!!error} onChange={(event) => setValue(event.target.value)} />
          {target && (
            <p className="flex items-center gap-2 rounded-lg bg-muted p-3 text-sm">
              <span className="text-muted-foreground line-through">{formatCents(target.price.amountInCents)}</span>
              <ArrowRight className="size-4 text-muted-foreground" aria-label="para" />
              <b className="font-semibold">{newAmount !== null ? formatCents(newAmount) : '—'}</b>
            </p>
          )}
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <Button disabled={pending || newAmount === null} onClick={confirm}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Substituindo...' : 'Substituir valor'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ArchiveProductDialog({ product, onCancel, onConfirm }: { product: BillingProduct | null; onCancel: () => void; onConfirm: (productId: string) => Promise<unknown> }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const confirm = async () => {
    if (!product) return;
    setPending(true);
    setError(null);
    try {
      await onConfirm(product.id);
      onCancel();
    } catch (err) {
      setError(message(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <AlertDialog open={product !== null} onOpenChange={(open) => !open && !pending && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Arquivar produto?</AlertDialogTitle>
          <AlertDialogDescription>
            {product && <><b className="font-semibold text-foreground">{product.name}</b> ({product.code}) deixa de ser oferecido para novas contratações. O produto é arquivado, não excluído: assinaturas e histórico existentes são preservados.</>}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={confirm}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Arquivando...' : 'Arquivar produto'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function UnarchiveProductDialog({ product, onCancel, onConfirm }: { product: BillingProduct | null; onCancel: () => void; onConfirm: (productId: string) => Promise<unknown> }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const confirm = async () => {
    if (!product) return;
    setPending(true);
    setError(null);
    try { await onConfirm(product.id); onCancel(); }
    catch (err) { setError(message(err)); }
    finally { setPending(false); }
  };
  return (
    <AlertDialog open={product !== null} onOpenChange={(open) => !open && !pending && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Desarquivar produto?</AlertDialogTitle>
          <AlertDialogDescription>
            {product && <><b className="font-semibold text-foreground">{product.name}</b> voltará a aparecer entre os produtos ativos e será oferecido para novas contratações. Todos os preços associados também serão reativados, inclusive preços antigos que tenham sido substituídos.</>}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <Button disabled={pending} onClick={confirm}>{pending && <Loader2 className="animate-spin" />}{pending ? 'Desarquivando…' : 'Confirmar desarquivamento'}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PermanentlyDeleteProductDialog({ product, onCancel, onConfirm }: { product: BillingProduct | null; onCancel: () => void; onConfirm: (productId: string) => Promise<unknown> }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const confirm = async () => {
    if (!product) return;
    setPending(true);
    setError(null);
    try { await onConfirm(product.id); onCancel(); }
    catch (err) { setError(message(err)); }
    finally { setPending(false); }
  };
  return (
    <AlertDialog open={product !== null} onOpenChange={(open) => !open && !pending && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir produto permanentemente?</AlertDialogTitle>
          <AlertDialogDescription>
            {product && <><b className="font-semibold text-foreground">{product.name}</b> e seus preços serão removidos do cadastro local. Os objetos da Stripe não serão apagados. Produtos ligados a assinaturas históricas não podem ser excluídos.</>}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={confirm}>{pending && <Loader2 className="animate-spin" />}{pending ? 'Excluindo…' : 'Excluir permanentemente'}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
