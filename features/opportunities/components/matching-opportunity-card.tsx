import Link from 'next/link';
import { ArrowRight, CalendarClock, Check, MapPin, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { OpportunityMatchDto } from '../opportunities-api';
import { SaveOpportunityButton } from './save-opportunity-button';

export function MatchingOpportunityCard({ match }: { match: OpportunityMatchDto }) {
  const score = match.rankingScore == null ? null : Math.round(match.rankingScore * 100);
  const deadline = match.proposalDeadline ? formatDeadline(match.proposalDeadline) : 'Prazo não informado';
  return <article className="rounded-xl border bg-muted/80 px-4 py-4 transition-colors hover:border-brand/30 sm:px-5">
    <div className="flex min-w-0 items-start justify-between gap-3"><div className="min-w-0 flex-1"><h2 className="text-sm font-semibold leading-5 sm:text-[0.9375rem]">{match.title}</h2><p className="mt-1 text-xs text-muted-foreground">{match.agencyName ?? 'Órgão público não informado'}</p></div>{score !== null && <Badge variant="outline" className="shrink-0 border-success/30 bg-success-soft text-success">{score}% compatível</Badge>}</div>
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5 text-brand" aria-hidden="true" />{match.municipality ?? 'Município não informado'}/{match.state ?? '--'}</span><span>{match.modality ?? 'Modalidade não informada'}</span><span className="inline-flex items-center gap-1.5"><CalendarClock className="size-3.5 text-brand" aria-hidden="true" />{deadline}</span>{match.eligibility && <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-brand" aria-hidden="true" />{match.eligibility}</span>}</div>
    <p className="mt-3 line-clamp-2 text-sm leading-5 text-foreground/75">{match.objectText ?? match.description ?? 'Descrição não fornecida pela API.'}</p>
    {!!match.reasonCodes?.length && <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2" aria-label="Motivos da compatibilidade">{match.reasonCodes.map((reason) => <li key={reason} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><Check className="size-3.5 shrink-0 text-brand" aria-hidden="true" />{reason}</li>)}</ul>}
    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t pt-3"><SaveOpportunityButton procurementId={match.procurementId} /><Button asChild size="sm"><Link href={`/oportunidades/${encodeURIComponent(match.procurementId)}`}>Ver edital<ArrowRight /></Link></Button></div>
  </article>;
}

function formatDeadline(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Prazo indisponível' : `Propostas até ${new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date)}`;
}
