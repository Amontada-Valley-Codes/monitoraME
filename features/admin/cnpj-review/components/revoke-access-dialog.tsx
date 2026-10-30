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
  initialReason,
  pending,
  onCancel,
  onConfirm,
}: {
  review: CnpjCardReview | null;
  initialReason: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState(initialReason);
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
                restritos; as permissões são atualizadas na próxima sincronização da sessão. O pagamento não é alterado e a revogação pode ser revertida.
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <label htmlFor="revocation-reason" className="text-sm font-medium">Motivo da revogação</label>
          <Textarea
            id="revocation-reason"
            value={reason}
            maxLength={2000}
            disabled={pending}
            aria-invalid={touched && !valid}
            aria-describedby="revocation-reason-hint"
            onChange={(event) => setReason(event.target.value)}
          />
          <p id="revocation-reason-hint" className={cn('text-xs', touched && !valid ? 'text-destructive' : 'text-muted-foreground')}>
            Obrigatório, mínimo de {REVOCATION_REASON_MIN} caracteres. Fica registrado no histórico de revogações.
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

export function RevertRevocationDialog({
  review,
  pending,
  onCancel,
  onConfirm,
}: {
  review: CnpjCardReview | null;
  pending: boolean;
  onCancel: () => void;
  onConfirm: (justification: string) => void;
}) {
  const [justification, setJustification] = useState('');
  return (
    <AlertDialog open={review !== null} onOpenChange={(open) => !open && !pending && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reverter a revogação?</AlertDialogTitle>
          <AlertDialogDescription>
            {review && <><b className="font-semibold text-foreground">{review.company_name}</b> volta a ter o acesso previsto pela assinatura. A revogação anterior continua no histórico.</>}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <label htmlFor="revert-justification" className="text-sm font-medium">Justificativa (opcional)</label>
          <Textarea id="revert-justification" value={justification} maxLength={2000} disabled={pending} onChange={(event) => setJustification(event.target.value)} />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <Button disabled={pending} onClick={() => onConfirm(justification.trim())}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Revertendo...' : 'Reverter revogação'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
