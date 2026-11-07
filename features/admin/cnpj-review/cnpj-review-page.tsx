'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Info, RefreshCw, ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/shared/components/states';
import { cn } from '@/lib/utils';
import { useAdminSession } from '../admin-session';
import { AdminPageHeader, AdminPageSkeleton } from '../components/admin-states';
import { canManageCompanies } from '../rules';
import { AccessBadge, PaymentBadge, VerificationBadge } from './components/review-badges';
import { ReviewSheet } from './components/review-sheet';
import { RevertRevocationDialog, RevokeAccessDialog } from './components/revoke-access-dialog';
import { countByVerification, verificationStatusLabel } from './rules';
import type { CnpjCardDocument, CnpjCardReview, VerificationStatus } from './types';
import { useCnpjReviews } from './use-cnpj-reviews';
import { DocumentViewerDialog } from './components/document-viewer-dialog';

type Filter = 'all' | VerificationStatus;
const STATUSES: VerificationStatus[] = ['awaiting_review', 'validated', 'rejected', 'access_revoked'];
const FILTERS: Filter[] = [...STATUSES, 'all'];
const date = (value: string) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(value));

function Restricted({ message }: { message: string }) {
  return (
    <section role="alert" className="mx-auto mt-10 flex max-w-lg flex-col items-center gap-3 rounded-xl border bg-card p-10 text-center">
      <ShieldAlert className="size-8 text-destructive" aria-hidden />
      <h1 className="text-lg font-semibold">Acesso restrito a administradores</h1>
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button asChild variant="outline"><Link href="/admin">Voltar ao painel</Link></Button>
    </section>
  );
}

export default function CnpjReviewPage() {
  const { role, demo } = useAdminSession();
  if (!canManageCompanies(role)) return <Restricted message="A revisão de cartões CNPJ e a revogação de acesso são exclusivas do perfil Administrador." />;
  return <CnpjReviewQueue reviewerName={demo ? 'Administrador (demonstração)' : 'Administrador'} demoSession={demo} />;
}

function CnpjReviewQueue({ reviewerName, demoSession }: { reviewerName: string; demoSession: boolean }) {
  const queue = useCnpjReviews(reviewerName, demoSession);
  const { state, pendingId } = queue;
  const [filter, setFilter] = useState<Filter>('awaiting_review');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<{ id: string; reason: string } | null>(null);
  const [revertingId, setRevertingId] = useState<string | null>(null);
  const [viewingDocument, setViewingDocument] = useState<CnpjCardDocument | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);

  const reviews = useMemo(() => (state.status === 'ready' ? state.reviews : []), [state]);
  const counts = useMemo(() => countByVerification(reviews), [reviews]);
  if (state.status === 'error') return <Restricted message={state.message} />;

  const visible = reviews
    .filter((review) => filter === 'all' || review.verification.status === filter)
    .sort((a, b) => (a.submitted_at ?? '').localeCompare(b.submitted_at ?? ''));
  const find = (id: string | null) => reviews.find((review) => review.id === id) ?? null;
  const selected = find(selectedId);
  const revokingReview = find(revoking?.id ?? null);
  const revertingReview = find(revertingId);

  return (
    <div className="mx-auto max-w-[1480px]">
      <AdminPageHeader title="Solicitações de acesso" description="Analise documentos, aprove solicitações e acompanhe revogações de acesso empresarial.">
        <div className="flex items-center gap-2">
          {state.status === 'ready' && state.source === 'demo' && <Badge variant="secondary">Dados demonstrativos</Badge>}
          <Button variant="outline" className="h-9 min-h-9!" disabled={state.status === 'loading'} onClick={queue.reload}>
            <RefreshCw className={cn(state.status === 'loading' && 'animate-spin')} />
            Sincronizar fila
          </Button>
        </div>
      </AdminPageHeader>

      <Alert className="mb-4">
        <Info />
        <AlertTitle>A aprovação ativa a empresa</AlertTitle>
        <AlertDescription>
          Aprovar uma solicitação em análise ativa a empresa. A revogação suspende o acesso, sem cancelar assinatura ou iniciar reembolso, e pode ser revertida com justificativa.
        </AlertDescription>
      </Alert>

      {state.status === 'loading' ? (
        <AdminPageSkeleton label="Carregando cartões CNPJ para revisão" />
      ) : (
        <div className="space-y-4">
          <section aria-label="Resumo da verificação" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {STATUSES.map((status) => (
              <Card key={status} className="gap-1 p-4 shadow-none">
                <span className="text-xs text-muted-foreground">{verificationStatusLabel[status]}</span>
                <strong className={cn('metric text-2xl text-foreground', status === 'access_revoked' && counts.access_revoked > 0 && 'text-destructive')}>{counts[status]}</strong>
              </Card>
            ))}
          </section>

          <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar por situação da verificação">
            {FILTERS.map((value) => (
              <Button key={value} variant={filter === value ? 'default' : 'outline'} className="h-9 min-h-9!" aria-pressed={filter === value} onClick={() => setFilter(value)}>
                {value === 'all' ? 'Todas' : verificationStatusLabel[value]}
                <span className="text-xs opacity-80">{value === 'all' ? reviews.length : counts[value]}</span>
              </Button>
            ))}
          </div>

          <Card className="gap-0 overflow-hidden py-0 shadow-sm">
            {visible.length ? (
              <ul className="divide-y">
                {visible.map((review) => <ReviewRow key={review.id} review={review} pending={pendingId === review.id} onOpen={() => setSelectedId(review.id)} />)}
              </ul>
            ) : (
              <div className="p-6">
                <EmptyState title="Nenhum cartão CNPJ nesta situação" description="Escolha outro filtro para ver as demais verificações." />
              </div>
            )}
          </Card>
        </div>
      )}

      <ReviewSheet
        review={selected}
        pending={selected !== null && pendingId === selected.id}
        viewingDocument={viewingDocument}
        isViewerOpen={isViewerOpen}
        onCloseViewer={() => {
          setIsViewerOpen(false);
          setViewingDocument(null);
        }}
        onClose={() => setSelectedId(null)}
        onOpenDocument={(_review, doc) => {
          setViewingDocument(doc);
          setIsViewerOpen(true);
        }}
        onValidate={(review, comment) =>
          void queue.validate(review, { review_comment: comment })
        }
        onRequestRevoke={(review, reason) =>
          setRevoking({ id: review.id, reason })
        }
        onRequestRevert={(review) =>
          setRevertingId(review.id)
        }
      />

      <DocumentViewerDialog
        document={viewingDocument}
        isOpen={isViewerOpen}
        onClose={() => {
          setIsViewerOpen(false);
        }}
      />
      <RevokeAccessDialog
        key={revoking ? `${revoking.id}-${revoking.reason}` : 'closed'}
        review={revokingReview}
        initialReason={revoking?.reason ?? ''}
        pending={revokingReview !== null && pendingId === revokingReview.id}
        onCancel={() => setRevoking(null)}
        onConfirm={async (reason) => {
          if (revokingReview && (await queue.revoke(revokingReview, { reason }))) setRevoking(null);
        }}
      />
      <RevertRevocationDialog
        key={revertingId ?? 'revert-closed'}
        review={revertingReview}
        pending={revertingReview !== null && pendingId === revertingReview.id}
        onCancel={() => setRevertingId(null)}
        onConfirm={async (justification) => {
          if (revertingReview && (await queue.revert(revertingReview, { justification }))) setRevertingId(null);
        }}
      />
    </div>
  );
}

function ReviewRow({ review, pending, onOpen }: { review: CnpjCardReview; pending: boolean; onOpen: () => void }) {
  const details = [review.cnpj, review.company_size, review.address_label, review.protocol, review.submitted_at && `enviado em ${date(review.submitted_at)}`].filter(Boolean);
  return (
    <li className={cn('flex flex-wrap items-center gap-4 p-4 sm:px-5', pending && 'opacity-60')}>
      <div className="min-w-56 flex-1">
        <p className="truncate font-semibold">{review.company_name}</p>
        <p className="text-xs text-muted-foreground">{details.join(' · ')}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <PaymentBadge status={review.payment?.status ?? null} />
        <AccessBadge status={review.access.status} />
        <VerificationBadge status={review.verification.status} />
      </div>
      <Button variant={review.verification.status === 'awaiting_review' ? 'default' : 'outline'} className="h-9 min-h-9!" onClick={onOpen}>
        {review.verification.status === 'awaiting_review' ? 'Revisar' : 'Ver verificação'}
      </Button>
    </li>
  );
}
