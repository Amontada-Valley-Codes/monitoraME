'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, BellRing, Building2, CalendarClock, CircleAlert, FileText, MapPin, Target } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { companyDemoFixture, type NotificationItem } from './demo-fixture';
import type { Opportunity } from './types';
import { OpportunityDemoNotice, OpportunityPage } from './components/opportunity-ui';

const formatDate = (value: string) => new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeStyle: 'short',
}).format(new Date(value));

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

function relatedOpportunities(notification: NotificationItem) {
  if (notification.opportunityId) {
    return companyDemoFixture.opportunities.filter((item) => item.id === notification.opportunityId);
  }

  if (notification.type === 'match') {
    return companyDemoFixture.opportunities
      .filter((item) => item.matchScore >= 75 && item.status === 'open')
      .slice(0, notification.groupCount ?? 4);
  }

  return [];
}

export function NotificationDetailPage({ notification }: { notification: NotificationItem }) {
  const router = useRouter();
  const opportunities = relatedOpportunities(notification);

  return (
    <OpportunityPage className="bg-background">
      <div className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur sm:px-6">
        <Button type="button" variant="ghost" size="icon" onClick={() => router.push('/oportunidades/notificacoes')} aria-label="Voltar para notificações">
          <ArrowLeft />
        </Button>
        <span className="text-sm font-medium text-muted-foreground">Central de notificações</span>
      </div>

      <article className="mx-auto w-full max-w-[1480px] px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
        <header className="border-b pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{notification.read ? 'Notificação' : 'Nova notificação'}</Badge>
            <Badge variant="outline">Demonstração</Badge>
          </div>
          <h1 className="mt-4 max-w-5xl text-2xl font-semibold tracking-tight sm:text-3xl">{notification.title}</h1>
          <div className="mt-5 flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><BellRing className="size-5" /></span>
            <div>
              <p className="text-sm font-semibold">MonitoraME</p>
              <p className="text-xs text-muted-foreground">Alerta gerado para {companyDemoFixture.company.tradeName}</p>
            </div>
            <time className="ml-auto hidden text-xs text-muted-foreground sm:block">{formatDate(notification.createdAt)}</time>
          </div>
        </header>

        <div className="grid items-start gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_20rem] xl:gap-10">
          <main className="min-w-0">
          <section className="overflow-hidden rounded-xl border bg-card" aria-labelledby="notification-summary-title">
            <div className="flex items-start gap-4 p-5 sm:p-6">
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground', notification.severity === 'critical' && 'bg-destructive/10 text-destructive')}>
                {notification.severity === 'critical' ? <CircleAlert className="size-5" /> : <Target className="size-5" />}
              </span>
              <div>
                <h2 id="notification-summary-title" className="text-lg font-semibold">O que aconteceu</h2>
                <p className="mt-2 max-w-4xl text-sm leading-6 text-muted-foreground sm:text-base">{notification.description}</p>
              </div>
            </div>
            <dl className="grid gap-px border-t bg-border sm:grid-cols-2 xl:grid-cols-4">
              <SummaryDetail label="Motivo do alerta" value={notification.reason} />
              <SummaryDetail label="Recebida em" value={formatDate(notification.createdAt)} />
              {notification.score && <SummaryDetail label="Compatibilidade" value={`${notification.score}%`} />}
              {notification.confidence && <SummaryDetail label="Confiança" value={`${notification.confidence}%`} />}
            </dl>
          </section>

          {opportunities.length > 0 && (
            <section className="mt-8" aria-labelledby="related-opportunities-title">
              <div className="mb-4 flex items-end justify-between gap-4">
                <div>
                  <h2 id="related-opportunities-title" className="text-lg font-semibold">{opportunities.length > 1 ? 'Editais destacados neste alerta' : 'Edital relacionado'}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Confira os dados principais antes de seguir para a oportunidade.</p>
                </div>
                <Badge variant="secondary">{opportunities.length} {opportunities.length === 1 ? 'edital' : 'editais'}</Badge>
              </div>
              <div className="grid gap-3">
                {opportunities.map((opportunity) => <RelatedOpportunity key={opportunity.id} opportunity={opportunity} />)}
              </div>
            </section>
          )}

          {notification.type === 'document_expiry' && (
            <section className="mt-8 rounded-xl border bg-card p-5">
              <div className="flex items-start gap-3"><FileText className="mt-0.5 size-5 text-primary" /><div><h2 className="font-semibold">Documento monitorado</h2><p className="mt-1 text-sm text-muted-foreground">Certidão Federal · vencimento em 20 de outubro de 2026</p></div></div>
            </section>
          )}

          </main>

          <aside className="min-w-0 lg:sticky lg:top-20">
            <section className="overflow-hidden rounded-xl border bg-card" aria-labelledby="alert-action-title">
              <div className="px-5 py-5">
                <h2 id="alert-action-title" className="font-semibold">Próximo passo</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">Abra o conteúdo relacionado para conferir todos os dados e documentos disponíveis.</p>
              </div>
              <div className="border-t p-4">
                <Button asChild className="w-full">
                  <Link href={notification.destination.href}>{notification.destination.label}<ArrowRight /></Link>
                </Button>
              </div>
            </section>
            <div className="mt-3 rounded-lg bg-muted/40 px-4 py-3 text-xs leading-5 text-muted-foreground">
              Dados demonstrativos. Consulte a publicação oficial antes de tomar uma decisão. Propostas não são enviadas pelo MonitoraME.
            </div>
          </aside>
        </div>
      </article>

      <OpportunityDemoNotice className="px-4 pb-6">Ambiente demonstrativo · consulte sempre a publicação e os documentos oficiais</OpportunityDemoNotice>
    </OpportunityPage>
  );
}

function SummaryDetail({ label, value }: { label: string; value: string }) {
  return <div className="bg-card px-5 py-4"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-medium leading-snug">{value}</dd></div>;
}

function RelatedOpportunity({ opportunity }: { opportunity: Opportunity }) {
  return (
    <Link href={`/oportunidades/${opportunity.id}`} className="group grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-xl border bg-card p-4 outline-none hover:border-primary/30 hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:p-5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Building2 className="size-4" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium leading-snug group-hover:text-primary">{opportunity.title}</span>
        <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Building2 className="size-3" />{opportunity.organization}</span>
          <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{opportunity.city}/{opportunity.state}</span>
          <span className="inline-flex items-center gap-1"><CalendarClock className="size-3" />Até {new Intl.DateTimeFormat('pt-BR').format(new Date(opportunity.closingDate))}</span>
        </span>
      </span>
      <span className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:justify-end">
        <Badge>{opportunity.matchScore}% compatível</Badge>
        <Badge variant="outline">{currency.format(opportunity.estimatedValue)}</Badge>
        <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
