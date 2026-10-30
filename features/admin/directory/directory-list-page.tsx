'use client';

import { useMemo, useState } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';
import { AdminPageHeader, AdminPageSkeleton } from '../components/admin-states';
import { canManageCompanies, formatCnpj } from '../rules';
import { useAdminSession } from '../admin-session';
import { DirectoryTable, type DirectoryColumn } from './directory-table';
import { useAdminDirectory } from './use-admin-directory';
import type { AdminDirectoryAccount, AdminDirectoryCompany, AdminDirectoryLead, AdminDirectoryResource, AdminDirectorySubscription } from './types';

const date = (value: string) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(value));
const companySize = (value: AdminDirectoryCompany['companySize']) => value === 'EEP' ? 'EPP' : value;
const companyStatus: Record<AdminDirectoryCompany['status'], string> = { ONBOARDING: 'Em cadastro', ACTIVE: 'Ativa', BLOCKED: 'Bloqueada', SUSPENDED: 'Suspensa', INACTIVE: 'Inativa' };
const accountStatus: Record<AdminDirectoryAccount['status'], string> = { ONBOARDING: 'Em cadastro', ACTIVE: 'Ativa', BLOCKED: 'Bloqueada', SUSPENDED: 'Suspensa', DISABLED: 'Desativada' };
const roleLabel: Record<AdminDirectoryAccount['role'], string> = { PERSON: 'Pessoa', ADMIN: 'Administrador', REVIEWER: 'Revisor', COMPANY_OWNER: 'Responsável', COMPANY_MANAGER: 'Gestor da empresa', COMPANY_MEMBER: 'Membro da empresa' };
const planLabel: Record<NonNullable<AdminDirectoryCompany['activeSubscription']>['planCode'], string> = { ANALYTICS: 'Analítico', OPPORTUNITIES: 'Oportunidades', BUNDLE: 'Completo', TEAMS: 'Equipes' };

function DirectoryPage({ resource }: { resource: AdminDirectoryResource }) {
  const { role, demo } = useAdminSession();
  const allowed = canManageCompanies(role);
  if (!allowed) return <section role="alert" className="mx-auto mt-10 max-w-lg rounded-xl border bg-card p-8 text-center"><ShieldAlert className="mx-auto mb-3 size-8 text-destructive" /><h1 className="text-lg font-semibold">Acesso restrito a administradores</h1><p className="mt-2 text-sm text-muted-foreground">A consulta ao diretório administrativo é exclusiva do perfil ADMIN.</p></section>;
  if (demo) return <section role="status" className="mx-auto mt-8 max-w-2xl rounded-xl border border-dashed bg-card p-6"><h1 className="font-semibold">Diretório disponível em sessão ADMIN autenticada</h1><p className="mt-1 text-sm text-muted-foreground">Esta sessão demonstrativa não tem access token real. Entre com uma conta ADMIN para consultar empresas e leads da API.</p></section>;
  return <DirectoryListContent resource={resource} />;
}

function DirectoryListContent({ resource }: { resource: AdminDirectoryResource }) {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [subscription, setSubscription] = useState<AdminDirectorySubscription>('all');
  const query = useAdminDirectory<AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead>(resource, page, perPage, subscription);
  const state = query.state;

  const columns = useMemo(() => {
    if (resource === 'companies') return [
      { key: 'company', label: 'Empresa', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => { const company = row as AdminDirectoryCompany; return <span className="block min-w-48"><b className="block truncate">{company.legalName}</b>{company.tradeName && <span className="block truncate text-xs text-muted-foreground">{company.tradeName}</span>}</span>; } },
      { key: 'cnpj', label: 'CNPJ', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => <span className="whitespace-nowrap tabular-nums">{formatCnpj((row as AdminDirectoryCompany).cnpj)}</span> },
      { key: 'size', label: 'Porte', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => <Badge variant="outline">{companySize((row as AdminDirectoryCompany).companySize)}</Badge> },
      { key: 'status', label: 'Situação', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => companyStatus[(row as AdminDirectoryCompany).status] },
      { key: 'subscription', label: 'Assinatura ativa', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => { const sub = (row as AdminDirectoryCompany).activeSubscription; return sub ? <span>{planLabel[sub.planCode]}<span className="block text-xs text-muted-foreground">Até {sub.currentPeriodEnd ? date(sub.currentPeriodEnd) : 'sem data informada'}</span></span> : <span className="text-muted-foreground">Sem assinatura ativa</span>; } },
      { key: 'created', label: 'Cadastro', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => date((row as AdminDirectoryCompany).createdAt) },
    ] satisfies DirectoryColumn<AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead>[];
    if (resource === 'accounts') return [
      { key: 'name', label: 'Nome', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => <span className="font-medium">{(row as AdminDirectoryAccount).name}</span> },
      { key: 'email', label: 'E-mail', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => (row as AdminDirectoryAccount).email },
      { key: 'role', label: 'Perfil', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => <Badge variant="outline">{roleLabel[(row as AdminDirectoryAccount).role]}</Badge> },
      { key: 'status', label: 'Situação', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => accountStatus[(row as AdminDirectoryAccount).status] },
      { key: 'company', label: 'Empresa vinculada', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => { const id = (row as AdminDirectoryAccount).companyId; return id ? <span className="font-mono text-xs">{id}</span> : <span className="text-muted-foreground">—</span>; } },
      { key: 'created', label: 'Cadastro', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => date((row as AdminDirectoryAccount).createdAt) },
    ] satisfies DirectoryColumn<AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead>[];
    return [
      { key: 'name', label: 'Nome', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => <span className="font-medium">{(row as AdminDirectoryLead).name}</span> },
      { key: 'email', label: 'E-mail', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => (row as AdminDirectoryLead).email },
      { key: 'phone', label: 'Telefone', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => (row as AdminDirectoryLead).phone ?? <span className="text-muted-foreground">Não informado</span> },
      { key: 'created', label: 'Criado em', render: (row: AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead) => date((row as AdminDirectoryLead).createdAt) },
    ] satisfies DirectoryColumn<AdminDirectoryCompany | AdminDirectoryAccount | AdminDirectoryLead>[];
  }, [resource]);

  const titles = { companies: ['Empresas', 'Empresas cadastradas e situação da assinatura empresarial.'], accounts: ['Contas de usuário', 'Contas registradas no MonitoraME, sem exibir dados pessoais fora do contrato.'], leads: ['Leads', 'Contas em onboarding que ainda não concluíram o cadastro.'] } as const;
  const [title, description] = titles[resource];
  return (
    <div className="mx-auto max-w-[1480px]">
      <AdminPageHeader title={title} description={description}>
        <div className="flex items-center gap-2">
          {resource === 'companies' && <label className="text-xs text-muted-foreground">Assinatura<NativeSelect className="mt-1 h-9 w-40" value={subscription} onChange={(event) => { setPage(1); setSubscription(event.target.value as AdminDirectorySubscription); }}><NativeSelectOption value="all">Todas</NativeSelectOption><NativeSelectOption value="active">Ativa</NativeSelectOption><NativeSelectOption value="none">Sem ativa</NativeSelectOption></NativeSelect></label>}
          <Button variant="outline" className="h-9 min-h-9!" disabled={state.status === 'loading'} onClick={query.reload}><RefreshCw className={cn(state.status === 'loading' && 'animate-spin')} />Atualizar</Button>
        </div>
      </AdminPageHeader>
      {state.status === 'loading' ? <AdminPageSkeleton label={`Carregando ${title.toLowerCase()}`} /> : state.status === 'error' ? (
        <section role="alert" className="rounded-xl border bg-card p-6"><h2 className="font-semibold">Falha ao carregar {title.toLowerCase()}</h2><p className="mt-1 text-sm text-muted-foreground">{state.message}</p><Button className="mt-4" variant="outline" onClick={query.reload}>Tentar novamente</Button></section>
      ) : (
        <DirectoryTable title={title} result={state.result} columns={columns} onPageChange={setPage} onPerPageChange={(value) => { setPage(1); setPerPage(value); }} />
      )}
    </div>
  );
}

export function AdminDirectoryListPage({ resource }: { resource: AdminDirectoryResource }) {
  return <DirectoryPage resource={resource} />;
}
