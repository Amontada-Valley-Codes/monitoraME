'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowRight, Info, RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { getTceMunicipality } from '@/features/analytics/pipeline/municipalities';
import {
  formatCompactCents,
  formatCompetenceMonth,
  formatPercent,
  municipalAnalyticsHref,
  municipalityLabel,
  type MunicipalPreview,
  type PreviewSizeSegment,
} from '@/features/landing/municipal-preview/model';
import { useMunicipalPreview } from '@/features/landing/municipal-preview/use-municipal-preview';

/** Query param that carries the selected municipality on the landing page. */
export const MUNICIPAL_PREVIEW_PARAM = 'municipio';
export const MUNICIPAL_PREVIEW_SECTION_ID = 'previa-municipal';

// Colors live in landing.css (light/dark); adjacent pairs keep CVD separation ΔE >= 12.
const segmentStyle: Record<PreviewSizeSegment, { label: string; color: string }> = {
  MICRO: { label: 'Microempresas', color: 'var(--landing-size-micro)' },
  EPP: { label: 'Pequeno porte', color: 'var(--landing-size-epp)' },
  DEMAIS: { label: 'Demais', color: 'var(--landing-size-demais)' },
  NAO_IDENTIFICADO: { label: 'Não informado', color: 'var(--size-unknown)' },
};

export function MunicipalPreviewSection() {
  const searchParams = useSearchParams();
  const municipality = getTceMunicipality(searchParams.get(MUNICIPAL_PREVIEW_PARAM) ?? undefined);
  const { state, retry } = useMunicipalPreview(municipality?.code ?? null);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!municipality) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    sectionRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, [municipality]);

  if (!municipality) return null;

  const label = municipalityLabel(municipality.name);
  const now = new Date();
  const year = state.status === 'ready' ? state.preview.year : now.getUTCFullYear();
  const analyticsHref = municipalAnalyticsHref(municipality.code, year, now);

  return (
    <section
      ref={sectionRef}
      id={MUNICIPAL_PREVIEW_SECTION_ID}
      className="landing-section scroll-mt-24"
      aria-labelledby="municipal-preview-title"
    >
      <div className="landing-container">
        <div className="landing-preview-card p-6 sm:p-10">
          <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="landing-eyebrow">O que o MonitoraME mostra</span>
              <h2 id="municipal-preview-title" className="mt-2 text-3xl font-bold tracking-tight text-[var(--landing-ink)] sm:text-4xl">
                Três perguntas sobre {label}
              </h2>
            </div>
            <Button asChild size="lg" className="w-full bg-[var(--landing-strong-bg)] text-white hover:bg-[var(--landing-strong-bg)]/90 sm:w-auto">
              <Link href={analyticsHref} prefetch={false}>
                Ver todos os gráficos de {label}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </header>

          <div className="mt-8" aria-live="polite" aria-busy={state.status === 'loading'}>
            {state.status === 'loading' || state.status === 'idle' ? <PreviewSkeleton /> : null}
            {state.status === 'error' ? (
              <PreviewNotice tone="error" title="Não foi possível carregar a prévia" description={state.message}>
                <Button type="button" variant="outline" size="sm" onClick={retry} className="border-[var(--landing-line)] bg-[var(--landing-surface)] text-[var(--landing-ink)] hover:bg-[var(--landing-soft)]">
                  <RotateCcw className="size-4" aria-hidden="true" /> Tentar novamente
                </Button>
              </PreviewNotice>
            ) : null}
            {state.status === 'empty' ? (
              <PreviewNotice
                tone="info"
                title="Ainda não há pagamentos publicados"
                description={`O TCE-CE ainda não publicou despesas pagas de ${label} para ${now.getUTCFullYear()} nem ${now.getUTCFullYear() - 1}.`}
              />
            ) : null}
            {state.status === 'ready' ? <PreviewAnswers preview={state.preview} label={label} /> : null}
          </div>

          <p className="mt-6 text-xs leading-5 text-[var(--landing-muted)]">
            Prévia pública com dados de pagamentos publicados pelo TCE-CE. Os gráficos completos, filtros e detalhamentos
            ficam disponíveis após o cadastro gratuito.
          </p>
        </div>
      </div>
    </section>
  );
}

function PreviewAnswers({ preview, label }: { preview: MunicipalPreview; label: string }) {
  const lastMonth = preview.last_published_competence ? formatCompetenceMonth(preview.last_published_competence) : null;
  const periodLabel = preview.partial ? `${preview.year} (parcial)` : String(preview.year);
  const micro = preview.sizes.find((item) => item.segment === 'MICRO');
  const small = preview.sizes.find((item) => item.segment === 'EPP');

  return (
    <>
      {preview.fallback_from_year ? (
        <p className="landing-preview-notice mb-6 flex items-start gap-2 px-4 py-3 text-sm">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Ainda não há pagamentos de {preview.fallback_from_year} publicados para {label}. Mostrando o exercício de {preview.year}.
        </p>
      ) : null}
      <ol className="divide-y divide-[var(--landing-line)] border-y border-[var(--landing-line)]">
        <PreviewRow index="01" question="Quanto a prefeitura compra?" answer={
          <>
            Em {preview.year}{preview.partial && lastMonth ? ` (até ${lastMonth})` : ''}, foram{' '}
            <strong className="text-[var(--landing-ink)]">{formatCompactCents(preview.total_paid_cents)}</strong> em despesas pagas.
          </>
        }>
          <div className="flex flex-col items-start gap-1">
            <span className="text-3xl font-bold tabular-nums text-[var(--landing-ink)]">{formatCompactCents(preview.total_paid_cents)}</span>
            <span className="text-xs text-[var(--landing-muted)]">{periodLabel}</span>
          </div>
        </PreviewRow>

        <PreviewRow index="02" question="De quem ela compra?" answer={
          micro && small ? (
            <>
              <strong className="text-[var(--landing-ink)]">{formatPercent(micro.percent)}</strong> do valor foi para microempresas e{' '}
              <strong className="text-[var(--landing-ink)]">{formatPercent(small.percent)}</strong> para empresas de pequeno porte.
            </>
          ) : 'A distribuição por porte não está disponível para este período.'
        }>
          <SizeShareBar sizes={preview.sizes} />
        </PreviewRow>

        <PreviewRow index="03" question="Quanto fica na cidade?" answer={
          preview.local_share_percent !== null ? (
            <>
              <strong className="text-[var(--landing-ink)]">{formatPercent(preview.local_share_percent)}</strong> foi pago a fornecedores do próprio município.
            </>
          ) : 'A origem dos fornecedores não está disponível para este período.'
        }>
          {preview.local_share_percent !== null ? <LocalShareBar percent={preview.local_share_percent} /> : null}
        </PreviewRow>
      </ol>
    </>
  );
}

function PreviewRow({ index, question, answer, children }: { index: string; question: string; answer: ReactNode; children: ReactNode }) {
  return (
    <li className="grid gap-4 py-6 md:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1.1fr)] md:items-center md:gap-8">
      <span className="font-mono text-sm text-[var(--landing-muted)]" aria-hidden="true">{index}</span>
      <div>
        <h3 className="text-base font-semibold text-[var(--landing-ink)]">{question}</h3>
        <p className="mt-1 text-sm leading-6 text-[var(--landing-muted)]">{answer}</p>
      </div>
      <div>{children}</div>
    </li>
  );
}

function SizeShareBar({ sizes }: { sizes: MunicipalPreview['sizes'] }) {
  const visible = sizes.filter((item) => item.percent > 0);
  const summary = sizes.map((item) => `${segmentStyle[item.segment].label} ${formatPercent(item.percent)}`).join(', ');
  return (
    <div>
      <div className="flex h-4 w-full gap-[2px] overflow-hidden rounded" role="img" aria-label={`Participação por porte: ${summary}`}>
        {visible.map((item) => (
          <span
            key={item.segment}
            className="h-full first:rounded-l last:rounded-r"
            style={{ width: `${item.percent}%`, backgroundColor: segmentStyle[item.segment].color }}
            title={`${segmentStyle[item.segment].label}: ${formatPercent(item.percent)}`}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--landing-muted)]">
        {sizes.map((item) => (
          <li key={item.segment} className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ backgroundColor: segmentStyle[item.segment].color }} aria-hidden="true" />
            {segmentStyle[item.segment].label} <span className="tabular-nums text-[var(--landing-ink)]">{formatPercent(item.percent)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LocalShareBar({ percent }: { percent: number }) {
  const width = Math.min(Math.max(percent, 0), 100);
  return (
    <div>
      <div
        className="h-4 w-full overflow-hidden rounded bg-[var(--landing-line)]"
        role="img"
        aria-label={`${formatPercent(percent)} pago a fornecedores do próprio município`}
      >
        <span className="block h-full rounded" style={{ width: `${width}%`, backgroundColor: 'var(--origin-local)' }} title={`No município: ${formatPercent(percent)}`} />
      </div>
      <p className="mt-3 text-xs text-[var(--landing-muted)]">
        O restante foi para fornecedores de outras cidades, de fora do Ceará ou sem origem identificada.
      </p>
    </div>
  );
}

function PreviewSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Carregando dados do município...</span>
      {[0, 1, 2].map((item) => (
        <div key={item} className="grid gap-4 md:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1.1fr)] md:gap-8">
          <span className="landing-preview-skeleton h-4 w-6" />
          <div className="space-y-2"><span className="landing-preview-skeleton h-5 w-48" /><span className="landing-preview-skeleton h-4 w-full" /></div>
          <span className="landing-preview-skeleton h-8 w-full" />
        </div>
      ))}
    </div>
  );
}

function PreviewNotice({ tone, title, description, children }: { tone: 'error' | 'info'; title: string; description: string; children?: ReactNode }) {
  const Icon = tone === 'error' ? AlertCircle : Info;
  return (
    <div role={tone === 'error' ? 'alert' : undefined} className="landing-preview-notice flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 size-5 shrink-0 ${tone === 'error' ? 'text-[var(--landing-danger)]' : 'text-[var(--landing-eyebrow)]'}`} aria-hidden="true" />
        <div>
          <p className="font-semibold text-[var(--landing-ink)]">{title}</p>
          <p className="mt-1 text-sm text-[var(--landing-muted)]">{description}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
