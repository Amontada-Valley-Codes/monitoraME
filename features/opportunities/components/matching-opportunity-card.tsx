import Link from 'next/link';
import { ArrowRight, CalendarClock, Check, MapPin, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cardVariants } from '@/components/ui/card';
import type { Opportunity } from '../types';
import { SaveOpportunityButton } from './save-opportunity-button';

export function MatchingOpportunityCard({ opportunity, demo = false }: { opportunity: Opportunity; demo?: boolean }) {
  const closing = formatDeadline(opportunity.closingDate);
  return <article className={cardVariants({ variant: 'default', className: 'px-4 py-4 shadow-none sm:px-5' })}>
    <div className="flex min-w-0 items-start justify-between gap-3"><div className="min-w-0 flex-1"><h2 className="text-sm font-semibold leading-5 sm:text-[0.9375rem]">{opportunity.title}</h2><p className="mt-1 text-xs text-muted-foreground">{opportunity.organization}</p></div><Badge variant="success" className="shrink-0">{opportunity.matchScore}% compatível</Badge></div>
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5 text-brand" aria-hidden="true" />{opportunity.city}/{opportunity.state}</span><span>{opportunity.modality}</span><span className="inline-flex items-center gap-1.5"><CalendarClock className="size-3.5 text-brand" aria-hidden="true" />{opportunity.status === 'closed' ? 'Prazo encerrado' : `Prazo: ${closing}`}</span>{!demo && <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-brand" aria-hidden="true" />Confiança {opportunity.confidence}%</span>}</div>
    <p className="mt-3 line-clamp-2 text-sm leading-5 text-foreground/75">{opportunity.description}</p>
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2" aria-label="Motivos da compatibilidade">{opportunity.matchReasons.map((reason) => <li key={reason} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><Check className="size-3.5 shrink-0 text-brand" aria-hidden="true" />{reason}</li>)}</ul>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">{!demo && <p className="text-xs text-muted-foreground">CNAEs: {opportunity.relatedCnaes.join(' · ')}</p>}<div className="ml-auto flex items-center gap-2"><SaveOpportunityButton opportunity={opportunity} compact disableSaveAfterDeadline={demo} />{demo ? <Button asChild size="sm"><a href={opportunity.officialUrl} target="_blank" rel="noopener noreferrer">Ver no PNCP<ArrowRight /></a></Button> : <Button asChild size="sm"><Link href={`/oportunidades/${opportunity.id}`}>Ver edital<ArrowRight /></Link></Button>}</div></div>
  </article>;
}

function formatDeadline(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Prazo indisponível' : `Propostas até ${new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date)}`;
}
