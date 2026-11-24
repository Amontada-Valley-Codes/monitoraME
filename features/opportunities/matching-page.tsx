'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, ArrowUp, ArrowUpRight, Building2, CalendarClock, LoaderCircle, MapPin, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/shared/components/states';
import { Skeleton } from '@/components/ui/skeleton';
import { opportunityDetailsHref } from './opportunity-links';
import { formatEstimatedValue } from '@/features/editais/format-estimated-value';
import { ApiClientError } from '@/lib/http/api-client';
import { OpportunityAccessGate } from './components/opportunity-access-gate';
import { OpportunityPage, OpportunityPageContent, OpportunityPageHeader } from './components/opportunity-ui';
import { getRecommendations, submitMatchingProfile, type RecommendationDto } from './opportunities-api';
import { hasOpportunityPermission } from './access-policy';
import { useOpportunityAccess } from './use-opportunity-access';
import { evidenceItems, explainEvidence, explainReason, explanations } from './matching-explanations';

const recommendationsKey = ['opportunities', 'recommendations'] as const;
const eligibilityLabels = { ELIGIBLE: 'Elegível', INELIGIBLE: 'Não elegível', NOT_CONFIRMED: 'Elegibilidade não confirmada' };
const compatibilityLabels = { LOW: 'Baixa', MEDIUM: 'Média', HIGH: 'Alta' };
const reasonLabels: Record<string, string> = {
  CATEGORY_MATCH: 'Categoria do objeto compatível',
  OBJECT_MATCH: 'Objeto do edital compatível',
  ITEMS_MATCH: 'Itens do edital compatíveis',
  CNAE_MATCH: 'Atividade econômica compatível',
  DELIVERY_MATCH: 'Entrega compatível',
};
const warningLabels: Record<string, string> = {
  COMPANY_SIZE_UNCONFIRMED: 'Porte da empresa não confirmado',
  COMPLEMENTARY_DATA_MISSING: 'Dados complementares indisponíveis',
  PREFERENCE_REGION_NOT_COMPARABLE: 'Região de preferência não comparável',
  PREFERENCE_OPERATIONS_NOT_COMPARABLE: 'Operações de preferência não comparáveis',
  LEGAL_ELIGIBILITY_NOT_VERIFIED: 'Habilitação jurídica não verificada',
  COMPANY_CATEGORIES_INFERRED: 'Categorias da empresa inferidas',
};

function readableCode(code: string, labels: Record<string, string>) {
  return labels[code] ?? code.replaceAll('_', ' ').toLocaleLowerCase('pt-BR');
}

function errorMessage(error: unknown) {
  if (!(error instanceof ApiClientError)) return 'Não foi possível consultar as recomendações. Tente novamente.';
  const support = error.requestId ? ` Código de suporte: ${error.requestId}.` : '';
  if (error.status === 402) return `Acesso ao plano de Oportunidades necessário.${support}`;
  if (error.status === 403) return `Sua conta não tem permissão para consultar as recomendações.${support}`;
  return `Falha em GET /companies/me/matching-recommendations (HTTP ${error.status}). ${error.message}${support}`;
}

function RecommendationCard({ item }: { item: RecommendationDto }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const justifications = explanations(item.justifications);
  const evidence = evidenceItems(item.evidence);
  const processedAt = new Date(item.processed_at);
  const deadline = item.edital.proposal_deadline ? new Date(item.edital.proposal_deadline) : null;
  const validDeadline = deadline && !Number.isNaN(deadline.getTime()) ? deadline : null;
  const deadlineNear = validDeadline && now !== null && validDeadline.getTime() >= now && validDeadline.getTime() - now <= 72 * 60 * 60 * 1000;
  const location = [item.edital.municipality, item.edital.state].filter(Boolean).join(' / ');
  return <Card variant="surface" className="min-w-0 gap-0"><article className="min-w-0 space-y-4 px-4 py-5 sm:px-6">
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1">
        <h2 className="line-clamp-3 wrap-break-word text-base leading-6 font-semibold" title={item.edital.object}>{item.edital.object}</h2>
        <p className="mt-2 wrap-break-word text-xs text-muted-foreground">{item.edital.source} · {item.edital.external_id}</p>
      </div>
      <Badge variant="secondary" className="w-fit shrink-0">Compatibilidade {compatibilityLabels[item.compatibility_level]} · {new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(item.score)}%</Badge>
    </div>
    <dl className="grid gap-3 rounded-lg border bg-muted/30 p-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
      {item.edital.agency_name && <div className="min-w-0"><dt className="text-xs text-muted-foreground">Órgão</dt><dd className="mt-1 flex items-start gap-1.5 font-medium"><Building2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{item.edital.agency_name}</dd></div>}
      {item.edital.modality && <div><dt className="text-xs text-muted-foreground">Modalidade</dt><dd className="mt-1 font-medium">{item.edital.modality}</dd></div>}
      <div><dt className="text-xs text-muted-foreground">Valor estimado</dt><dd className="mt-1 font-medium">{formatEstimatedValue(item.edital.estimated_value, 'Não informado')}</dd></div>
      {validDeadline && <div><dt className="text-xs text-muted-foreground">Prazo para propostas</dt><dd className={`mt-1 flex items-start gap-1.5 font-medium ${deadlineNear ? 'text-amber-700 dark:text-amber-300' : ''}`}><CalendarClock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(validDeadline)}{deadlineNear && <span className="sr-only">Prazo próximo</span>}</dd></div>}
      {location && <div><dt className="text-xs text-muted-foreground">Localização</dt><dd className="mt-1 flex items-start gap-1.5 font-medium"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{location}</dd></div>}
    </dl>
    <div className="flex flex-wrap items-center gap-2 text-sm"><span className="text-muted-foreground">Elegibilidade:</span><span className="font-medium">{eligibilityLabels[item.eligibility]}</span></div>
    {item.reason_codes.length > 0 && <div className="space-y-2"><h3 className="text-sm font-medium">Por que apareceu para você</h3><ul className="flex flex-wrap gap-2">{item.reason_codes.map((code) => <li key={code} className="max-w-full rounded-md bg-muted px-2.5 py-1 text-xs wrap-break-word">{readableCode(code, reasonLabels)}</li>)}</ul></div>}
    {item.warning_codes.length > 0 && <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3"><h3 className="text-sm font-medium">Pontos de atenção</h3><ul className="mt-1 list-inside list-disc space-y-1 text-xs text-muted-foreground">{item.warning_codes.map((code) => <li key={code}>{readableCode(code, warningLabels)}</li>)}</ul></div>}
    {(justifications.length > 0 || evidence.length > 0) && <details className="rounded-lg border px-3 py-2 text-sm"><summary className="cursor-pointer font-medium">Ver detalhes da análise</summary><div className="mt-3 space-y-3 text-xs text-muted-foreground">
      {justifications.length > 0 && <div><h4 className="font-medium text-foreground">Por que recomendamos este edital</h4><ul className="mt-2 space-y-2">{justifications.map((entry, index) => { const explanation = explainReason(entry.code); return <li key={`${entry.code}-${index}`} className="rounded-md bg-muted/50 p-3"><strong className="text-foreground">{explanation.title}</strong><p className="mt-1">{explanation.description}</p></li>; })}</ul></div>}
      {evidence.length > 0 && <div><h4 className="font-medium text-foreground">Dados considerados</h4><ul className="mt-2 space-y-2">{evidence.slice(0, 5).map((entry, index) => { const explanation = explainEvidence(entry); return <li key={`${entry.criterion}-${index}`} className="rounded-md bg-muted/50 p-3"><strong className="text-foreground">{explanation.title}</strong><p className="mt-1">{explanation.description}</p></li>; })}</ul>{evidence.length > 5 && <details className="mt-2 rounded-md border px-3 py-2"><summary className="cursor-pointer font-medium text-foreground">Ver mais {evidence.length - 5} dados considerados</summary><ul className="mt-2 space-y-2">{evidence.slice(5).map((entry, index) => { const explanation = explainEvidence(entry); return <li key={`${entry.criterion}-${index + 5}`} className="rounded-md bg-muted/50 p-3"><strong className="text-foreground">{explanation.title}</strong><p className="mt-1">{explanation.description}</p></li>; })}</ul></details>}</div>}
    </div></details>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs text-muted-foreground">
      <span>{Number.isNaN(processedAt.getTime()) ? 'Data de processamento indisponível' : `Processado em ${processedAt.toLocaleString('pt-BR')}`}</span>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <Button asChild size="sm"><Link href={opportunityDetailsHref(item.edital.external_id)}>Abrir detalhes <ArrowRight /></Link></Button>
        <Button asChild size="sm" variant="outline"><a href={item.edital.url} target="_blank" rel="noopener noreferrer">Ver publicação oficial <ArrowUpRight /></a></Button>
      </div>
    </div>
  </article></Card>;
}

export default function MatchingPage() {
  const queryClient = useQueryClient();
  const { access } = useOpportunityAccess();
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [sentinelNode, setSentinelNode] = useState<Element | null>(null);
  const [isIntersecting, setIsIntersecting] = useState(false);
  const recommendations = useInfiniteQuery({
    queryKey: recommendationsKey,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => getRecommendations(pageParam),
    getNextPageParam: (lastPage) => lastPage.results.length > 0 && lastPage.page * lastPage.per_page < lastPage.total ? lastPage.page + 1 : undefined,
    retry: false,
  });
  const items = useMemo(() => {
    const seen = new Set<string>();
    return (recommendations.data?.pages.flatMap((page) => page.results) ?? []).filter((item) => {
      const key = `${item.edital.procurement_id}:${item.profile_version}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [recommendations.data]);
  const loadNext = useCallback(() => {
    if (recommendations.hasNextPage && !recommendations.isFetchingNextPage && !recommendations.isFetchNextPageError) void recommendations.fetchNextPage();
  }, [recommendations]);

  useEffect(() => {
    if (isIntersecting && recommendations.hasNextPage && !recommendations.isFetchingNextPage && !recommendations.isFetchNextPageError) loadNext();
  }, [isIntersecting, recommendations.hasNextPage, recommendations.isFetchingNextPage, recommendations.isFetchNextPageError, loadNext]);

  useEffect(() => {
    if (!sentinelNode || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setIsIntersecting(entry.isIntersecting), { rootMargin: '300px' });
    observer.observe(sentinelNode);
    return () => observer.disconnect();
  }, [sentinelNode]);

  useEffect(() => {
    const container = document.getElementById('main-content');
    if (!container) return;
    const update = () => setShowBackToTop(container.scrollTop > 500);
    update();
    container.addEventListener('scroll', update, { passive: true });
    return () => container.removeEventListener('scroll', update);
  }, []);

  function scrollToTop() {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    document.getElementById('main-content')?.scrollTo({ top: 0, behavior });
  }

  async function submitProfile() {
    setSubmitting(true); setNotice(null); setSubmissionError(null);
    try {
      const result = await submitMatchingProfile();
      setNotice(result.status === 'FAILED' ? 'A avaliação falhou. Esta versão do perfil reutiliza o mesmo processamento.' : `Avaliação ${result.status === 'QUEUED' ? 'agendada' : 'em processamento'}. As recomendações podem aparecer depois.`);
      await queryClient.invalidateQueries({ queryKey: recommendationsKey });
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 400) {
        const details = error.details as { pending?: Array<{ fields?: string[] }>; codes?: string[] } | undefined;
        const fields = details?.pending?.flatMap((entry) => entry.fields ?? []) ?? [];
        setSubmissionError(fields.length ? `Complete o perfil: ${[...new Set(fields)].join(', ')}.` : `${error.message}${details?.codes?.length ? ` Códigos: ${details.codes.join(', ')}.` : ''}`);
      } else setSubmissionError(errorMessage(error));
    } finally { setSubmitting(false); }
  }

  return <OpportunityPage className="bg-background px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
    <OpportunityPageHeader title="Editais compatíveis" description="Recomendações do Backend para o perfil da sua empresa." />
    <OpportunityAccessGate permission="MATCHING_READ">
      <OpportunityPageContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">A compatibilidade não confirma habilitação jurídica.</p>{hasOpportunityPermission(access, 'MATCHING_SUBMIT') && <Button disabled={submitting} onClick={() => void submitProfile()}>{submitting ? 'Enviando…' : 'Atualizar matching'}</Button>}</div>
        {notice && <p role="status" className="rounded-md border p-3 text-sm">{notice}</p>}
        {submissionError && <p role="alert" className="text-sm text-destructive">{submissionError}</p>}
        {recommendations.isError && !recommendations.data ? <Card variant="surface" className="space-y-4 p-6" role="alert"><p>{errorMessage(recommendations.error)}</p><Button variant="outline" onClick={() => void recommendations.refetch()}><RefreshCw /> Tentar novamente</Button></Card> : recommendations.isPending ? <div className="space-y-4" role="status" aria-label="Carregando recomendações">{[1, 2, 3].map((index) => <Card key={index} variant="surface" className="space-y-4 p-5"><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-24 w-full" /><Skeleton className="h-9 w-40" /></Card>)}</div> : items.length ? <>
          <p className="text-sm text-muted-foreground" aria-live="polite">{recommendations.data?.pages[0]?.total ?? items.length} recomendações</p>
          <div className="space-y-6" aria-live="polite" aria-busy={recommendations.isFetchingNextPage}>
            {items.map((item) => <RecommendationCard key={`${item.edital.procurement_id}-${item.profile_version}`} item={item} />)}
          </div>
          <div ref={setSentinelNode} className="flex min-h-16 flex-col items-center justify-center gap-2 py-3" aria-live="polite">
            {recommendations.isFetchingNextPage && <><LoaderCircle className="size-5 animate-spin" aria-hidden="true" /><span className="text-sm text-muted-foreground">Carregando mais recomendações…</span></>}
            {recommendations.isFetchNextPageError && <><p className="text-sm text-destructive">{errorMessage(recommendations.error)}</p><Button variant="outline" onClick={() => void recommendations.fetchNextPage()}>Tentar novamente</Button></>}
            {!recommendations.isFetchingNextPage && recommendations.hasNextPage && !recommendations.isFetchNextPageError && <Button variant="outline" onClick={loadNext}>Carregar mais</Button>}
            {!recommendations.hasNextPage && <p className="text-sm text-muted-foreground">Você chegou ao fim.</p>}
          </div>
        </> : <Card variant="surface" className="items-center p-6"><EmptyState title="Nenhuma recomendação disponível agora" description="A avaliação é assíncrona. Esta lista não informa se o processamento terminou; consulte novamente mais tarde." /><Button variant="outline" onClick={() => void recommendations.refetch()}>Consultar novamente</Button></Card>}
      </OpportunityPageContent>
    </OpportunityAccessGate>
    {showBackToTop && <Button type="button" size="icon" className="fixed right-5 bottom-5 z-40 size-11 rounded-full shadow-lg sm:right-8 sm:bottom-8" aria-label="Voltar ao topo" title="Voltar ao topo" onClick={scrollToTop}><ArrowUp aria-hidden="true" /></Button>}
  </OpportunityPage>;
}
