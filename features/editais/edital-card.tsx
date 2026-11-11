import Link from 'next/link';
import { CalendarDays, FileCheck2, Paperclip } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { EditalResumo } from './types';

function formatDate(value: string | null) {
  if (!value) return 'Não informado';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Não informado';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: value.includes('T') ? 'short' : undefined, timeZone: 'America/Fortaleza' }).format(date);
}

export function EditalCard({ edital }: { edital: EditalResumo }) {
  return <Card className="space-y-4 p-4 sm:p-5">
    <article aria-labelledby={`edital-${encodeURIComponent(edital.id)}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {edital.derived_status && <Badge variant="secondary">{edital.derived_status}</Badge>}
          {edital.modalidade && <Badge variant="outline">{edital.modalidade}</Badge>}
        </div>
        <span className="text-xs text-muted-foreground">Fonte: {edital.source || 'PNCP'}</span>
      </div>
      <h2 id={`edital-${encodeURIComponent(edital.id)}`} className="line-clamp-3 text-base font-semibold leading-6">{edital.objeto || 'Objeto não informado'}</h2>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-muted-foreground">Órgão</dt><dd className="font-medium">{edital.orgao?.nome || 'Órgão não informado'}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Unidade</dt><dd>{edital.unidade?.nome || 'Unidade não informada'}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Publicação</dt><dd>{formatDate(edital.data_publicacao)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Prazo para proposta</dt><dd className="font-medium">{formatDate(edital.prazo_proposta_final)}</dd></div>
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><FileCheck2 aria-hidden="true" className="size-4" />{edital.itens_disponiveis ? 'Itens disponíveis' : 'Sem itens disponíveis'}</span>
          <span className="inline-flex items-center gap-1.5"><Paperclip aria-hidden="true" className="size-4" />{edital.anexos_disponiveis ? 'Anexos disponíveis' : 'Sem anexos disponíveis'}</span>
          <span className="inline-flex items-center gap-1.5"><CalendarDays aria-hidden="true" className="size-4" />Ano da compra: {edital.ano_compra ?? 'Não informado'}</span>
        </div>
        <Button asChild variant="outline" size="sm"><Link href={`/oportunidades/edital/${edital.id.split('/').map(encodeURIComponent).join('/')}`}>Ver detalhes</Link></Button>
      </div>
    </article>
  </Card>;
}
