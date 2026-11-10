import Link from 'next/link';
import { ArrowLeft, ExternalLink, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { OpportunityMatchDto } from '../opportunities-api';
import { OpportunityPage } from './opportunity-ui';
import { SaveOpportunityButton } from './save-opportunity-button';

export function OpportunityDetails({ opportunity }: { opportunity: OpportunityMatchDto }) {
  const score = opportunity.rankingScore == null ? null : Math.round(opportunity.rankingScore * 100);
  return <OpportunityPage className="bg-background px-4 py-5 sm:px-7 lg:px-8">
    <div className="mx-auto max-w-5xl space-y-4">
      <Button asChild variant="ghost"><Link href="/oportunidades/compativeis"><ArrowLeft /> Voltar para compatíveis</Link></Button>
      <Card className="shadow-none">
        <CardHeader className="gap-4 border-b">
          <div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><CardDescription>Detalhe da compatibilidade · {opportunity.procurementId}</CardDescription><CardTitle className="mt-2 text-xl">{opportunity.title}</CardTitle><p className="mt-2 text-sm text-muted-foreground">{opportunity.agencyName ?? 'Órgão não informado'}</p></div><div className="flex flex-wrap items-center gap-2">{score !== null && <Badge variant="outline">{score}% compatível</Badge>}<SaveOpportunityButton procurementId={opportunity.procurementId} /></div></div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground"><span className="inline-flex items-center gap-1.5"><MapPin className="size-4" />{opportunity.municipality ?? 'Município não informado'}/{opportunity.state ?? '--'}</span><span>{opportunity.modality ?? 'Modalidade não informada'}</span><span>{opportunity.eligibility ?? 'Elegibilidade não informada'}</span></div>
        </CardHeader>
        <CardContent className="space-y-6 p-5 sm:p-7">
          <section><h2 className="font-semibold">Objeto</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{opportunity.description ?? opportunity.objectText ?? 'A API não forneceu a descrição do objeto.'}</p></section>
          {!!opportunity.items?.length && <section><h2 className="font-semibold">Itens</h2><ul className="mt-2 divide-y rounded-lg border">{opportunity.items.map((item) => <li key={item.id} className="p-3 text-sm">{item.description}</li>)}</ul></section>}
          {!!opportunity.reasonCodes?.length && <section><h2 className="font-semibold">Motivos da compatibilidade</h2><ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted-foreground">{opportunity.reasonCodes.map((reason) => <li key={reason}>{reason}</li>)}</ul></section>}
          {!!opportunity.warnings?.length && <section><h2 className="font-semibold">Avisos</h2><ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted-foreground">{opportunity.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul></section>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground"><span>Resultado calculado em {formatDate(opportunity.calculatedAt)}</span>{opportunity.publicUrl && <Button asChild variant="outline" size="sm"><a href={opportunity.publicUrl} target="_blank" rel="noreferrer">Abrir fonte oficial <ExternalLink /></a></Button>}</div>
        </CardContent>
      </Card>
    </div>
  </OpportunityPage>;
}

function formatDate(value?: string | null) {
  if (!value) return 'data não informada';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'data indisponível' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}
