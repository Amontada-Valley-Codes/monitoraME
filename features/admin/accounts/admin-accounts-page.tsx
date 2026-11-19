'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, UserPlus } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { CpfInput } from '@/components/cpf-input';
import { normalizeCpf } from '@/shared/lib/cpf';
import { Label } from '@/components/ui/label';
import { useAdminSession } from '../admin-session';
import { AdminPageHeader, AdminPageSkeleton } from '../components/admin-states';
import { canManageCompanies } from '../rules';
import { DirectoryTable, type DirectoryColumn } from '../directory/directory-table';
import type { AdminDirectoryAccount } from '../directory/types';
import { useAdminDirectory } from '../directory/use-admin-directory';

type CreatedAccount = { email: string };
const accountRoleLabel: Record<AdminDirectoryAccount['role'], string> = { PERSON: 'Pessoa', ADMIN: 'Administrador', REVIEWER: 'Revisor', COMPANY_OWNER: 'Responsável', COMPANY_MANAGER: 'Gestor da empresa', COMPANY_MEMBER: 'Membro da empresa' };
const accountStatusLabel: Record<AdminDirectoryAccount['status'], string> = { ONBOARDING: 'Em cadastro', ACTIVE: 'Ativa', BLOCKED: 'Bloqueada', SUSPENDED: 'Suspensa', DISABLED: 'Desativada' };
const accountColumns: DirectoryColumn<AdminDirectoryAccount>[] = [
  { key: 'name', label: 'Nome', render: (account) => <span className="font-medium">{account.name}</span> },
  { key: 'email', label: 'E-mail', render: (account) => account.email },
  { key: 'role', label: 'Perfil', render: (account) => <span className="text-sm">{accountRoleLabel[account.role]}</span> },
  { key: 'status', label: 'Situação', render: (account) => accountStatusLabel[account.status] },
  { key: 'company', label: 'Empresa vinculada', render: (account) => account.companyId ? <span className="font-mono text-xs">{account.companyId}</span> : <span className="text-muted-foreground">—</span> },
  { key: 'created', label: 'Cadastro', render: (account) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(account.createdAt)) },
];

export default function AdminAccountsPage() {
  const { role, demo } = useAdminSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedAccount | null>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const directory = useAdminDirectory<AdminDirectoryAccount>('accounts', page, perPage, 'all', canManageCompanies(role) && !demo);

  if (!canManageCompanies(role)) {
    return (
      <section role="alert" className="mx-auto mt-10 max-w-lg rounded-xl border bg-card p-8 text-center">
        <h1 className="text-lg font-semibold">Acesso restrito a administradores</h1>
        <p className="mt-2 text-sm text-muted-foreground">A criação de outras contas ADMIN é exclusiva do perfil Administrador.</p>
      </section>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setPending(true);
    setError(null);
    setCreated(null);

    const form = new FormData(formElement);
    const body = {
      name: String(form.get('name') ?? '').trim(),
      cpf: normalizeCpf(String(form.get('cpf') ?? '')),
      email: String(form.get('email') ?? '').trim(),
      password: String(form.get('password') ?? ''),
    };

    try {
      const response = await fetch('/api/admin/accounts', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => null) as { email?: string; message?: unknown } | null;
      if (!response.ok) {
        const message = Array.isArray(result?.message) ? result.message.join(' ') : result?.message;
        throw new Error(typeof message === 'string' ? message : 'Não foi possível criar a conta administradora.');
      }

      setCreated({ email: result?.email ?? body.email });
      setPage(1);
      directory.reload();
      formElement.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível criar a conta administradora.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <AdminPageHeader title="Contas de usuário" description="Consulte contas registradas e crie novas contas administradoras." />
      {demo ? (
        <Alert><AlertTitle>Sessão demonstrativa</AlertTitle><AlertDescription>Entre com uma conta ADMIN autenticada para consultar contas ou criar novos administradores.</AlertDescription></Alert>
      ) : <Card className="p-5 sm:p-7">
        <form className="space-y-5" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="admin-name">Nome completo</Label>
              <Input id="admin-name" name="name" autoComplete="name" minLength={3} maxLength={120} required disabled={pending} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-cpf">CPF</Label>
              <CpfInput id="admin-cpf" name="cpf" autoComplete="off" minLength={11} required disabled={pending} />
              <p className="text-xs text-muted-foreground">Informe ao menos 11 caracteres, conforme o contrato da API.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-email">E-mail</Label>
              <Input id="admin-email" name="email" type="email" autoComplete="email" required disabled={pending} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="admin-password">Senha inicial</Label>
              <Input id="admin-password" name="password" type="password" autoComplete="new-password" minLength={6} required disabled={pending} />
              <p className="text-xs text-muted-foreground">A senha é enviada ao backend para criação da conta e não fica armazenada nesta tela.</p>
            </div>
          </div>

          {error && <Alert variant="destructive"><AlertTitle>Conta não criada</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
          {created && <Alert><CheckCircle2 /><AlertTitle>Conta administradora criada</AlertTitle><AlertDescription>{created.email} já pode entrar no MonitoraME com o perfil ADMIN.</AlertDescription></Alert>}

          <div className="flex justify-end">
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <UserPlus />}
              {pending ? 'Criando conta…' : 'Criar conta ADMIN'}
            </Button>
          </div>
        </form>
      </Card>}
      {!demo && <section className="mt-8 space-y-3">
        <div>
          <h2 className="text-lg font-semibold">Contas cadastradas</h2>
          <p className="text-sm text-muted-foreground">A listagem segue os campos não sensíveis definidos pela API; CPF, telefone e hash de senha não são exibidos.</p>
        </div>
        {demo ? null : directory.state.status === 'loading' ? <AdminPageSkeleton label="Carregando contas de usuário" /> : directory.state.status === 'error' ? (
          <Alert variant="destructive"><AlertTitle>Falha ao carregar contas</AlertTitle><AlertDescription>{directory.state.message}<Button className="ml-3" size="sm" variant="outline" onClick={directory.reload}>Tentar novamente</Button></AlertDescription></Alert>
        ) : (
          <DirectoryTable title="Contas" result={directory.state.result} columns={accountColumns} onPageChange={setPage} onPerPageChange={(value) => { setPage(1); setPerPage(value); }} />
        )}
      </section>}
    </div>
  );
}
