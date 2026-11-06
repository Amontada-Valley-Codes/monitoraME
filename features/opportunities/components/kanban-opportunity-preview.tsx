'use client';

import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Building2,
  CalendarClock,
  CircleDollarSign,
  ExternalLink,
  FileText,
  MapPin,
  PanelRightClose,
  Radar,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';
import { officialStatusLabel } from '../portfolio';
import { OPPORTUNITY_STAGES, type OpportunityStage } from '../saved-opportunities';
import type { Opportunity } from '../types';
import { SaveOpportunityButton } from './save-opportunity-button';

type Props = {
  opportunity: Opportunity | null;
  stage: OpportunityStage | undefined;
  onClose: () => void;
  onStageChange: (stage: OpportunityStage) => void;
};

const money = (value: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value);

const hasExplicitTime = (value: string) => /T\d{2}:\d{2}/.test(value);

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Não informado';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    ...(hasExplicitTime(value) ? { timeStyle: 'short' as const } : {}),
  }).format(date);
};

const deadlineTone = (value: string) => {
  const deadline = new Date(value).getTime();
  if (Number.isNaN(deadline)) return 'default';
  const remainingDays = (deadline - Date.now()) / 86_400_000;
  if (remainingDays < 0) return 'expired';
  if (remainingDays <= 3) return 'urgent';
  return 'default';
};

export function KanbanOpportunityPreview({ opportunity, stage, onClose, onStageChange }: Props) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const open = opportunity !== null;

  const handleClose = useCallback(() => {
    onClose();
    requestAnimationFrame(() => returnFocusRef.current?.focus());
  }, [onClose]);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      titleRef.current?.focus({ preventScroll: true });
    }
    wasOpenRef.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [handleClose, open]);

  const tone = opportunity ? deadlineTone(opportunity.closingDate) : 'default';

  return (
    <>
      <div
        aria-hidden="true"
        className={cn(
          'kanban-preview-backdrop pointer-events-none fixed inset-0 z-40 bg-foreground/10 opacity-0 transition-opacity duration-200 dark:bg-black/40',
          open && 'pointer-events-auto opacity-100',
        )}
      />
      <aside
        role="dialog"
        aria-modal="false"
        aria-labelledby="kanban-preview-title"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          'kanban-preview-panel fixed inset-y-0 right-0 z-50 flex w-[min(100%,32rem)] translate-x-full flex-col border-l bg-background opacity-0 shadow-[-16px_0_40px_-24px_rgb(15_23_42_/_0.45)] transition-[transform,opacity] duration-250',
          open ? 'translate-x-0 opacity-100' : 'pointer-events-none',
        )}
      >
        {opportunity && (
          <>
            <header className="shrink-0 border-b bg-background px-5 py-4 pr-14 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{stage ? OPPORTUNITY_STAGES.find((item) => item.id === stage)?.label : 'Etapa não informada'}</Badge>
                <Badge variant="outline">{officialStatusLabel[opportunity.status]}</Badge>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{opportunity.organization}</p>
              <h2 ref={titleRef} id="kanban-preview-title" tabIndex={-1} className="mt-1 text-lg font-semibold leading-snug tracking-[-0.015em] outline-none">
                {opportunity.title}
              </h2>
              <Button type="button" variant="ghost" size="icon-sm" onClick={handleClose} className="absolute right-4 top-4" aria-label="Fechar prévia do edital">
                <PanelRightClose />
              </Button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-1 sm:px-6">
              <PreviewSection title="Resumo do edital" icon={FileText}>
                <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-3 text-sm">
                  <Meta label="Órgão" value={opportunity.organization} icon={Building2} />
                  <Meta label="Modalidade" value={opportunity.modality} />
                  <Meta label="Localidade" value={`${opportunity.city}/${opportunity.state}`} icon={MapPin} />
                  <Meta label="Valor estimado" value={money(opportunity.estimatedValue)} icon={CircleDollarSign} strong />
                </dl>
              </PreviewSection>

              <PreviewSection title="Prazos e datas" icon={CalendarClock}>
                <div className="divide-y rounded-xl border">
                  <DateRow label="Abertura da sessão" value={formatDate(opportunity.openingDate)} />
                  <DateRow label="Prazo final para propostas" value={formatDate(opportunity.closingDate)} tone={tone} />
                </div>
              </PreviewSection>

              <PreviewSection title="Acompanhamento" icon={Radar}>
                <label className="block text-xs text-muted-foreground">
                  Etapa atual no Kanban
                  <NativeSelect
                    className="mt-1.5 h-9 w-full"
                    value={stage ?? 'saved'}
                    onChange={(event) => onStageChange(event.target.value as OpportunityStage)}
                  >
                    {OPPORTUNITY_STAGES.map((item) => (
                      <NativeSelectOption key={item.id} value={item.id}>{item.label}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </label>
              </PreviewSection>

              {(opportunity.description || opportunity.matchReasons.length > 0) && (
                <PreviewSection title="Informações adicionais" icon={FileText}>
                  {opportunity.description && <p className="text-sm leading-relaxed text-muted-foreground">{opportunity.description}</p>}
                  {opportunity.matchReasons.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs font-medium">Motivos de compatibilidade</p>
                      <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                        {opportunity.matchReasons.map((reason) => <li key={reason}>• {reason}</li>)}
                      </ul>
                    </div>
                  )}
                </PreviewSection>
              )}
            </div>

            <footer className="grid shrink-0 gap-2 border-t bg-background p-4 sm:grid-cols-2 sm:px-6">
              <SaveOpportunityButton
                opportunity={opportunity}
                className="w-full"
                onSavedChange={(saved) => { if (!saved) handleClose(); }}
              />
              <Button asChild className="w-full">
                <Link href={`/oportunidades/${opportunity.id}`}>
                  Ver edital completo
                  <ExternalLink />
                </Link>
              </Button>
            </footer>
          </>
        )}
      </aside>
    </>
  );
}

function PreviewSection({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  return (
    <section className="border-b py-5 last:border-b-0">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Icon className="size-4 text-muted-foreground" aria-hidden />{title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Meta({ label, value, icon: Icon, strong }: { label: string; value: string; icon?: LucideIcon; strong?: boolean }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn('flex min-w-0 items-start gap-1.5 break-words', strong && 'font-semibold')}>
        {Icon && <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />}{value}
      </dd>
    </>
  );
}

function DateRow({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'urgent' | 'expired' }) {
  return (
    <div className="flex items-center justify-between gap-4 px-3 py-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn('text-right font-medium tabular-nums', tone === 'urgent' && 'text-warning', tone === 'expired' && 'text-destructive')}>{value}</span>
    </div>
  );
}
