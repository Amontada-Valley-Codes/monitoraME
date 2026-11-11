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
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { EmptyState } from '@/shared/components/states';
import { companyDemoFixture } from './demo-fixture';
import { MatchingFilters } from './components/matching-filters';
import { filterMatchingOpportunities, initialMatchingFilters } from './matching-filtering';
import { MatchingOpportunityCard } from './components/matching-opportunity-card';
import { OpportunityDemoNotice, OpportunityPage, OpportunityPageContent, OpportunityPageHeader } from './components/opportunity-ui';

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

  return <OpportunityPage className="px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
    <OpportunityPageHeader className="mb-4 hidden sm:flex sm:[&_h1]:text-xl sm:[&_h1]:font-semibold sm:[&_h1]:text-foreground/85 sm:[&_p]:text-sm" title="Editais compatíveis" description="Recomendações priorizadas a partir do perfil validado da sua empresa." actions={
      <Badge variant="brand">
        Dados demonstrativos
      </Badge>
    } />
    <OpportunityPageContent className="space-y-4">
      <div className="flex min-w-0 items-center gap-2">
        <InputGroup className="h-10 min-w-0 flex-1">
          <InputGroupAddon><Search className="text-muted-foreground" aria-hidden="true" /></InputGroupAddon>
          <InputGroupInput
            type="search"
            value={filters.query}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                query: event.target.value,
              }))
            }
            placeholder="Buscar por título ou órgão"
            aria-label="Pesquisar editais compatíveis"
            className="h-10 text-sm"
          />

          {filters.query && (
            <InputGroupAddon align="inline-end" className="pr-1"><Button type="button" variant="ghost" size="icon-sm" className="size-7" onClick={() => setFilters((current) => ({ ...current, query: '' }))} aria-label="Limpar pesquisa"><X /></Button></InputGroupAddon>
          )}
        </InputGroup>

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

      <Card variant="surface">
        <div className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2 text-xs text-muted-foreground"><span>{matches.length} {matches.length === 1 ? 'edital compatível' : 'editais compatíveis'}</span><span>Ordenados por maior score</span></div>
        {matches.length ? <div className="space-y-3 p-3 sm:p-4">{matches.map((opportunity) => <MatchingOpportunityCard key={opportunity.id} opportunity={opportunity} />)}</div> : <div className="p-6"><EmptyState title="Nenhum edital neste recorte" description="Ajuste os filtros para consultar outras oportunidades compatíveis." onReset={() => setFilters(initialMatchingFilters)} /></div>}
      </Card>
    </OpportunityPageContent>
    <OpportunityDemoNotice className="mx-auto mt-4 max-w-[1480px]">Ambiente demonstrativo · scores e motivos vêm do serviço de matching e não são recalculados no navegador</OpportunityDemoNotice>
  </OpportunityPage>;
}

function SummaryCard({ icon: Icon, title, description, primary = false }: { icon: typeof Sparkles; title: string; description: string; primary?: boolean }) {
  return <Card className="gap-0 p-4 shadow-none"><div className="flex items-start gap-3"><span className={primary ? 'grid size-9 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand' : 'grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground'}><Icon className="size-4" aria-hidden="true" /></span><div className="min-w-0"><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p></div></div></Card>;
}
