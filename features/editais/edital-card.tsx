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
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: value.includes('T') ? 'short' : undefined, timeZone: 'America/Fortaleza' }).format(date);
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="min-w-0 space-y-1">
    <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</dt>
    <dd className="break-words font-mono text-sm font-medium tabular-nums text-foreground">{children}</dd>
  </div>;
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

  return <Card className="border-border/80 bg-card p-5 shadow-sm transition-colors hover:border-primary/30 sm:p-6 lg:p-7">
    <article aria-labelledby={`edital-${encodeURIComponent(edital.id)}`} className="space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 space-y-1.5">
          <p className="truncate text-base font-semibold text-foreground sm:text-lg">{orgao}</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            {local && <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden="true" className="size-4 text-[var(--icon-accent)]" />{local}</span>}
            {local && edital.modalidade && <span aria-hidden="true">·</span>}
            {edital.modalidade && <span>{edital.modalidade}</span>}
            {unidade && <><span aria-hidden="true">·</span><span className="max-w-full truncate">{unidade}</span></>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(edital.official_status || edital.situacao) && <Badge variant="default">{edital.official_status || edital.situacao}</Badge>}
          {edital.derived_status && <Badge variant="outline" className="border-primary/35 bg-primary/10 text-primary">{edital.derived_status}</Badge>}
        </div>
      </header>

      <section className="space-y-2">
        <h2 id={`edital-${encodeURIComponent(edital.id)}`} className="line-clamp-2 text-lg font-semibold leading-snug tracking-tight text-foreground sm:text-xl" title={edital.objeto || undefined}>{edital.objeto || 'Objeto não informado'}</h2>
        <p className="line-clamp-2 text-sm leading-6 text-muted-foreground sm:text-base">{edital.informacao_complementar || edital.objeto || 'Descrição não informada.'}</p>
      </section>

      <dl className="grid gap-x-6 gap-y-4 rounded-xl border border-border/70 bg-muted/30 px-4 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-4">
        <Detail label="Valor estimado">{edital.dados_semanticos?.valor_total_estimado ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(edital.dados_semanticos.valor_total_estimado)) : 'Não informado'}</Detail>
        <Detail label="Encerramento">{formatDate(edital.prazo_proposta_final)}</Detail>
        <Detail label="Publicação">{formatDate(publicacao)}</Detail>
        <Detail label="Ano da compra">{ano ?? 'Não informado'}</Detail>
      </dl>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-4">
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><FileCheck2 aria-hidden="true" className="size-4 text-[var(--icon-accent)]" />{edital.itens_disponiveis ? 'Itens disponíveis' : 'Sem itens disponíveis'}</span>
          <span className="inline-flex items-center gap-1.5"><Paperclip aria-hidden="true" className="size-4 text-[var(--icon-accent)]" />{edital.anexos_disponiveis ? 'Anexos disponíveis' : 'Sem anexos disponíveis'}</span>
          <span className="inline-flex items-center gap-1.5"><CalendarDays aria-hidden="true" className="size-4 text-[var(--icon-accent)]" />{edital.source || 'PNCP'}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SaveOpportunityButton procurementId={edital.id} />
          <Button asChild size="sm" className="h-9 px-4">
            <Link href={detalhesHref}>Ver detalhes <ArrowRight aria-hidden="true" className="text-primary-foreground" /></Link>
          </Button>
        </div>
      </footer>
    </article>
  </Card>;
}
