import { Building2, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { companyDemoFixture } from '../demo-fixture';

export function MatchingProfilePanel() {
  const company = companyDemoFixture.company;
  return (
    <Card className="h-fit gap-0 rounded-xl py-0 shadow-none lg:sticky lg:top-4">
      <CardHeader className="border-b px-5 py-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><Building2 className="size-5" /></span>
          <div className="min-w-0"><CardTitle className="truncate text-base">{company.tradeName}</CardTitle><CardDescription className="mt-1">Perfil usado no match</CardDescription></div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 px-5 py-5">
        <ProfileFact icon={ShieldCheck} label="Porte cadastrado" value={company.size} />
        <ProfileFact icon={MapPin} label="Localização" value={`${company.city}/${company.state}`} />
        <Separator />
        <div><p className="text-xs font-semibold">Status do perfil</p><Badge variant="secondary" className="mt-2"><CheckCircle2 />{company.status}</Badge></div>
        <p className="text-xs leading-relaxed text-muted-foreground">A compatibilidade considera os dados já validados pelo serviço de matching. O navegador não recalcula score, porte ou elegibilidade.</p>
      </CardContent>
    </Card>
  );
}

function ProfileFact({ icon: Icon, label, value }: { icon: typeof Building2; label: string; value: string }) {
  return <div className="flex items-start gap-3"><Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-0.5 text-sm font-medium">{value}</p></div></div>;
}
