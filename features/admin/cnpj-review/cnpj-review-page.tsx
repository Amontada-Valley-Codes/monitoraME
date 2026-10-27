'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Info, RefreshCw, ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState } from '@/shared/components/states';
import { cn } from '@/lib/utils';
import { useAdminSession } from '../admin-session';
import { AdminPageHeader, AdminPageSkeleton } from '../components/admin-states';
import { canManageCompanies } from '../rules';
import { AccessBadge, PaymentBadge, VerificationBadge } from './components/review-badges';
import { ReviewSheet } from './components/review-sheet';
import { RevokeAccessDialog } from './components/revoke-access-dialog';
import { countByVerification, verificationStatusLabel } from './rules';
import type { CnpjCardReview, VerificationStatus } from './types';
import { useCnpjReviews } from './use-cnpj-reviews';

type Filter = 'all' | VerificationStatus;
const FILTERS: Filter[] = ['awaiting_review', 'divergent', 'validated', 'access_revoked', 'all'];
const date = (value: string) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(value));

export default function CnpjReviewPage() {
  const { role, demo } = useAdminSession();
  if (!canManageCompanies(role)) {
    return (
      <section role="alert" className="mx-auto mt-10 flex max-w-lg flex-col items-center gap-3 rounded-xl border bg-card p-10 text-center">
        <ShieldAlert className="size-8 text-destructive" aria-hidden />
        <h1 className="text-lg font-semibold">Acesso restrito a administradores</h1>
        <p className="text-sm text-muted-foreground">A revisão de cartões CNPJ e a revogação de acesso são exclusivas do perfil Administrador.</p>
        <Button asChild variant="outline"><Link href="/admin">Voltar ao painel</Link></Button>
      </section>
    );
  }
  return <CnpjReviewQueue reviewerName={demo ? 'Administrador (demonstração)' : 'Administrador'} />;
}

function CnpjReviewQueue({ reviewerName }: { reviewerName: string }) {
  const { state, pendingId, reload, verify, revoke, openDocument } = useCnpjReviews(reviewerName);
  const [filter, setFilter] = useState<Filter>('awaiting_review');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revokeId, setRevokeId] = useState<string | null>(null);

  const reviews = useMemo(() => (state.status === 'ready' ? state.reviews : []), [state]);
  const counts = useMemo(() => countByVerification(reviews), [reviews]);
  const visible = reviews
    .filter((review) => filter === 'all' || review.verification.status === filter)
    .sort((a, b) => a.submitted_at.localeCompare(b.submitted_at));
  const selected = reviews.find((review) => review.id === selectedId) ?? null;
  const revoking = reviews.find((review) => review.id === revokeId) ?? null;

  return (
    <div className="mx-auto max-w-[1480px]">
      <AdminPageHeader title="Verificação do cartão CNPJ" description="Revisão posterior dos dados da empresa, sem bloquear cadastro, pagamento ou acesso.">
        <div className="flex items-center gap-2">
          {state.status === 'ready' && state.source === 'demo' && <Badge variant="secondary">Dados demonstrativos</Badge>}
          <Button variant="outline" className="h-9 min-h-9!" disabled={state.status === 'loading'} onClick={reload}>
            <RefreshCw className={cn(state.status === 'loading' && 'animate-spin')} />
            Sincronizar fila
          </Button>
        </div>
      </AdminPageHeader>

      <Alert className="mb-4">
        <Info />
        <AlertTitle>O acesso é liberado pelo pagamento confirmado</AlertTitle>
        <AlertDescription>
          A verificação acontece depois. Em caso de divergência ou fraude, registre a divergência e revogue o acesso com motivo; tudo fica na trilha de auditoria.
        </AlertDescription>
      </Alert>

      {state.status === 'loading' ? (
        <AdminPageSkeleton label="Carregando cartões CNPJ para revisão" />
      ) : state.status === 'error' ? (
        <ErrorState onRetry={reload} />
      ) : (
        <div className="space-y-4">
          <section aria-label="Resumo da verificação" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(['awaiting_review', 'divergent', 'validated', 'access_revoked'] as VerificationStatus[]).map((status) => (
              <Card key={status} className="gap-1 p-4 shadow-none">
                <span className="text-xs text-muted-foreground">{verificationStatusLabel[status]}</span>
                <strong className={cn('metric text-2xl text-foreground', status === 'divergent' && counts.divergent > 0 && 'text-destructive')}>{counts[status]}</strong>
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
                {visible.map((review) => (
                  <ReviewRow key={review.id} review={review} pending={pendingId === review.id} onOpen={() => setSelectedId(review.id)} />
                ))}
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
        onClose={() => setSelectedId(null)}
        onOpenDocument={openDocument}
        onVerify={(review, payload) => void verify(review, payload)}
        onRequestRevoke={(review) => setRevokeId(review.id)}
      />
      <RevokeAccessDialog
        key={revokeId ?? 'closed'}
        review={revoking}
        pending={revoking !== null && pendingId === revoking.id}
        onCancel={() => setRevokeId(null)}
        onConfirm={async (reason) => {
          if (!revoking) return;
          if (await revoke(revoking, { access_request_id: revoking.id, reason })) setRevokeId(null);
        }}
      />
    </div>
  );
}

function ReviewRow({ review, pending, onOpen }: { review: CnpjCardReview; pending: boolean; onOpen: () => void }) {
  return (
    <li className={cn('flex flex-wrap items-center gap-4 p-4 sm:px-5', pending && 'opacity-60')}>
      <div className="min-w-56 flex-1">
        <p className="truncate font-semibold">{review.company_name}</p>
        <p className="text-xs text-muted-foreground">
          {review.cnpj} · {review.company_size} · {review.municipality_name}/{review.uf} · {review.protocol} · enviado em {date(review.submitted_at)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <PaymentBadge status={review.payment.status} />
        <AccessBadge status={review.access.status} />
        <VerificationBadge status={review.verification.status} />
      </div>
      <Button variant={review.verification.status === 'awaiting_review' ? 'default' : 'outline'} className="h-9 min-h-9!" onClick={onOpen}>
        {review.verification.status === 'awaiting_review' ? 'Revisar' : 'Ver verificação'}
      </Button>
    </li>
  );
}
