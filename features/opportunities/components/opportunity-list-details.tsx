'use client';

import Link from 'next/link';
import { Building2, CalendarClock, CircleDollarSign, ExternalLink, FileText, MapPin, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { SaveOpportunityButton } from './save-opportunity-button';
import { officialStatusLabel } from '../portfolio';
import { OPPORTUNITY_STAGES, type OpportunityStage } from '../saved-opportunities';
import type { Opportunity } from '../types';

type Props = {
  opportunity: Opportunity | null;
  stage: OpportunityStage | undefined;
  onClose: () => void;
  onStageChange: (stage: OpportunityStage) => void;
};

const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Não informado'
    : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', ...(value.includes('T') ? { timeStyle: 'short' as const } : {}) }).format(date);
};

const money = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value);

export function OpportunityListDetails({ opportunity, stage, onClose, onStageChange }: Props) {
  return (
    <Dialog open={opportunity !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-black/10 dark:bg-black/25"
        className="!fixed !inset-4 !h-[calc(100dvh-4rem)] !max-h-[calc(100dvh-2rem)] !w-auto !max-w-none my-auto !translate-x-0 !translate-y-0 !gap-0 !overflow-hidden !rounded-xl !border !bg-background !p-0 !text-foreground !ring-0"
      >
        {opportunity && (
          <div className="flex h-full min-h-0 flex-col">
            <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4 sm:px-6">
              <span className="min-w-0 flex-1 truncate text-sm font-medium">Detalhes do edital</span>
              <Button type="button" variant="ghost" size="icon-sm" onClick={onClose} aria-label="Fechar detalhes do edital"><X /></Button>
            </header>

            <DialogDescription className="sr-only">Detalhes do edital salvo e informações de acompanhamento na carteira.</DialogDescription>

            <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
              <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
                <div className="mx-auto max-w-4xl space-y-8 px-5 py-7 sm:px-8 sm:py-9">
                  <section>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground"><Building2 className="size-4 text-brand" aria-hidden="true" />{opportunity.organization}</span>
                      <Badge variant="outline">{officialStatusLabel[opportunity.status]}</Badge>
                    </div>
                    <DialogTitle className="max-w-4xl text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{opportunity.title}</DialogTitle>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Badge variant="secondary">{opportunity.modality}</Badge>
                      <Badge variant="outline" className="gap-1"><MapPin className="size-3 text-brand" aria-hidden="true" />{opportunity.city}/{opportunity.state}</Badge>
                      {stage && <Badge variant="outline">{OPPORTUNITY_STAGES.find((item) => item.id === stage)?.label}</Badge>}
                    </div>
                  </section>

                  <section className="border-t pt-6" aria-labelledby="opportunity-description-title">
                    <h2 id="opportunity-description-title" className="text-lg font-semibold">Descrição do edital</h2>
                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-foreground/80">{opportunity.description || 'Descrição não informada na oportunidade salva.'}</p>
                  </section>

                  <section className="border-t pt-6" aria-labelledby="opportunity-data-title">
                    <h2 id="opportunity-data-title" className="text-lg font-semibold">Dados da oportunidade</h2>
                    <dl className="mt-4 grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2">
                      <Detail label="Valor estimado" value={money(opportunity.estimatedValue)} icon={CircleDollarSign} />
                      <Detail label="Abertura da sessão" value={formatDate(opportunity.openingDate)} icon={CalendarClock} />
                      <Detail label="Prazo final para propostas" value={formatDate(opportunity.closingDate)} icon={CalendarClock} />
                      <Detail label="Fonte dos dados" value={opportunity.source} icon={FileText} />
                    </dl>
                  </section>

                  {(opportunity.matchReasons.length > 0 || opportunity.relatedCnaes.length > 0) && (
                    <section className="border-t pt-6" aria-labelledby="opportunity-match-title">
                      <h2 id="opportunity-match-title" className="text-lg font-semibold">Compatibilidade com sua empresa</h2>
                      <p className="mt-2 text-sm text-muted-foreground">Compatibilidade de {opportunity.matchScore}% · confiança {opportunity.confidence}%</p>
                      {opportunity.matchReasons.length > 0 && <ul className="mt-4 space-y-2 text-sm text-foreground/80">{opportunity.matchReasons.map((reason) => <li key={reason} className="flex gap-2"><span className="text-brand" aria-hidden="true">•</span>{reason}</li>)}</ul>}
                      {opportunity.relatedCnaes.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{opportunity.relatedCnaes.map((cnae) => <Badge key={cnae} variant="outline">CNAE {cnae}</Badge>)}</div>}
                    </section>
                  )}
                </div>
              </main>

              <aside className="min-h-0 max-h-[42%] shrink-0 overflow-y-auto overscroll-contain border-t bg-card p-5 sm:p-6 lg:max-h-none lg:w-[22rem] lg:border-l lg:border-t-0">
                <section aria-labelledby="opportunity-follow-up-title">
                  <h2 id="opportunity-follow-up-title" className="text-base font-semibold">Acompanhamento</h2>
                  <label className="mt-4 block text-xs text-muted-foreground">
                    Etapa no Kanban
                    <NativeSelect className="mt-1.5 h-10 w-full" value={stage ?? 'saved'} onChange={(event) => onStageChange(event.target.value as OpportunityStage)}>
                      {OPPORTUNITY_STAGES.map((item) => <NativeSelectOption key={item.id} value={item.id}>{item.label}</NativeSelectOption>)}
                    </NativeSelect>
                  </label>
                  <div className="mt-5 rounded-xl border p-4">
                    <p className="text-xs text-muted-foreground">Situação oficial</p>
                    <p className="mt-1 font-medium">{officialStatusLabel[opportunity.status]}</p>
                    <p className="mt-2 text-xs text-muted-foreground">A situação vem da oportunidade; a etapa da carteira é uma organização interna.</p>
                  </div>
                </section>

                <section className="mt-6 border-t pt-5" aria-labelledby="opportunity-source-title">
                  <h2 id="opportunity-source-title" className="text-base font-semibold">Publicação oficial</h2>
                  <p className="mt-2 text-sm text-muted-foreground">Consulte o edital e seus documentos na fonte oficial.</p>
                  {opportunity.officialUrl ? (
                    <Button asChild className="mt-4 w-full bg-primary text-primary-foreground hover:bg-primary/90"><a href={opportunity.officialUrl} target="_blank" rel="noreferrer">Abrir publicação oficial<ExternalLink /></a></Button>
                  ) : (
                    <p className="mt-4 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">Link oficial não disponível nesta oportunidade.</p>
                  )}
                  <Button asChild variant="outline" className="mt-2 w-full"><Link href={`/oportunidades/${opportunity.id}`}>Ver detalhes completos</Link></Button>
                </section>

                <div className="mt-6 border-t pt-5">
                  <SaveOpportunityButton opportunity={opportunity} className="w-full" onSavedChange={(saved) => { if (!saved) onClose(); }} />
                </div>
              </aside>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Detail({ label, value, icon: Icon }: { label: string; value: string; icon: typeof FileText }) {
  return (
    <div className="min-w-0 bg-card p-4">
      <dt className="flex items-center gap-2 text-xs text-muted-foreground"><Icon className="size-3.5 text-brand" aria-hidden="true" />{label}</dt>
      <dd className="mt-2 break-words text-sm font-medium">{value}</dd>
    </div>
  );
}
