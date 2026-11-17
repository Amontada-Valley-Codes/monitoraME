
import Link from 'next/link';
import { ArrowRight, CalendarDays, FileCheck2, MapPin, Paperclip } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SaveOpportunityButton } from '@/features/opportunities/components/save-opportunity-button';
import type { EditalResumo } from './types';

function formatDate(value: string | null) {
  if (!value) return 'Não informado';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Não informado';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: value.includes('T') ? 'short' : undefined,
    timeZone: 'America/Fortaleza',
  }).format(date);
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 space-y-0.5">
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="break-words font-mono text-sm font-medium tabular-nums text-foreground">{children}</dd>
    </div>
  );
}

export function EditalCard({ edital }: { edital: EditalResumo }) {
  const orgao = edital.orgao?.nome || edital.orgao?.razaoSocial || 'Órgão não informado';
  const unidade = edital.unidade?.nome || edital.unidade?.nomeUnidade;
  const municipio = edital.unidade?.municipioNome;
  const uf = edital.unidade?.ufSigla;
  const local = [municipio, uf].filter(Boolean).join('/');
  const ano = edital.ano_compra ?? (Number(edital.id.match(/\/(\d{4})(?:\/|$)/)?.[1]) || null);
  const publicacao = edital.data_publicacao || edital.dados_semanticos?.data_publicacao?.valor || null;
  const detalhesHref = `/oportunidades/edital/${edital.id.split('/').map(encodeURIComponent).join('/')}`;

  return (
    <Card className="border-border/80 bg-card p-3.5 shadow-sm transition-colors hover:border-primary/30 sm:p-5">
      <article aria-labelledby={`edital-${encodeURIComponent(edital.id)}`} className="space-y-3.5">
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 space-y-1">
            <p className="truncate text-base font-semibold text-foreground">{orgao}</p>

            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground">
              {local && (
                <span className="inline-flex items-center gap-1">
                  <MapPin aria-hidden="true" className="size-3.5 text-[var(--icon-accent)]" />
                  {local}
                </span>
              )}
              {local && edital.modalidade && <span aria-hidden="true">·</span>}
              {edital.modalidade && <span>{edital.modalidade}</span>}
              {unidade && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="max-w-full truncate">{unidade}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-1.5">
            {(edital.official_status || edital.situacao) && (
              <Badge variant="default" className="px-2 py-0.5 text-[11px]">
                {edital.official_status || edital.situacao}
              </Badge>
            )}
            {edital.derived_status && (
              <Badge variant="outline" className="border-primary/35 bg-primary/10 px-2 py-0.5 text-[11px] text-primary">
                {edital.derived_status}
              </Badge>
            )}
          </div>
        </header>

        <section>
          <h2
            id={`edital-${encodeURIComponent(edital.id)}`}
            className="line-clamp-2 text-base font-semibold leading-snug tracking-tight text-foreground"
            title={edital.objeto || undefined}
          >
            {edital.objeto || 'Objeto não informado'}
          </h2>
        </section>

        <dl className="grid gap-x-4 gap-y-2.5 rounded-lg border border-border/70 bg-muted/30 px-3 py-3 sm:grid-cols-2 lg:grid-cols-4">
          <Detail label="Valor estimado">
            {edital.dados_semanticos?.valor_total_estimado
              ? new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                }).format(Number(edital.dados_semanticos.valor_total_estimado))
              : 'Não informado'}
          </Detail>

          <Detail label="Encerramento">{formatDate(edital.prazo_proposta_final)}</Detail>
          <Detail label="Publicação">{formatDate(publicacao)}</Detail>
          <Detail label="Ano da compra">{ano ?? 'Não informado'}</Detail>
        </dl>

        <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border/70 pt-3">
          <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <FileCheck2 aria-hidden="true" className="size-3.5 text-[var(--icon-accent)]" />
              {edital.itens_disponiveis ? 'Itens disponíveis' : 'Sem itens disponíveis'}
            </span>

            <span className="inline-flex items-center gap-1">
              <Paperclip aria-hidden="true" className="size-3.5 text-[var(--icon-accent)]" />
              {edital.anexos_disponiveis ? 'Anexos disponíveis' : 'Sem anexos disponíveis'}
            </span>

            <span className="inline-flex items-center gap-1">
              <CalendarDays aria-hidden="true" className="size-3.5 text-[var(--icon-accent)]" />
              {edital.source || 'PNCP'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SaveOpportunityButton procurementId={edital.id} compact />
            <Button asChild size="sm" className="h-8 px-3 text-sm">
              <Link href={detalhesHref}>
                Ver detalhes
                <ArrowRight aria-hidden="true" className="size-3.5 text-primary-foreground" />
              </Link>
            </Button>
          </div>
        </footer>
      </article>
    </Card>
  );
}
