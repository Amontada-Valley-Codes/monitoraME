import { CompanyAccessShell } from '@/features/company-access/components/company-access-shell';

export default function CompanyAccessPage() {
  return (
    <main className="min-h-screen bg-background py-10">
      <div className="container mx-auto px-4">
        <h1 className="text-3xl font-extrabold tracking-tight mb-2 text-center">Cadastro da Empresa</h1>
        <p className="text-muted-foreground text-center mb-8">Vincule sua empresa à conta e siga para a escolha do plano.</p>
        <CompanyAccessShell />
      </div>
    </main>
  );
}
