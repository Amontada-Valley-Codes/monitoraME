'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { AlertCircle, BadgeCheck, Building2, LockKeyhole, RefreshCw, ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiClientError } from '@/lib/http/api-client';
import { useSession } from '@/shared/auth/session-context';
import { hasActiveOpportunityPlan, hasActivePaidPlan, hasOpportunityFeature } from '../access-policy';
import type { OpportunityPermission } from '../access-types';
import { useOpportunityAccess } from '../use-opportunity-access';
import { useSidebar } from '@/components/ui/sidebar';

const visiblePermissions: Array<{ permission: OpportunityPermission; label: string }> = [
  { permission: 'OPPORTUNITIES_READ', label: 'Consultar' },
  { permission: 'OPPORTUNITIES_SAVE', label: 'Salvar' },
  { permission: 'OPPORTUNITIES_ARCHIVE', label: 'Arquivar' },
  { permission: 'OPPORTUNITIES_STAGE_MOVE', label: 'Mover etapas' },
  { permission: 'OPPORTUNITIES_ASSIGN', label: 'Atribuir responsáveis' },
  { permission: 'MATCHING_MANAGE', label: 'Editar matching' },
];

const subscribeToHydration = () => () => undefined;

function errorCode(error: unknown) {
  if (!(error instanceof ApiClientError) || !error.details || typeof error.details !== 'object') return null;
  const code = (error.details as Record<string, unknown>).code;
  return typeof code === 'string' ? code : null;
}

export function OpportunityAccessSummary() {
  const { state, isMobile } = useSidebar();
  const compact = state === 'collapsed' && !isMobile;
  const session = useSession();
  const query = useOpportunityAccess(session.status === 'authenticated');
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);

  if (!hydrated || session.status === 'loading' || (session.status === 'authenticated' && query.isLoading)) {
    if (compact) return <Card variant="inset" className="flex w-full min-w-0 items-center justify-center overflow-hidden p-2" aria-label="Carregando acesso"><Skeleton className="size-5 shrink-0 animate-none" /></Card>;
    return <Card variant="inset" className="w-full min-w-0 max-w-full space-y-2 overflow-hidden p-3" aria-label="Carregando acesso"><Skeleton className="h-4 w-28 max-w-full animate-none" /><Skeleton className="h-5 w-full max-w-full animate-none" /></Card>;
  }

  if (session.status === 'authenticated' && !query.isError && hasActivePaidPlan(query.access)) return null;

  if (compact) {
    const access = query.access;
    const entitled = access ? hasActiveOpportunityPlan(access) : false;
    const label = session.status === 'anonymous'
      ? 'Acesso de visitante'
      : query.isError
        ? 'Acesso indisponível'
        : entitled
          ? 'Acesso a oportunidades disponível'
          : 'Acesso a oportunidades bloqueado';
    const Icon = session.status === 'anonymous' ? Building2 : query.isError ? AlertCircle : entitled ? BadgeCheck : LockKeyhole;

    return (
      <Card variant="inset" className="flex w-full min-w-0 items-center justify-center overflow-hidden p-2" aria-label={label} title={label}>
        <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Card>
    );
  }

  if (session.status === 'anonymous') {
    return <Card variant="inset" className="w-full min-w-0 max-w-full overflow-hidden p-3 text-xs text-muted-foreground" aria-label="Acesso de visitante"><p className="font-semibold text-foreground">Acesso de visitante</p><p className="mt-1 break-words">Entre para consultar o plano e as permissões da empresa.</p><Button asChild size="sm" variant="outline" className="mt-2 h-8 w-full min-w-0"><Link href={`/login?returnTo=${encodeURIComponent('/oportunidades')}`} className="min-w-0 truncate">Entrar</Link></Button></Card>;
  }

  if (query.isError) {
    const status = query.error instanceof ApiClientError ? query.error.status : 0;
    const code = errorCode(query.error);
    if (status === 403 || status === 404 || code === 'MEMBERSHIP_INACTIVE') {
      return <Alert className="block w-full min-w-0 max-w-full overflow-hidden border-warning/40 bg-warning-soft p-3"><Building2 className="size-4 text-warning" /><AlertTitle className="mt-1 text-xs">Vínculo empresarial não ativo</AlertTitle><AlertDescription className="mt-1 break-words text-xs">Esta conta ainda não tem vínculo ativo com uma empresa.</AlertDescription></Alert>;
    }
    return <Alert role="alert" className="block w-full min-w-0 max-w-full overflow-hidden p-3"><AlertCircle className="size-4 text-destructive" /><AlertTitle className="mt-1 text-xs">Acesso indisponível</AlertTitle><AlertDescription className="mt-1 break-words text-xs">{status === 409 ? 'Os dados de acesso entraram em conflito.' : status === 402 ? 'A assinatura precisa ser regularizada.' : 'Não foi possível consultar permissões agora.'}<Button variant="link" className="mt-1 h-auto min-w-0 max-w-full p-0 text-left text-xs whitespace-normal" onClick={() => void query.refetch()}><RefreshCw className="mr-1 size-3 shrink-0" />Atualizar acesso</Button></AlertDescription></Alert>;
  }

  const access = query.access;
  if (!access) return null;
  const conflict = access.subscriptionStatus === 'CONFLICTING';
  const entitled = hasActiveOpportunityPlan(access);
  const included = hasOpportunityFeature(access);
  const roleLabel = access.accountRole === 'COMPANY_OWNER' ? 'Proprietário' : access.memberRole === 'GERENTE' ? 'Gerente' : 'Colaborador';
  const planLabel = access.plan === 'TEAMS' ? 'Teams' : access.plan === 'INDIVIDUAL' ? 'Individual' : 'Sem plano';

  return (
    <Card variant="inset" className="w-full min-w-0 max-w-full space-y-2 overflow-hidden p-3" aria-label="Plano e permissões da empresa">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <p className="min-w-0 break-words text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Acesso a oportunidades</p>
        {entitled ? <Badge className="gap-1 px-2 py-0.5 text-[10px]"><BadgeCheck className="size-3" />Disponível</Badge> : <Badge variant="outline" className="gap-1 px-2 py-0.5 text-[10px]"><LockKeyhole className="size-3" />Bloqueado</Badge>}
      </div>
      <div className="flex min-w-0 flex-wrap gap-1.5 text-[11px]">
        <Badge variant="secondary">{planLabel}</Badge>
        <Badge variant="outline">{roleLabel}</Badge>
        {access.subscriptionStatus && <Badge variant="outline">{access.subscriptionStatus}</Badge>}
      </div>
      {conflict ? (
        <p className="break-words text-xs text-destructive">Assinaturas conflitantes. Atualize os dados ou contate o suporte.</p>
      ) : !included ? (
        <p className="break-words text-xs text-muted-foreground">O plano ativo não inclui Oportunidades. <Link className="font-medium text-primary underline" href="/assinatura">Ver planos</Link></p>
      ) : !entitled ? (
        <p className="break-words text-xs text-muted-foreground">Assinatura necessária para liberar este módulo. <Link className="font-medium text-primary underline" href="/assinatura">Ver planos</Link></p>
      ) : access.accountRole === 'COMPANY_MEMBER' && access.plan !== 'TEAMS' ? (
        <p className="break-words text-xs text-muted-foreground">Membros precisam do plano Teams ativo na empresa.</p>
      ) : null}
      {access.plan === 'TEAMS' && (
        <div className="min-w-0 border-t border-sidebar-border pt-2">
          <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-muted-foreground"><ShieldAlert className="size-3" />Permissões nesta função</p>
          <ul className="grid min-w-0 grid-cols-2 gap-x-2 gap-y-1 text-[10px]">
            {visiblePermissions.map(({ permission, label }) => {
              const allowed = access.permissions.includes(permission);
              return <li key={permission} className={`min-w-0 break-words ${allowed ? 'text-foreground' : 'text-muted-foreground'}`}>{allowed ? '✓' : '🔒'} {label}</li>;
            })}
          </ul>
        </div>
      )}
      <button type="button" className="max-w-full break-words text-left text-[10px] text-muted-foreground underline underline-offset-2" onClick={() => void query.refetch()}>Atualizar dados de acesso</button>
    </Card>
  );
}
