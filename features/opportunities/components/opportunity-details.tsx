import Link from 'next/link';
import { ArrowLeft, ExternalLink, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { OpportunityMatchDto } from '../opportunities-api';
import { OpportunityPage } from './opportunity-ui';
import { OfficialLinkQr } from './official-link-qr';

type OpportunityDetailsProps = {
  opportunity: Opportunity;
};

const documents = [
  {
    name: 'Edital_PE_014_2024.pdf',
    description: '2,4 MB · 01/11',
    label: 'PDF',
    icon: FileText,
  },
  {
    name: 'Termo_Referencia_Anexo_I.pdf',
    description: '1,1 MB · Especificações',
    label: 'TR',
    icon: FileText,
  },
  {
    name: 'Planilha_Orcamentaria.xlsx',
    description: '420 KB · Matriz de custo',
    label: 'XLS',
    icon: FileSpreadsheet,
  },
  {
    name: 'Minuta_Contrato_Ata.pdf',
    description: '890 KB · Cláusulas',
    label: 'DOC',
    icon: FileText,
  },
];

const communications = [
  {
    category: 'Urgente / Retificação',
    date: 'Há 2h',
    title: 'Retificação do Termo de Referência nº 01',
    description:
      'Ajuste técnico na especificação do item 01. Data e horário de abertura mantidos.',
    meta: 'PDF · 320 KB',
    tone: 'primary',
  },
  {
    category: 'Impugnação nº 01',
    date: '04/11',
    title: 'Julgamento de Impugnação · Qualificação Técnica',
    description:
      'Decisão mantida com parecer jurídico referente à qualificação econômico-financeira.',
    meta: 'Parecer · 540 KB',
    tone: 'warning',
  },
  {
    category: 'Esclarecimento nº 01',
    date: 'Ontem',
    title: 'Atestados de Cooperativas Médicas',
    description:
      'Confirmada a aceitação de atestados emitidos por cooperativas médicas registradas.',
    meta: 'Deferido',
    tone: 'success',
  },
  {
    category: 'Esclarecimento nº 02',
    date: '02/11',
    title: 'Prazos de Entrega e Logística Regional',
    description:
      'Detalhamento do cronograma para remessas fracionadas às unidades regionais.',
    meta: 'Nota técnica',
    tone: 'muted',
  },
] as const;

export function OpportunityDetails({
  opportunity,
}: OpportunityDetailsProps) {
  const formattedValue = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(opportunity.estimatedValue);

  const formattedDate = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(opportunity.openingDate));

  return (
    <OpportunityPage className="flex w-full">
        <div className="min-w-0 flex-1 border-r bg-card">
          <header className="flex min-h-16 items-center gap-3 border-b bg-card px-4 py-3 sm:px-6">
            <Button asChild variant="ghost" size="icon" aria-label="Voltar para oportunidades">
              <Link href="/oportunidades">
                <ArrowLeft className="size-4" />
              </Link>
            </Button>

            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Edital detalhado</p>
              <h1 className="truncate text-base font-semibold text-foreground sm:text-lg">
                {opportunity.modality} · {opportunity.city}, {opportunity.state}
              </h1>
            </div>

            <div className="ml-auto flex items-center gap-1"><Button variant="ghost" size="icon" aria-label="Compartilhar edital">
              <Share2 className="size-4 text-muted-foreground" />
            </Button></div>
          </header>

          <div className="space-y-4 p-4 sm:p-6">
            <Card className="gap-5 py-5 shadow-none">
              <CardHeader className="gap-4 px-5 sm:px-6">
                <div className="flex items-start gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">
                    CPS
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <CardTitle className="truncate text-base">
                        {opportunity.organization}
                      </CardTitle>
                      <CircleCheck className="size-4 shrink-0 fill-primary text-primary-foreground" />
                    </div>
                    <CardDescription className="mt-1 flex flex-wrap items-center gap-x-2">
                      <span className="text-brand">@cpsmcamocim</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3" /> Ceará · Região Norte
                      </span>
                    </CardDescription>
                  </div>
                </div>

                <div className="rounded-xl bg-muted/60 p-4 sm:p-5">
                  <Badge variant="outline" className="bg-card text-muted-foreground">
                    ID PNCP: 07.598.634/0001-37
                  </Badge>
                  <h2 className="mt-4 text-lg font-semibold leading-relaxed text-foreground sm:text-xl">
                    {opportunity.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {opportunity.description}
                  </p>
                </div>
              </CardHeader>

              <CardContent className="space-y-5 px-5 sm:px-6">
                <div className="grid gap-4 border-y py-4 sm:grid-cols-3">
                  <Metric label="Valor estimado" value={formattedValue} />
                  <Metric
                    label="Cota MPE"
                    value="R$ 54.605,00"
                    badge="25%"
                    tone="success"
                    className="sm:border-x sm:px-4"
                  />
                  <Metric label="Abertura da sessão" value={formattedDate} tone="warning" />
                </div>

                <dl className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
                  <Detail label="Modalidade" value={opportunity.modality} />
                  <Detail label="Critério" value="Menor preço por item" />
                  <Detail label="Disputa" value="Aberto / Fechado" />
                  <Detail label="Localização" value={`${opportunity.city} / ${opportunity.state}`} />
                </dl>

                <div className="flex flex-col gap-3 sm:flex-row">
                  {opportunity.officialUrl && (
                    <OfficialLinkQr url={opportunity.officialUrl} title={opportunity.title} />
                  )}
                  <SaveOpportunityButton opportunity={opportunity} />
                </div>
              </CardContent>
            </Card>

            <Card className="gap-0 overflow-hidden py-0 shadow-none">
              <div className="grid grid-cols-2 bg-muted/60 p-1">
                <Button variant="secondary" className="h-10 bg-card shadow-sm">
                  <FileText className="size-4" />
                  Itens (04)
                </Button>
                <Button variant="ghost" className="h-10 text-muted-foreground">
                  <FileText className="size-4" />
                  Anexos (04)
                </Button>
              </div>

              <CardContent className="p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium">Arquivos oficiais para download</p>
                  <Badge variant="outline">ICP-Brasil</Badge>
                </div>

                <div className="grid gap-3 xl:grid-cols-2">
                  {documents.map(({ name, description, label, icon: Icon }) => (
                    <Button
                      key={name}
                      type="button"
                      variant="outline"
                      className="h-auto min-w-0 justify-start gap-3 whitespace-normal rounded-xl bg-card p-3 text-left hover:bg-muted/50"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {label} · {description}
                        </span>
                      </span>
                      <Download className="size-4 shrink-0 text-muted-foreground" />
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="gap-0 py-0 shadow-none">
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-muted">
                    <Gavel className="size-4 text-muted-foreground" />
                  </span>
                  <div>
                    <p className="text-sm font-medium">Pregoeiro: Carlos Eduardo Lima</p>
                    <p className="text-xs text-muted-foreground">Portaria CPS nº 042/2024</p>
                  </div>
                </div>

                <a
                  href="mailto:licitacao@consorciocamocim.ce.gov.br"
                  className="inline-flex items-center gap-2 text-sm text-brand hover:underline"
                >
                  <Mail className="size-4" />
                  licitacao@consorciocamocim.ce.gov.br
                </a>
              </CardContent>
            </Card>
          </div>
        </div>

        <aside className="hidden w-80 shrink-0 bg-background px-5 py-6 lg:block 2xl:w-96 2xl:px-6">
          <div className="sticky top-6 space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Buscar órgãos, atas e certames"
                placeholder="Buscar órgãos, atas e certames..."
                className="bg-card pl-9"
              />
            </div>

            <Card className="gap-4 py-5 shadow-none">
              <CardHeader className="gap-2 px-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-lg">Comunicados oficiais</CardTitle>
                    <CardDescription className="mt-1">
                      5 registros do Pregoeiro e CPL
                    </CardDescription>
                  </div>
                  <Badge className="bg-success-soft text-success hover:bg-success-soft">Hoje 11:20</Badge>
                </div>
              </CardHeader>

              <CardContent className="px-5">
                <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2 border-b pb-3 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Todas (5)</span>
                  <span>Avisos (2)</span>
                  <span>Impugnações (1)</span>
                </div>

                <div className="space-y-5">
                  {communications.map((item) => (
                    <article
                      key={item.title}
                      className={`border-l-2 pl-3 ${communicationBorder[item.tone]}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className={`eyebrow text-[10px] ${communicationText[item.tone]}`}>
                          {item.category}
                        </span>
                        <span className="shrink-0 text-[10px] text-muted-foreground">{item.date}</span>
                      </div>
                      <h3 className="mt-1 text-sm font-medium leading-snug">{item.title}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                      <div className="mt-3 flex items-center justify-between gap-3 text-[10px] text-muted-foreground">
                        <span>Pregoeiro / CPL</span>
                        <span>{item.meta}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
              <Building2 className="size-3.5" />
              Fonte oficial: PNCP
            </div>
          </div>
        </aside>
    </OpportunityPage>
  );
}

const communicationBorder = {
  primary: 'border-brand',
  warning: 'border-warning',
  success: 'border-success',
  muted: 'border-border',
} as const;

const communicationText = {
  primary: 'text-brand',
  warning: 'text-warning',
  success: 'text-success',
  muted: 'text-muted-foreground',
} as const;

function Metric({
  label,
  value,
  badge,
  tone = 'primary',
  className = '',
}: {
  label: string;
  value: string;
  badge?: string;
  tone?: 'primary' | 'success' | 'warning';
  className?: string;
}) {
  const toneClass = {
    primary: 'text-brand',
    success: 'text-success',
    warning: 'text-warning',
  }[tone];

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
