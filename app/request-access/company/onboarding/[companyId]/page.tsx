import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const instant = false;

export default async function CompanyOnboardingPage({ params }: { params: Promise<{ companyId: string }> }) {
  const { companyId } = await params;
  return <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-5 px-5 py-12">
    <span className="text-sm font-medium text-primary">Cadastro concluído</span>
    <h1 className="text-3xl font-semibold">Sua empresa foi cadastrada</h1>
    <p className="text-muted-foreground">Identificador da empresa: <code>{companyId}</code>. Continue a configuração da conta para acessar os recursos disponíveis.</p>
    <Button asChild><Link href="/assinatura/pagamento?perfil=empresa">Continuar configuração</Link></Button>
  </main>;
}
