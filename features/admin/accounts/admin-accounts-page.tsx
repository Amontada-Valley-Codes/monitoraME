'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, UserPlus } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAdminSession } from '../admin-session';
import { AdminPageHeader } from '../components/admin-states';
import { canManageCompanies } from '../rules';

type CreatedAccount = { email: string };

export default function AdminAccountsPage() {
  const { role } = useAdminSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedAccount | null>(null);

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
      cpf: String(form.get('cpf') ?? ''),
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
      formElement.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível criar a conta administradora.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <AdminPageHeader title="Contas administradoras" description="Crie uma nova conta com acesso administrativo à plataforma." />
      <Card className="p-5 sm:p-7">
        <form className="space-y-5" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="admin-name">Nome completo</Label>
              <Input id="admin-name" name="name" autoComplete="name" minLength={3} maxLength={120} required disabled={pending} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-cpf">CPF</Label>
              <Input id="admin-cpf" name="cpf" inputMode="numeric" autoComplete="off" minLength={11} required disabled={pending} />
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
      </Card>
    </div>
  );
}
