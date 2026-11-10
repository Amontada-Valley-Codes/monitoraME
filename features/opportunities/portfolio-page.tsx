'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Ban, BriefcaseBusiness, ClockAlert, Columns3, Gauge, List, LockKeyhole, RotateCcw, type LucideIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/shared/components/states';
import { cn } from '@/lib/utils';
import { AddToPortfolioDialog } from './components/add-to-portfolio-dialog';
import { OpportunityDemoControl, OpportunityDemoNotice, OpportunityPage, OpportunityPageContent, OpportunityPageHeader, OpportunityToolbar } from './components/opportunity-ui';
import { StageChangeDialog } from './components/portfolio-controls';
import { PortfolioItemSheet } from './components/portfolio-item-sheet';
import { PortfolioBoard, PortfolioList } from './components/portfolio-views';
import type { DemoScenario } from './notification-repository';
import {
  PORTFOLIO_STAGES,
  isOfficiallyInterrupted,
  type PortfolioChange,
  type PortfolioEntry,
  type PortfolioStage,
} from './portfolio';
import { mockPortfolio, type PortfolioMutationOutcome } from './portfolio-repository';
import { usePortfolio } from './use-portfolio';
import { hasOpportunityPermission } from './access-policy';
import { useOpportunityAccess } from './use-opportunity-access';
import { getSavedOpportunities } from './opportunities-api';

type View = 'list' | 'board';
type Tab = 'active' | 'archived';
type StageRequest = { entry: PortfolioEntry; stage: 'discarded' | 'submitted' };

const localToday = () => new Date().toLocaleDateString('sv-SE');

export default function PortfolioPage() {
  const actorId = 'ana'; // Autor fictício usado apenas pelo repositório local de demonstração.
  const [scenario, setScenario] = useState<DemoScenario>('success');
  const [nextOutcome, setNextOutcome] = useState<PortfolioMutationOutcome>('success');
  const [view, setView] = useState<View>('list');
  const [tab, setTab] = useState<Tab>('active');
  const [stageFilter, setStageFilter] = useState<'all' | PortfolioStage>('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [stageRequest, setStageRequest] = useState<StageRequest | null>(null);
  const [today] = useState(localToday);
  const { state, conflict, pendingIds, reload, mutate, add, resolveConflict } = usePortfolio(mockPortfolio.repository, actorId);

  const ready = state.status === 'ready' ? state : null;
  const entries = useMemo(() => ready?.entries ?? [], [ready]);
  const members = ready?.members ?? [];
  const { access } = useOpportunityAccess();
  const savedOpportunities = useQuery({
    queryKey: ['opportunities', 'saved', 'ACTIVE'],
    queryFn: () => getSavedOpportunities({ status: 'ACTIVE', limit: 50 }),
    retry: false,
  });
  const canEdit = hasOpportunityPermission(access, 'OPPORTUNITIES_STAGE_MOVE');
  const canAssign = hasOpportunityPermission(access, 'OPPORTUNITIES_ASSIGN');
  const canArchive = hasOpportunityPermission(access, 'OPPORTUNITIES_ARCHIVE');
  const canSave = hasOpportunityPermission(access, 'OPPORTUNITIES_SAVE');
  const active = entries.filter((entry) => !entry.archived);
  const archived = entries.filter((entry) => entry.archived);
  const interrupted = active.filter((entry) => isOfficiallyInterrupted(entry.opportunity.status));
  const overdue = active.filter((entry) => entry.internalDeadline !== null && entry.internalDeadline < today);
  const limitReached = ready ? ready.usage.used >= ready.usage.limit : false;
  const selected = entries.find((entry) => entry.id === selectedId) ?? null;

  const visible = useMemo(
    () =>
      entries.filter(
        (entry) =>
          entry.archived === (tab === 'archived') &&
          (stageFilter === 'all' || entry.stage === stageFilter) &&
          (assigneeFilter === 'all' || (assigneeFilter === 'none' ? entry.assigneeId === null : entry.assigneeId === assigneeFilter)),
      ),
    [entries, tab, stageFilter, assigneeFilter],
  );

  const syncOutcome = () => setNextOutcome(mockPortfolio.demo.pendingOutcome());
  const change = async (entry: PortfolioEntry, value: PortfolioChange) => {
    await mutate(entry, value);
    syncOutcome();
  };
  const saveNote = async (entry: PortfolioEntry, text: string) => {
    const saved = await mutate(entry, { kind: 'note', text });
    syncOutcome();
    return saved;
  };
  const requestStage = (entry: PortfolioEntry, stage: PortfolioStage) => {
    if (stage === 'discarded' || stage === 'submitted') setStageRequest({ entry, stage });
    else change(entry, { kind: 'stage', stage });
  };
  const changeScenario = (value: DemoScenario) => {
    setScenario(value);
    mockPortfolio.demo.setPlanLimitReached(value === 'blocked');
    if (value === 'success' || value === 'blocked') reload();
  };
  const clearFilters = () => {
    setStageFilter('all');
    setAssigneeFilter('all');
  };

  const loading = scenario === 'loading' || state.status === 'loading';
  const failed = scenario === 'error' || state.status === 'error';

  return (
    <OpportunityPage className="px-4 py-5 sm:px-7 lg:px-8">
          <OpportunityPageHeader title="Minhas oportunidades" description="Carteira privada da Nordeste Conecta: etapa interna, responsável, prazo e arquivamento." />

          <OpportunityPageContent className="space-y-4">
            <Card className="gap-0 overflow-hidden py-0 shadow-none">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
                <div><h2 className="font-semibold">Oportunidades salvas na empresa</h2><p className="mt-1 text-xs text-muted-foreground">Registros persistidos pela API, independentes da compatibilidade atual.</p></div>
                <Button size="sm" variant="outline" onClick={() => void savedOpportunities.refetch()}>Atualizar salvos</Button>
              </div>
              {savedOpportunities.isLoading ? <div className="space-y-3 p-4"><Skeleton className="h-16" /><Skeleton className="h-16" /></div> : savedOpportunities.isError ? <div className="p-4 text-sm text-destructive">Não foi possível carregar as oportunidades salvas. Atualize para tentar novamente.</div> : savedOpportunities.data?.items.length ? <ul className="divide-y">{savedOpportunities.data.items.map((item) => {
                const title = savedText(item.snapshot, 'title') ?? savedText(item.snapshot, 'objectText') ?? `Oportunidade ${item.procurementId}`;
                const organization = savedText(item.snapshot, 'agencyName') ?? savedText(item.snapshot, 'organization') ?? 'Órgão público';
                return <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="truncate text-sm font-medium">{title}</p><p className="mt-1 text-xs text-muted-foreground">{organization} · {item.status === 'ACTIVE' ? 'Ativa na carteira' : 'Arquivada'}</p></div><Button asChild size="sm" variant="outline"><Link href={`/oportunidades/${encodeURIComponent(item.procurementId)}`}>Ver compatibilidade</Link></Button></li>;
              })}</ul> : <div className="p-5 text-sm text-muted-foreground">Nenhuma oportunidade ativa salva pela API.</div>}
            </Card>
            <OpportunityToolbar className="rounded-xl border border-dashed">
              <span className="mr-auto text-xs font-medium text-muted-foreground">Controles da demonstração</span>
              <OpportunityDemoControl
                label="Cenário"
                value={scenario}
                onValueChange={(value) => changeScenario(value as DemoScenario)}
                options={[['success', 'Com dados'], ['loading', 'Carregando'], ['empty', 'Vazio'], ['error', 'Erro'], ['blocked', 'Limite do plano']]}
              />
              <OpportunityDemoControl
                label="Próxima alteração"
                value={nextOutcome}
                onValueChange={(value) => {
                  mockPortfolio.demo.failNextMutation(value as PortfolioMutationOutcome);
                  setNextOutcome(value as PortfolioMutationOutcome);
                }}
                options={[['success', 'Salvar normalmente'], ['error', 'Falhar (desfazer)'], ['conflict', 'Conflito de versão']]}
              />
            </OpportunityToolbar>

            {loading ? (
              <PortfolioSkeleton />
            ) : failed ? (
              <ErrorState onRetry={() => changeScenario('success')} />
            ) : ready && (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <PortfolioKpi
                    icon={BriefcaseBusiness}
                    label="Ativas na carteira"
                    status="Operando"
                    value={scenario === 'empty' ? 0 : active.length}
                    progress={entries.length ? (active.length / entries.length) * 100 : 0}
                    leftLabel={`${active.length} em andamento`}
                    rightLabel={`${entries.length} no total`}
                  />
                  <PortfolioKpi
                    icon={ClockAlert}
                    label="Prazos vencidos"
                    status={overdue.length ? 'Atenção' : 'Em dia'}
                    value={scenario === 'empty' ? 0 : overdue.length}
                    progress={active.length ? (overdue.length / active.length) * 100 : 0}
                    leftLabel={`${overdue.length} vencido${overdue.length === 1 ? '' : 's'}`}
                    rightLabel={`${active.length} ativas`}
                    tone={overdue.length ? 'warning' : undefined}
                  />
                  <PortfolioKpi
                    icon={Ban}
                    label="Situação interrompida"
                    status={interrupted.length ? 'Revisar' : 'Regular'}
                    value={scenario === 'empty' ? 0 : interrupted.length}
                    progress={active.length ? (interrupted.length / active.length) * 100 : 0}
                    leftLabel={`${interrupted.length} afetada${interrupted.length === 1 ? '' : 's'}`}
                    rightLabel={`${active.length} ativas`}
                    tone={interrupted.length ? 'warning' : undefined}
                  />
                  <PortfolioKpi
                    icon={Gauge}
                    label="Uso do plano"
                    status="Equipe"
                    value={ready.usage.used}
                    unit={`de ${ready.usage.limit}`}
                    progress={(ready.usage.used / ready.usage.limit) * 100}
                    leftLabel={`${Math.round((ready.usage.used / ready.usage.limit) * 100)}% utilizado`}
                    rightLabel={`${ready.usage.limit - ready.usage.used} disponíveis`}
                  />
                </div>

                {limitReached && (
                  <Alert>
                    <LockKeyhole />
                    <AlertTitle>Limite de oportunidades ativas atingido</AlertTitle>
                    <AlertDescription>
                      Arquive oportunidades para liberar espaço ou conheça um plano maior. Adicionar e restaurar ficam bloqueados.
                      <Button asChild variant="link" className="h-auto p-0">
                        <Link href="/analitico/planos">Conhecer planos</Link>
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}

                {scenario !== 'empty' && interrupted.length > 0 && (
                  <Alert>
                    <AlertTriangle className="text-warning" />
                    <AlertTitle>{interrupted.length} oportunidade(s) com situação oficial interrompida</AlertTitle>
                    <AlertDescription>
                      {interrupted.map((entry) => entry.opportunity.title).join(' · ')}. Os dados internos foram preservados e as ações incompatíveis foram bloqueadas.
                    </AlertDescription>
                  </Alert>
                )}

                {conflict && (
                  <Alert variant="destructive" role="alert">
                    <AlertTriangle />
                    <AlertTitle>Conflito de versão</AlertTitle>
                    <AlertDescription>
                      “{conflict.entry.opportunity.title}” foi alterada por outra pessoa enquanto você editava. A versão mais recente já está na tela.
                      <span className="mt-2 flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => resolveConflict(true).then(syncOutcome)}>Reaplicar minha alteração</Button>
                        <Button size="sm" variant="outline" onClick={() => resolveConflict(false)}>Manter versão atual</Button>
                      </span>
                    </AlertDescription>
                  </Alert>
                )}

                <Card className="min-w-0 gap-0 overflow-hidden py-0 shadow-sm">
                  <div className="flex flex-col gap-3 border-b p-3 xl:flex-row xl:items-end">
                    <div className="flex flex-wrap gap-1">
                      <Button variant={tab === 'active' ? 'default' : 'ghost'} className="h-9 min-h-9!" onClick={() => setTab('active')}>
                        Ativas <span className="text-xs opacity-80">{scenario === 'empty' ? 0 : active.length}</span>
                      </Button>
                      <Button variant={tab === 'archived' ? 'default' : 'ghost'} className="h-9 min-h-9!" onClick={() => setTab('archived')}>
                        Arquivadas <span className="text-xs opacity-80">{scenario === 'empty' ? 0 : archived.length}</span>
                      </Button>
                    </div>
                    <div className="grid flex-1 gap-2 sm:grid-cols-2 xl:border-l xl:pl-3">
                      <label className="text-xs text-muted-foreground">
                        Etapa interna
                        <NativeSelect className="mt-1 h-9 w-full" value={stageFilter} onChange={(event) => setStageFilter(event.target.value as 'all' | PortfolioStage)}>
                          <NativeSelectOption value="all">Todas as etapas</NativeSelectOption>
                          {PORTFOLIO_STAGES.map((stage) => (
                            <NativeSelectOption key={stage.id} value={stage.id}>{stage.label}</NativeSelectOption>
                          ))}
                        </NativeSelect>
                      </label>
                      <label className="text-xs text-muted-foreground">
                        Responsável
                        <NativeSelect className="mt-1 h-9 w-full" value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)}>
                          <NativeSelectOption value="all">Todos</NativeSelectOption>
                          <NativeSelectOption value="none">Sem responsável</NativeSelectOption>
                          {members.map((item) => (
                            <NativeSelectOption key={item.id} value={item.id}>{item.name}</NativeSelectOption>
                          ))}
                        </NativeSelect>
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <Button variant="ghost" className="h-9 min-h-9!" onClick={clearFilters}>
                        <RotateCcw />
                        Limpar
                      </Button>
                      <ViewToggle view={view} onChange={setView} />
                      {canSave && (
                        <AddToPortfolioDialog available={scenario === 'empty' ? [] : ready.available} disabled={limitReached} onAdd={add} />
                      )}
                    </div>
                  </div>

                  {scenario === 'empty' ? (
                    <div className="p-6">
                      <EmptyState title="Sua carteira está vazia" description="Adicione oportunidades do Radar para organizar etapas, responsáveis e prazos." />
                    </div>
                  ) : !visible.length ? (
                    <div className="p-6">
                      <EmptyState
                        title={tab === 'archived' ? 'Nenhuma oportunidade arquivada neste recorte' : 'Nenhuma oportunidade neste recorte'}
                        description="Ajuste a etapa ou o responsável para ver outras oportunidades."
                        onReset={clearFilters}
                      />
                    </div>
                  ) : view === 'list' ? (
                    <PortfolioList entries={visible} members={members} canEdit={canEdit} pendingIds={pendingIds} today={today} onOpen={(entry) => setSelectedId(entry.id)} onStageRequest={requestStage} />
                  ) : (
                    <PortfolioBoard entries={visible} members={members} canEdit={canEdit} pendingIds={pendingIds} today={today} onOpen={(entry) => setSelectedId(entry.id)} onStageRequest={requestStage} />
                  )}
                </Card>
              </>
            )}

            <OpportunityDemoNotice>
              Ambiente demonstrativo · fixture company-demo-nordeste · alterações mantidas nesta sessão, sem integração real
            </OpportunityDemoNotice>
          </OpportunityPageContent>

          <PortfolioItemSheet
            entry={scenario === 'success' || scenario === 'blocked' ? selected : null}
            members={members}
            canEdit={canEdit}
            canAssign={canAssign}
            canArchive={canArchive}
            canRestore={canSave}
            pending={selected ? pendingIds.has(selected.id) : false}
            onClose={() => setSelectedId(null)}
            onChange={change}
            onNoteSave={saveNote}
            onStageRequest={requestStage}
          />
          <StageChangeDialog
            request={stageRequest}
            onCancel={() => setStageRequest(null)}
            onConfirm={(data) => {
              if (stageRequest) change(stageRequest.entry, { kind: 'stage', stage: stageRequest.stage, ...data });
              setStageRequest(null);
            }}
          />
    </OpportunityPage>
  );
}

function savedText(snapshot: Record<string, unknown>, key: string) {
  const value = snapshot[key];
  return typeof value === 'string' && value.trim() ? value : null;
}

function ViewToggle({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  return (
    <div className="flex rounded-lg border p-0.5" role="group" aria-label="Visualização">
      <Button size="sm" className="h-8 min-h-8!" variant={view === 'list' ? 'secondary' : 'ghost'} aria-pressed={view === 'list'} onClick={() => onChange('list')}>
        <List />
        Lista
      </Button>
      <Button size="sm" className="h-8 min-h-8!" variant={view === 'board' ? 'secondary' : 'ghost'} aria-pressed={view === 'board'} onClick={() => onChange('board')}>
        <Columns3 />
        Quadro
      </Button>
    </div>
  );
}

function PortfolioKpi({ icon: Icon, label, status, value, unit, progress, leftLabel, rightLabel, tone }: { icon: LucideIcon; label: string; status: string; value: number; unit?: string; progress: number; leftLabel: string; rightLabel: string; tone?: 'warning' }) {
  return (
    <Card className="gap-0 rounded-xl p-4 shadow-none">
      <div className="flex items-center gap-3">
        <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-foreground', tone === 'warning' && 'bg-warning-soft text-warning')}>
          <Icon className="size-4" aria-hidden />
        </span>
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{label}</h2>
        <Badge variant="outline" className={cn('shrink-0 font-normal', tone === 'warning' && 'border-warning/30 bg-warning-soft text-warning')}>
          {status}
        </Badge>
      </div>
      <div className="mt-4">
        <p className="text-sm text-muted-foreground">Quantidade</p>
        <strong className={cn('mt-0.5 block text-4xl font-bold tracking-tight text-foreground', tone === 'warning' && 'text-warning')}>
          {value} {unit && <span className="text-sm font-normal tracking-normal text-muted-foreground">{unit}</span>}
        </strong>
      </div>
      <Progress value={progress} aria-label={`${label}: ${Math.round(progress)}%`} className={cn('mt-3 h-1.5 rounded-sm bg-muted', tone === 'warning' && '[&_[data-slot=progress-indicator]]:bg-warning')} />
      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>{leftLabel}</span>
        <span className="text-right">{rightLabel}</span>
      </div>
    </Card>
  );
}

function PortfolioSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Carregando carteira" className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-44 rounded-xl" />)}
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
