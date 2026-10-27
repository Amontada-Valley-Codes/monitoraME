'use client';

import { useState } from 'react';
import { FileText, History, Loader2, ShieldOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { CHECKED_FIELDS, REVIEW_NOTES_MIN, checkedFieldLabel } from '../rules';
import type { AuditEntry, CheckedField, CnpjCardReview, VerificationPayload } from '../types';
import { AccessBadge, PaymentBadge, VerificationBadge } from './review-badges';

const dateTime = (value: string) =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));

const auditLabel: Record<AuditEntry['action'], string> = {
  document_submitted: 'enviou o cartão CNPJ',
  payment_confirmed: 'confirmou o pagamento',
  access_granted: 'liberou o acesso após o pagamento',
  verification_validated: 'validou o cartão CNPJ',
  verification_divergent: 'registrou divergência no cartão CNPJ',
  access_revoked: 'revogou o acesso',
};

const registeredValue = (review: CnpjCardReview, field: CheckedField) =>
  ({
    cnpj: review.cnpj,
    legal_name: review.company_name,
    trade_name: review.trade_name ?? 'Não informado',
    company_size: review.company_size,
    address: review.address_label,
    registration_status: 'Ativa (declarada no cadastro)',
  })[field];

export function ReviewSheet({
  review,
  pending,
  onClose,
  onOpenDocument,
  onVerify,
  onRequestRevoke,
}: {
  review: CnpjCardReview | null;
  pending: boolean;
  onClose: () => void;
  onOpenDocument: (review: CnpjCardReview) => void;
  onVerify: (review: CnpjCardReview, payload: VerificationPayload) => void;
  onRequestRevoke: (review: CnpjCardReview) => void;
}) {
  return (
    <Sheet open={review !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
        {review && (
          <ReviewContent
            key={`${review.id}-${review.verification.status}-${review.audit_trail.length}`}
            review={review}
            pending={pending}
            onOpenDocument={onOpenDocument}
            onVerify={onVerify}
            onRequestRevoke={onRequestRevoke}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function ReviewContent({
  review,
  pending,
  onOpenDocument,
  onVerify,
  onRequestRevoke,
}: {
  review: CnpjCardReview;
  pending: boolean;
  onOpenDocument: (review: CnpjCardReview) => void;
  onVerify: (review: CnpjCardReview, payload: VerificationPayload) => void;
  onRequestRevoke: (review: CnpjCardReview) => void;
}) {
  const [divergent, setDivergent] = useState<Set<CheckedField>>(() => new Set(review.verification.divergent_fields));
  const [notes, setNotes] = useState(review.verification.notes ?? '');
  const [touched, setTouched] = useState(false);
  const revoked = review.verification.status === 'access_revoked';
  const hasDivergence = divergent.size > 0;
  const notesValid = notes.trim().length >= REVIEW_NOTES_MIN;

  const toggle = (field: CheckedField, matches: boolean) =>
    setDivergent((current) => {
      const next = new Set(current);
      if (matches) next.delete(field); else next.add(field);
      return next;
    });

  const submit = () => {
    setTouched(true);
    if (hasDivergence && !notesValid) return;
    onVerify(review, { result: hasDivergence ? 'divergent' : 'validated', divergent_fields: [...divergent], notes: notes.trim() });
  };

  return (
    <>
      <SheetHeader className="border-b p-5 pr-12">
        <div><VerificationBadge status={review.verification.status} /></div>
        <SheetTitle className="text-lg leading-snug">{review.company_name}</SheetTitle>
        <SheetDescription>Protocolo {review.protocol} · enviado em {dateTime(review.submitted_at)}</SheetDescription>
      </SheetHeader>

      <div className="space-y-5 p-5">
        <section aria-label="Pagamento e acesso" className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border p-3">
            <p className="text-[11px] font-medium uppercase text-muted-foreground">Pagamento</p>
            <div className="mt-2"><PaymentBadge status={review.payment.status} /></div>
            <p className="mt-2 text-xs text-muted-foreground">
              {review.payment.plan_name ? `Plano ${review.payment.plan_name}` : 'Sem plano'}
              {review.payment.confirmed_at && ` · ${dateTime(review.payment.confirmed_at)}`}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-[11px] font-medium uppercase text-muted-foreground">Acesso</p>
            <div className="mt-2"><AccessBadge status={review.access.status} /></div>
            <p className="mt-2 text-xs text-muted-foreground">Liberado pelo pagamento, não pela verificação.</p>
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm" aria-label="Cartão CNPJ">
          <span className="flex min-w-0 items-center gap-2">
            <FileText className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{review.document?.file_name ?? 'Cartão CNPJ não enviado'}</span>
              {review.document && <span className="text-xs text-muted-foreground">Enviado em {dateTime(review.document.uploaded_at)} · {Math.round(review.document.size_in_bytes / 1024)} KB</span>}
            </span>
          </span>
          <Button variant="outline" className="h-9 min-h-9!" disabled={!review.document} onClick={() => onOpenDocument(review)}>
            Abrir cartão CNPJ
          </Button>
        </section>

        <section aria-labelledby="checklist-title">
          <h3 id="checklist-title" className="text-sm font-semibold">Conferência com o cartão CNPJ</h3>
          <p className="mt-1 text-xs text-muted-foreground">Desmarque os dados que não conferem com o documento.</p>
          <ul className="mt-3 divide-y rounded-lg border">
            {CHECKED_FIELDS.map((field) => {
              const matches = !divergent.has(field);
              return (
                <li key={field} className={cn('flex items-center gap-3 px-3 py-2.5 text-sm', !matches && 'bg-destructive/5')}>
                  <Checkbox
                    id={`check-${field}`}
                    checked={matches}
                    disabled={revoked || pending}
                    onCheckedChange={(value) => toggle(field, value === true)}
                    aria-label={`${checkedFieldLabel[field]} confere com o cartão`}
                  />
                  <label htmlFor={`check-${field}`} className="min-w-0 flex-1">
                    <span className="block text-xs text-muted-foreground">{checkedFieldLabel[field]}</span>
                    <span className="block truncate font-medium">{registeredValue(review, field)}</span>
                  </label>
                  <span className={cn('text-xs font-medium', matches ? 'text-success' : 'text-destructive')}>{matches ? 'Confere' : 'Diverge'}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {!revoked && (
          <section className="space-y-2">
            <label htmlFor="review-notes" className="text-sm font-medium">Observações da verificação</label>
            <Textarea
              id="review-notes"
              value={notes}
              maxLength={1000}
              disabled={pending}
              aria-invalid={touched && hasDivergence && !notesValid}
              aria-describedby="review-notes-hint"
              onChange={(event) => setNotes(event.target.value)}
            />
            <p id="review-notes-hint" className={cn('text-xs', touched && hasDivergence && !notesValid ? 'text-destructive' : 'text-muted-foreground')}>
              {hasDivergence ? `Obrigatório em caso de divergência (mínimo de ${REVIEW_NOTES_MIN} caracteres).` : 'Opcional quando todos os dados conferem.'}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button className="h-9 min-h-9!" variant={hasDivergence ? 'destructive' : 'default'} disabled={pending || !review.document} onClick={submit}>
                {pending && <Loader2 className="animate-spin" />}
                {hasDivergence ? 'Registrar divergência' : 'Registrar como validado'}
              </Button>
              {review.verification.status === 'divergent' && review.access.status === 'active' && (
                <Button className="h-9 min-h-9!" variant="outline" disabled={pending} onClick={() => onRequestRevoke(review)}>
                  <ShieldOff />
                  Revogar acesso
                </Button>
              )}
            </div>
          </section>
        )}

        {review.verification.notes && review.verification.status !== 'awaiting_review' && (
          <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
            Último parecer de {review.verification.reviewer_name ?? 'administração'}: {review.verification.notes}
          </p>
        )}

        <section className="border-t pt-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <History className="size-4" />
            Trilha de auditoria
          </h3>
          <ol className="mt-3 space-y-3">
            {review.audit_trail.map((entry) => (
              <li key={entry.id} className="text-sm">
                <p><b className="font-semibold">{entry.actor_name}</b> {auditLabel[entry.action]}</p>
                {entry.reason && <p className="text-xs text-muted-foreground">Motivo: {entry.reason}</p>}
                <time className="text-xs text-muted-foreground" dateTime={entry.occurred_at}>{dateTime(entry.occurred_at)}</time>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
