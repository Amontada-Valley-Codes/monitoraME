'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { AlertCircle, Building2, LockKeyhole, RefreshCw, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiClientError } from '@/lib/http/api-client';
import { CompleteAccountGate } from '@/shared/auth/complete-account-gate';
import { hasOpportunityFeature, hasOpportunityPermission, requiredOpportunityPermission } from '../access-policy';
import { useOpportunityAccess } from '../use-opportunity-access';
import type { OpportunityPermission } from '../access-types';
import type { LucideIcon } from 'lucide-react';

export function OpportunityAccessGate({ children, permission }: { children: ReactNode; permission?: OpportunityPermission }) {
  return <CompleteAccountGate><AuthenticatedOpportunityGate permission={permission}>{children}</AuthenticatedOpportunityGate></CompleteAccountGate>;
}

function AuthenticatedOpportunityGate({ children, permission: requestedPermission }: { children: ReactNode; permission?: OpportunityPermission }) {
  const { access, isLoading, isError, error, refetch } = useOpportunityAccess();
  const pathname = usePathname();

  if (isLoading) return <GateLoading />;
  if (isError) return <GateError error={error} onRetry={() => void refetch()} />;
  if (!access) return <GateError error={null} onRetry={() => void refetch()} />;

  if (access.subscriptionStatus === 'CONFLICTING') {
    return <AccessState icon={AlertCircle} title="Conflito nos dados da assinatura" description="O backend encontrou mais de uma assinatura corrente para esta empresa. Atualize os dados ou solicite a reconciliação do cadastro." action={<Button variant="outline" onClick={() => void refetch()}><RefreshCw />Atualizar acesso</Button>} />;
  }
  if (!access.developmentBypass && (!access.plan || access.subscriptionStatus !== 'ACTIVE')) {
    return <AccessState icon={LockKeyhole} title="Assinatura necessária" description="O acesso a esta área exige um plano ativo de Oportunidades para a empresa vinculada." action={<Button asChild><Link href="/assinatura">Ver planos</Link></Button>} />;
  }
  if (!access.developmentBypass && !hasOpportunityFeature(access)) {
    return <AccessState icon={LockKeyhole} title="Funcionalidade fora do plano" description="A assinatura atual não inclui a funcionalidade de Oportunidades." action={<Button asChild><Link href="/assinatura">Ver planos</Link></Button>} />;
  }
  if (!access.developmentBypass && access.accountRole === 'COMPANY_MEMBER' && access.plan !== 'TEAMS') {
    return <AccessState icon={Building2} title="Plano Teams necessário para membros" description="Membros e gerentes acessam Oportunidades quando a empresa possui o plano Teams ativo." action={<Button asChild><Link href="/assinatura">Ver planos</Link></Button>} />;
  }
  if (access.accountRole === 'COMPANY_MEMBER' && !access.memberRole) {
    return <AccessState icon={Building2} title="Vínculo empresarial não ativo" description="Esta conta não tem convite aceito e vínculo ativo com uma empresa." action={<Button asChild><Link href="/request-access/company">Solicitar acesso à empresa</Link></Button>} />;
  }

  const permission = requestedPermission ?? requiredOpportunityPermission(pathname);
  if (!hasOpportunityPermission(access, permission)) {
    return <RoleForbidden permission={permission} />;
  }
  return children;
}

function GateLoading() {
  return <div className="mx-auto w-full max-w-xl space-y-4 px-4 py-8" role="status" aria-label="Verificando plano e permissões"><Skeleton className="h-12 w-12 rounded-xl" /><Skeleton className="h-40 w-full rounded-xl" /></div>;
}

function GateError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const apiError = error instanceof ApiClientError ? error : null;
  const code = apiError?.details && typeof apiError.details === 'object' ? (apiError.details as Record<string, unknown>).code : null;
  if (apiError?.status === 403 && code === 'COMPANY_ACCESS_REVOKED') {
    return <AccessState icon={ShieldAlert} title="Acesso da empresa revogado" description="O acesso desta empresa a Oportunidades foi revogado. Entre em contato com o suporte para verificar a situação." />;
  }
  if (apiError?.status === 403 && code === 'MEMBERSHIP_INACTIVE') {
    return <AccessState icon={Building2} title="Vínculo empresarial não ativo" description="Esta conta não tem vínculo ativo com uma empresa. Um convite precisa ser aceito e o vínculo permanecer ativo." action={<Button asChild><Link href="/request-access/company">Solicitar acesso à empresa</Link></Button>} />;
  }
  if (apiError?.status === 402 || code === 'SUBSCRIPTION_REQUIRED') {
    return <AccessState icon={LockKeyhole} title="Assinatura necessária" description="Contrate ou regularize um plano ativo de Oportunidades para continuar." action={<Button asChild><Link href="/assinatura">Ver planos</Link></Button>} />;
  }
  if (apiError?.status === 403 && code === 'FEATURE_NOT_INCLUDED') {
    return <AccessState icon={LockKeyhole} title="Funcionalidade fora do plano" description="O plano atual não inclui Oportunidades." action={<Button asChild><Link href="/assinatura">Ver planos</Link></Button>} />;
  }
  if (apiError?.status === 403 && code === 'ROLE_FORBIDDEN') return <RoleForbidden permission="OPPORTUNITIES_READ" />;
  return <AccessState icon={AlertCircle} title={apiError?.status === 409 ? 'Dados de acesso em conflito' : 'Não foi possível consultar o acesso'} description={apiError?.status === 409 ? 'Os dados da empresa ou da assinatura mudaram. Atualize o acesso antes de continuar.' : 'A tela não será liberada até a confirmação do backend.'} action={<Button variant="outline" onClick={onRetry}><RefreshCw />Atualizar acesso</Button>} />;
}

function RoleForbidden({ permission }: { permission: OpportunityPermission }) {
  const labels: Partial<Record<OpportunityPermission, string>> = {
    MATCHING_MANAGE: 'editar o perfil de matching',
    MATCHING_SUBMIT: 'enviar o perfil para avaliação',
    OPPORTUNITIES_ASSIGN: 'atribuir responsáveis',
    OPPORTUNITIES_STAGE_MOVE: 'mover etapas da carteira',
    OPPORTUNITIES_BLOCK: 'bloquear oportunidades',
    OPPORTUNITY_STAGES_MANAGE: 'gerenciar etapas',
    ACTIVITY_READ: 'consultar o histórico de atividade',
  };
  return <AccessState icon={ShieldAlert} title="Ação não permitida pela função" description={`A função atual não pode ${labels[permission] ?? 'acessar esta área'}. O proprietário da empresa ou um gerente pode orientar sobre o acesso.`} />;
}

function AccessState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: ReactNode }) {
  return (
    <main className="relative grid min-h-svh overflow-hidden bg-background lg:grid-cols-[minmax(18rem,0.85fr)_1.15fr]" role="alert">
      <aside className="relative flex min-h-52 flex-col justify-between overflow-hidden bg-[#102d52] px-6 py-6 text-white sm:px-10 lg:min-h-svh lg:px-12 lg:py-10">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full border-[3rem] border-white/5" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full border-[4rem] border-white/5" />
        <Link href="/" aria-label="MonitoraME — página inicial" className="relative z-10 inline-flex w-fit rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
          <Image src="/brand/light-horizontal-logo.svg" alt="MonitoraME" width={613} height={100} priority className="h-7 w-auto" />
        </Link>
        <div className="relative z-10 mt-8 max-w-md lg:mb-10">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-200">Acesso à empresa</p>
          <h1 className="mt-3 text-2xl font-bold leading-tight tracking-tight sm:text-3xl">Oportunidades para empresas conectadas.</h1>
          <p className="mt-3 hidden max-w-sm text-sm leading-6 text-blue-100/80 sm:block">A carteira e os recursos de equipe aparecem quando sua conta tem um vínculo empresarial ativo.</p>
        </div>
      </aside>
      <section className="relative flex min-h-[55svh] items-center justify-center px-5 py-10 sm:px-8 lg:min-h-svh lg:px-12" aria-labelledby="access-state-title">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_srgb,var(--primary)_8%,transparent),transparent_55%)]" />
        <Card className="relative w-full max-w-lg gap-5 rounded-2xl border-border/70 p-6 shadow-lg shadow-slate-950/5 sm:p-9" role="status">
          <span className="grid size-12 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" aria-hidden /></span>
          <div className="space-y-2"><h2 id="access-state-title" className="text-xl font-semibold tracking-tight">{title}</h2><p className="text-sm leading-6 text-muted-foreground">{description}</p></div>
          {action && <div className="flex flex-wrap gap-3">{action}</div>}
          <div className="border-t pt-4 text-sm text-muted-foreground">
            <p>Precisa de ajuda para acessar a empresa?</p>
            <Link href="/oportunidades" className="mt-1 inline-flex font-medium text-primary underline-offset-4 hover:underline">Voltar para Oportunidades</Link>
          </div>
        </Card>
      </section>
    </main>
  );
}
