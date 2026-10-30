import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminDemoBanner, AdminSessionProvider } from '../admin-session';
import { getAdminAccess } from './admin-access';

export async function AdminGate({ children }: { children: ReactNode }) {
  const access = await getAdminAccess();

  if (access.status === 'unauthenticated') {
    redirect('/login?returnTo=/admin');
  }

  if (access.status === 'forbidden') {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
        <section role="alert" className="flex max-w-lg flex-col items-center gap-4 rounded-xl border bg-card p-8 text-center shadow-sm">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="size-6" aria-hidden />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold tracking-tight">Você não tem autorização para esta página!</h1>
            <p className="text-sm text-muted-foreground">
              O painel administrativo é de uso exclusivo para usuários com perfil de Administrador.
            </p>
          </div>
          <Button asChild variant="default" className="mt-2">
            <Link href="/">Voltar para a página inicial</Link>
          </Button>
        </section>
      </div>
    );
  }

  return (
    <AdminSessionProvider role={access.role} demo={access.demo}>
      {access.demo && <AdminDemoBanner profile={access.role} />}
      {children}
    </AdminSessionProvider>
  );
}
