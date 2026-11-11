'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, RefreshCw, Send, Sparkles } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiClientError } from '@/lib/http/api-client';
import { apiRequest } from '@/lib/http/api-client';
import { EmptyState, ErrorState } from '@/shared/components/states';
import { useOpportunityAccess } from './use-opportunity-access';
import { hasOpportunityPermission } from './access-policy';
import { getMatches, getRecommendations, submitMatchingProfile, toOpportunity, type MatchingSubmissionDto, type OpportunityMatchDto } from './opportunities-api';
import { opportunityMatchSchema as recommendationSchema } from './opportunities-api';
import { MatchingOpportunityCard } from './components/matching-opportunity-card';
import { OpportunityPage, OpportunityPageContent, OpportunityPageHeader, OpportunitySurface } from './components/opportunity-ui';

const MATCHES_KEY = ['opportunities', 'matches'] as const;
const RECOMMENDATIONS_KEY = ['opportunities', 'recommendations'] as const;
const PROFILE_KEY = ['company', 'matching-profile'] as const;

export default function MatchingPage() {
  const queryClient = useQueryClient();
  const [cursor, setCursor] = useState<string | undefined>();
  const [cursorHistory, setCursorHistory] = useState<Array<string | undefined>>([]);
  const [page, setPage] = useState(1);
  const [submission, setSubmission] = useState<MatchingSubmissionDto | null>(null);
  const { access, isLoading: accessLoading, isError: accessError, refetch: refetchAccess } = useOpportunityAccess();
  const canRead = hasOpportunityPermission(access, 'MATCHING_READ');
  const canSubmit = hasOpportunityPermission(access, 'MATCHING_SUBMIT');
  const profile = useQuery({
    queryKey: PROFILE_KEY,
    queryFn: () => apiRequest<{ version: number; updatedAt: string }>('/api/companies/me/matching-profile'),
    enabled: canRead,
    retry: false,
  });
  const matches = useQuery({
    queryKey: [...MATCHES_KEY, cursor],
    queryFn: () => getMatches({ cursor, limit: 20 }),
    enabled: canRead,
    retry: false,
  });
  const recommendations = useQuery({
    queryKey: [...RECOMMENDATIONS_KEY, page],
    queryFn: () => getRecommendations(page, 20),
    enabled: canRead,
    retry: false,
    refetchInterval: submission && submission.status !== 'FAILED' ? 10_000 : false,
  });

  const submit = async () => {
    try {
      const result = await submitMatchingProfile();
      setSubmission(result);
      toast[result.status === 'FAILED' ? 'error' : 'success'](
        result.status === 'FAILED' ? 'O processamento do perfil falhou.' : 'Perfil enviado para avaliação.',
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: MATCHES_KEY }),
        queryClient.invalidateQueries({ queryKey: RECOMMENDATIONS_KEY }),
      ]);
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  const items = matches.data?.items ?? [];
  const recommendationItems = recommendations.data?.results ?? [];
  const changeCursor = (next: string | null) => {
    if (!next) return;
    setCursorHistory((history) => [...history, cursor]);
    setCursor(next);
  };
  const previousCursor = () => {
    setCursorHistory((history) => {
      const copy = [...history];
      setCursor(copy.pop());
      return copy;
    });
  };

  return <OpportunityPage className="bg-background px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
    <OpportunityPageHeader title="Editais compatíveis" description="Oportunidades avaliadas para o perfil de matching da sua empresa." actions={
      <Button asChild variant="outline"><Link href="/oportunidades/perfil">Revisar perfil</Link></Button>
    } />
    <OpportunityPageContent className="space-y-4">
      {accessLoading ? <Skeleton className="h-28 w-full" /> : accessError ? <ErrorState onRetry={() => void refetchAccess()} /> : !canRead ? <AccessAlert message="Seu usuário não tem permissão para consultar o matching da empresa." /> : <>
        <Card className="flex flex-wrap items-center justify-between gap-4 p-4 shadow-none">
          <div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-lg bg-brand/10 text-brand"><Sparkles className="size-5" /></span><div><h2 className="font-semibold">Perfil de matching</h2><p className="text-sm text-muted-foreground">{profile.isLoading ? 'Consultando versão do perfil…' : profile.isError ? 'Não foi possível consultar o perfil.' : `Versão ${profile.data?.version ?? '—'} · atualizado em ${formatDate(profile.data?.updatedAt)}`}</p></div></div>
          {canSubmit && <Button onClick={() => void submit()} disabled={submission?.status === 'QUEUED' || submission?.status === 'PROCESSING'}><Send /> Enviar perfil para avaliação</Button>}
        </Card>
        {submission && <SubmissionStatus submission={submission} />}
        {matches.isError && <Alert variant="destructive"><AlertCircle /><AlertTitle>Compatibilidades indisponíveis</AlertTitle><AlertDescription>{apiMessage(matches.error)}</AlertDescription><Button className="mt-3" size="sm" variant="outline" onClick={() => void matches.refetch()}>Tentar novamente</Button></Alert>}
        {recommendations.isError && <Alert variant="destructive"><AlertCircle /><AlertTitle>Recomendações indisponíveis</AlertTitle><AlertDescription>{apiMessage(recommendations.error)}</AlertDescription></Alert>}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
          <OpportunitySurface>
            <div className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2"><h2 className="font-semibold">Compatibilidades recentes</h2><Button variant="ghost" size="sm" onClick={() => void matches.refetch()}><RefreshCw /> Atualizar</Button></div>
            {matches.isLoading ? <div className="space-y-3 p-4"><Skeleton className="h-32" /><Skeleton className="h-32" /></div> : items.length ? <div className="space-y-3 p-3 sm:p-4">{items.map((match) => <MatchingOpportunityCard key={match.procurementId} match={match} />)}</div> : <div className="p-6"><EmptyState title="Nenhuma compatibilidade encontrada" description="Envie o perfil para avaliação ou tente atualizar os resultados." onReset={() => void matches.refetch()} /></div>}
            <div className="flex justify-between border-t p-3"><Button variant="outline" size="sm" disabled={!cursorHistory.length || matches.isFetching} onClick={previousCursor}>Página anterior</Button><Button variant="outline" size="sm" disabled={!matches.data?.nextCursor || matches.isFetching} onClick={() => changeCursor(matches.data?.nextCursor ?? null)}>Próxima página <ArrowRight /></Button></div>
          </OpportunitySurface>
          <OpportunitySurface>
            <div className="flex items-center justify-between border-b px-4 py-3"><div><h2 className="font-semibold">Recomendações</h2><p className="text-xs text-muted-foreground">Snapshots persistidos pelo serviço de matching</p></div><Badge variant="secondary">{recommendations.data?.total ?? 0}</Badge></div>
            {recommendations.isLoading ? <div className="space-y-3 p-4"><Skeleton className="h-24" /><Skeleton className="h-24" /></div> : recommendationItems.length ? <div className="divide-y">{recommendationItems.map((item, index) => <RecommendationItem key={recommendationKey(item, index)} item={item} index={index} />)}</div> : <div className="p-6"><EmptyState title="Sem recomendações persistidas" description="Quando o processamento do perfil terminar, os resultados aparecerão aqui." /></div>}
            <div className="flex items-center justify-between border-t p-3"><Button size="sm" variant="outline" disabled={page <= 1 || recommendations.isFetching} onClick={() => setPage((current) => current - 1)}>Anterior</Button><span className="text-xs text-muted-foreground">Página {page}</span><Button size="sm" variant="outline" disabled={!recommendations.data || page * recommendations.data.per_page >= recommendations.data.total || recommendations.isFetching} onClick={() => setPage((current) => current + 1)}>Próxima</Button></div>
          </OpportunitySurface>
        </div>
      </>}
    </OpportunityPageContent>
  </OpportunityPage>;
}

function RecommendationItem({ item, index }: { item: unknown; index: number }) {
  const parsed = recommendationOpportunity(item);
  if (!parsed) return <div className="p-4 text-sm text-muted-foreground">Recomendação {index + 1}: snapshot recebido, sem campos de oportunidade reconhecíveis para exibição.</div>;
  const match = parsed;
  const view = toOpportunity(match);
  return <article className="p-4"><div className="flex items-start justify-between gap-3"><h3 className="text-sm font-semibold">{match.title}</h3>{match.rankingScore != null && <Badge variant="outline">{Math.round(match.rankingScore * 100)}% compatível</Badge>}</div><p className="mt-1 text-xs text-muted-foreground">{match.agencyName ?? 'Órgão público'} · {match.municipality ?? 'Município não informado'}/{match.state ?? '--'}</p><div className="mt-3 flex gap-2"><Button asChild size="sm" variant="outline"><Link href={`/oportunidades/${encodeURIComponent(match.procurementId)}`}>Detalhes <ArrowRight /></Link></Button><span className="self-center text-xs text-muted-foreground">{view.modality}</span></div></article>;
}

function recommendationOpportunity(value: unknown): OpportunityMatchDto | null {
  if (!value || typeof value !== 'object') return null;
  const root = value as Record<string, unknown>;
  const candidate = root.opportunity && typeof root.opportunity === 'object' ? root.opportunity : root;
  const parsed = recommendationSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

function SubmissionStatus({ submission }: { submission: MatchingSubmissionDto }) {
  const router = useRouter();
  const failed = submission.status === 'FAILED';
  const message = failed
    ? 'A API registrou falha terminal para esta avaliação. O backend reutiliza o job da mesma versão; revise e salve uma alteração válida no perfil para gerar uma nova versão antes de solicitar outra avaliação.'
    : submission.status === 'QUEUED'
      ? 'Perfil enfileirado. Os resultados ainda não estão prontos; esta tela consulta recomendações periodicamente.'
      : 'Perfil em processamento. Os resultados aparecerão nas listas quando forem persistidos.';
  return <Alert variant={failed ? 'destructive' : 'default'}><AlertCircle /><AlertTitle>{failed ? 'Falha no processamento' : submission.status === 'QUEUED' ? 'Avaliação na fila' : 'Avaliação em andamento'}</AlertTitle><AlertDescription>{message} Perfil versão {submission.profileVersion}.</AlertDescription>{failed && <Button className="mt-3" size="sm" onClick={() => router.push('/oportunidades/perfil')}>Revisar perfil</Button>}</Alert>;
}

function AccessAlert({ message }: { message: string }) {
  return <Alert variant="destructive"><AlertCircle /><AlertTitle>Acesso não permitido</AlertTitle><AlertDescription>{message}</AlertDescription></Alert>;
}

function apiMessage(error: unknown) {
  if (error instanceof ApiClientError) {
    if (error.status === 402) return 'A assinatura da empresa precisa incluir Oportunidades para usar este recurso.';
    if (error.status === 403) return 'Seu vínculo ou permissão não permite esta ação.';
    if (error.status === 409) return 'O estado do perfil mudou. Atualize os dados e tente novamente.';
    if (error.status === 401) return 'A sessão expirou. Entre novamente.';
    return error.message;
  }
  return 'Não foi possível consultar os dados. Tente novamente.';
}

function formatDate(value?: string) {
  if (!value || new Date(value).getTime() === 0) return 'sem atualização';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'data indisponível' : new Intl.DateTimeFormat('pt-BR').format(date);
}

function recommendationKey(item: unknown, index: number) {
  if (item && typeof item === 'object') {
    const record = item as Record<string, unknown>;
    if (typeof record.procurementId === 'string') return record.procurementId;
    if (typeof record.id === 'string') return record.id;
  }
  return `recommendation-${index}`;
}
