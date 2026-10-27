'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { REVOCATION_REASON_MIN } from '../rules';
import type { CnpjCardReview } from '../types';

export function RevokeAccessDialog({
  review,
  pending,
  onCancel,
  onConfirm,
}: {
  review: CnpjCardReview | null;
  pending: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState(review?.verification.notes ?? '');
  const [touched, setTouched] = useState(false);
  const valid = reason.trim().length >= REVOCATION_REASON_MIN;

  return (
    <AlertDialog open={review !== null} onOpenChange={(open) => !open && !pending && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revogar acesso da empresa?</AlertDialogTitle>
          <AlertDialogDescription>
            {review && (
              <>
                <b className="font-semibold text-foreground">{review.company_name}</b> · CNPJ {review.cnpj}. A empresa perde o acesso aos módulos
                restritos e as sessões ativas são encerradas na próxima sincronização. O pagamento não é alterado por esta ação.
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <label htmlFor="revocation-reason" className="text-sm font-medium">Motivo da revogação</label>
          <Textarea
            id="revocation-reason"
            value={reason}
            maxLength={500}
            disabled={pending}
            aria-invalid={touched && !valid}
            aria-describedby="revocation-reason-hint"
            onChange={(event) => setReason(event.target.value)}
          />
          <p id="revocation-reason-hint" className={cn('text-xs', touched && !valid ? 'text-destructive' : 'text-muted-foreground')}>
            Obrigatório, mínimo de {REVOCATION_REASON_MIN} caracteres. Fica registrado na trilha de auditoria.
          </p>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => {
              setTouched(true);
              if (valid) onConfirm(reason.trim());
            }}
          >
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Revogando...' : 'Revogar acesso'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
