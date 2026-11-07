'use client';

import { useState } from 'react';
import { FileText, History, Loader2, ShieldCheck, ShieldOff, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { CHECKED_FIELDS, checkedFieldLabel, suggestedRevocationReason } from '../rules';
import type { AuditEntry, CheckedField, CnpjCardDocument, CnpjCardReview } from '../types';
import { AccessBadge, PaymentBadge, VerificationBadge } from './review-badges';
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { DocumentViewerDialog } from "./document-viewer-dialog";

const dateTime = (value: string) =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));

const auditLabel: Record<AuditEntry['action'], string> = {
  document_submitted: 'enviou o cartão CNPJ',
  payment_confirmed: 'confirmou o pagamento',
  access_granted: 'ativou a empresa ao aprovar a solicitação',
  verification_validated: 'aprovou a solicitação de acesso',
  access_rejected: 'rejeitou a solicitação de acesso',
  access_revoked: 'revogou o acesso',
  revocation_reverted: 'reverteu a revogação',
};

const registeredValue = (review: CnpjCardReview, field: CheckedField) =>
  ({
    cnpj: review.cnpj,
    legal_name: review.company_name,
    trade_name: review.trade_name,
    company_size: review.company_size,
    address: review.address_label,
    registration_status: 'Ativa (declarada no cadastro)',
  })[field] ?? 'Não informado pela API';

export type ReviewActions = {
  onOpenDocument: (review: CnpjCardReview, document: CnpjCardDocument) => void;
  onValidate: (review: CnpjCardReview, comment: string) => void;
  onRequestRevoke: (review: CnpjCardReview, suggestedReason: string) => void;
  onRequestRevert: (review: CnpjCardReview) => void;
};

export function ReviewSheet({
  review,
  pending,
  onClose,
  onOpenDocument,
  viewingDocument,
  isViewerOpen,
  onCloseViewer,
  ...actions
}: {
  review: CnpjCardReview | null;
  pending: boolean;
  onClose: () => void;
  viewingDocument: CnpjCardDocument | null;
  isViewerOpen: boolean;
  onCloseViewer: () => void;
} & ReviewActions) {
  return (
    <BaseDialog.Root
      open={review !== null}
      onOpenChange={(open) => {
        if (!open && !isViewerOpen) {
          onClose();
        }
      }}
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop
          className="
            fixed inset-0 z-50 bg-black/50
            transition-opacity
            data-starting-style:opacity-0
            data-ending-style:opacity-0
          "
        />

        <BaseDialog.Popup
          className="
            fixed inset-y-0 right-0 z-50
            flex h-dvh w-full flex-col
            overflow-y-auto border-l
            bg-background shadow-lg
            outline-none sm:max-w-xl
          "
        >
          <BaseDialog.Close
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-4 top-4 z-10"
                aria-label="Fechar painel"
              />
            }
          >
            <X className="size-4" />
          </BaseDialog.Close>

          {review && (
            <ReviewContent
              key={`${review.id}-${review.verification.status}-${review.audit_trail.length}`}
              review={review}
              pending={pending}
              onOpenDocument={onOpenDocument}
              {...actions}
            />
          )}

          <DocumentViewerDialog
            document={viewingDocument}
            isOpen={isViewerOpen}
            onClose={onCloseViewer}
          />
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

function ReviewContent({ review, pending, onOpenDocument, onValidate, onRequestRevoke, onRequestRevert }: { review: CnpjCardReview; pending: boolean } & ReviewActions) {
  const [divergent, setDivergent] = useState<Set<CheckedField>>(() => new Set());
  const [notes, setNotes] = useState('');
  const revoked = review.verification.status === 'access_revoked';
  const rejected = review.verification.status === 'rejected';
  const canApprove = review.approval_available ?? review.verification.status === 'awaiting_review';
  const hasDivergence = divergent.size > 0;

  const toggle = (field: CheckedField, matches: boolean) =>
    setDivergent((current) => {
      const next = new Set(current);
      if (matches) next.delete(field); else next.add(field);
      return next;
    });

  return (
    <>
      <div className="border-b p-5 pr-12">
        <div>
          <VerificationBadge
            status={review.verification.status}
          />
        </div>

        <BaseDialog.Title className="mt-2 text-lg font-semibold leading-snug">
          {review.company_name}
        </BaseDialog.Title>

        <BaseDialog.Description className="mt-1 text-sm text-muted-foreground">
          CNPJ {review.cnpj}
          {review.protocol && ` · protocolo ${review.protocol}`}
          {review.submitted_at &&
            ` · enviado em ${dateTime(review.submitted_at)}`}
        </BaseDialog.Description>
      </div>

      <div className="space-y-5 p-5 ">
        <section aria-label="Pagamento e acesso" className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border p-3">
            <p className="text-[11px] font-medium uppercase text-muted-foreground">Pagamento</p>
            <div className="mt-2"><PaymentBadge status={review.payment?.status ?? null} /></div>
            <p className="mt-2 text-xs text-muted-foreground">
              {review.payment ? `${review.payment.plan_name ? `Plano ${review.payment.plan_name}` : 'Sem plano'}${review.payment.confirmed_at ? ` · ${dateTime(review.payment.confirmed_at)}` : ''}` : 'Consultado na assinatura da empresa.'}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-[11px] font-medium uppercase text-muted-foreground">Acesso</p>
            <div className="mt-2"><AccessBadge status={review.access.status} /></div>
            <p className="mt-2 text-xs text-muted-foreground">A aprovação ativa a empresa. A revogação suspende esse acesso.</p>
          </div>
        </section>

        <section aria-label="Cartão CNPJ" className="space-y-2">
          {review.documents.length ? (
            review.documents.map((doc) => (
              <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <FileText className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{doc.file_name}</span>
                    <span className="text-xs text-muted-foreground">{doc.mime_type} · {Math.round(doc.size_in_bytes / 1024)} KB</span>
                  </span>
                </span>
                <Button variant="outline" className="h-9 min-h-9!" onClick={() => onOpenDocument(review, doc)}>Abrir documento</Button>
              </div>
            ))
          ) : (
            <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">A empresa ainda não enviou o cartão CNPJ.</p>
          )}
        </section>

        {!revoked && !rejected && (
          <>
            <section aria-labelledby="checklist-title">
              <h3 id="checklist-title" className="text-sm font-semibold">Análise do cartão CNPJ</h3>
              <p className="mt-1 text-xs text-muted-foreground">Desmarque os dados que não conferem com o documento.</p>
              <ul className="mt-3 divide-y rounded-lg border">
                {CHECKED_FIELDS.map((field) => {
                  const matches = !divergent.has(field);
                  return (
                    <li key={field} className={cn('flex items-center gap-3 px-3 py-2.5 text-sm', !matches && 'bg-destructive/5')}>
                      <Checkbox
                        id={`check-${field}`}
                        checked={matches}
                        disabled={pending}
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

            <section className="space-y-2">
              <label htmlFor="review-notes" className="text-sm font-medium">Comentário da análise</label>
              <Textarea id="review-notes" value={notes} maxLength={2000} disabled={pending} onChange={(event) => setNotes(event.target.value)} />
              <p className="text-xs text-muted-foreground">
                {hasDivergence ? 'Em caso de divergência, a revogação registra o motivo no histórico da empresa.' : 'Opcional: fica como comentário da validação.'}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {hasDivergence && review.access.status === 'active' ? (
                  <Button className="h-9 min-h-9!" variant="destructive" disabled={pending} onClick={() => onRequestRevoke(review, suggestedRevocationReason([...divergent], notes))}>
                    <ShieldOff />
                    Revogar acesso
                  </Button>
                ) : hasDivergence ? (
                  <p className="text-xs text-muted-foreground">Só é possível revogar acesso de uma empresa ativa. Esta solicitação ainda não foi aprovada.</p>
                ) : review.verification.status === 'awaiting_review' && (
                  <Button className="h-9 min-h-9!" disabled={pending || !review.documents.length || !canApprove} onClick={() => onValidate(review, notes)}>
                    {pending ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
                    Aprovar e ativar empresa
                  </Button>
                )}
              </div>
            </section>
          </>
        )}

        {revoked && (
          <section className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
            <p><b className="font-semibold">Acesso revogado</b>{review.access.revoked_at && ` em ${dateTime(review.access.revoked_at)}`}.</p>
            {review.verification.notes && <p className="text-xs text-muted-foreground">Motivo: {review.verification.notes}</p>}
            <Button className="h-9 min-h-9!" variant="outline" disabled={pending} onClick={() => onRequestRevert(review)}>
              <Undo2 />
              Reverter revogação
            </Button>
          </section>
        )}

        {(review.verification.status === 'validated' || rejected) && review.verification.notes && (
          <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">Comentário da análise: {review.verification.notes}</p>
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
            {!review.audit_trail.length && <li className="text-xs text-muted-foreground">Sem eventos registrados.</li>}
          </ol>
        </section>
      </div>
    </>
  );
}
