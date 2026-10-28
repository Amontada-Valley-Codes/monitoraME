import Link from 'next/link';
import { ArrowRight, Check, MapPin, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { Opportunity } from '../types';
import { SaveOpportunityButton } from './save-opportunity-button';

export function MatchingOpportunityCard({ opportunity }: { opportunity: Opportunity }) {
  const closing = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(opportunity.closingDate));
  return <article className="border-b px-4 py-5 last:border-b-0 sm:px-5">
    <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Badge>{opportunity.matchScore}% compatível</Badge><Badge variant="outline"><ShieldCheck />Confiança {opportunity.confidence}%</Badge></div><h2 className="mt-3 text-base font-semibold leading-snug">{opportunity.title}</h2><p className="mt-1 text-sm text-muted-foreground">{opportunity.organization}</p><p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3.5" />{opportunity.city}/{opportunity.state} · {opportunity.modality} · encerra em {closing}</p></div>
      <div className="w-full shrink-0 xl:w-52"><div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">Aderência do perfil</span><strong>{opportunity.matchScore}%</strong></div><Progress value={opportunity.matchScore} className="mt-2" /></div>
    </div>
    <div className="mt-4"><p className="text-xs font-semibold">Motivos da compatibilidade</p><ul className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{opportunity.matchReasons.map((reason) => <li key={reason} className="flex items-start gap-2 text-xs text-muted-foreground"><Check className="mt-0.5 size-3.5 shrink-0 text-success" />{reason}</li>)}</ul></div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3"><p className="text-xs text-muted-foreground">CNAEs relacionados: {opportunity.relatedCnaes.join(' · ')}</p><div className="flex items-center gap-2"><SaveOpportunityButton opportunity={opportunity} compact /><Button asChild size="sm"><Link href={`/oportunidades/${opportunity.id}`}>Ver edital<ArrowRight /></Link></Button></div></div>
  </article>;
}
