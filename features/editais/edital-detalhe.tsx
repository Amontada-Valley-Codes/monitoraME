'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, AlertCircle, CalendarDays, ExternalLink, FileCheck2, Paperclip } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ListarEditaisError } from './api/listarEditais';
import type { EditalResumo } from './types';

async function buscarDetalhe(externalId: string[], signal: AbortSignal): Promise<EditalResumo> {
  const path = externalId.map(encodeURIComponent).join('/');
  const response = await fetch(`/api/editais/${path}`, { signal, cache: 'no-store' });
  if (!response.ok) throw new ListarEditaisError(response.status === 404 ? 'Este edital não foi encontrado.' : response.status === 503 ? 'Serviço temporariamente indisponível.' : `Não foi possível carregar o edital (HTTP ${response.status}).`, response.status, response.headers.get('X-Request-ID'));
  return await response.json() as EditalResumo;
}

function date(value: string | null) {
  if (!value || Number.isNaN(Date.parse(value))) return 'Não informado';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: value.includes('T') ? 'short' : undefined, timeZone: 'America/Fortaleza' }).format(new Date(value));
}

export function EditalDetalhe({ externalId }: { externalId: string[] }) {
  const id = externalId.join('/');
  const query = useQuery({ queryKey: ['edital-publico', id], queryFn: ({ signal }) => buscarDetalhe(externalId, signal), retry: false });
  const edital = query.data;
  const officialUrl = edital?.url_oficial && /^https:\/\//i.test(edital.url_oficial) ? edital.url_oficial : null;
  const anoCompra = edital?.ano_compra ?? (Number(id.match(/\/(\d{4})(?:\/|$)/)?.[1]) || null);

  return <main className="mx-auto min-h-[calc(100svh-var(--header-height))] w-full max-w-5xl space-y-5 p-4 sm:p-8">
    <Button asChild variant="ghost" className="-ml-3"><Link href="/oportunidades"><ArrowLeft /> Voltar aos editais</Link></Button>
    {query.isPending && <div className="space-y-4" aria-label="Carregando detalhes"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-56 w-full" /><Skeleton className="h-40 w-full" /></div>}
    {query.isError && <Alert variant="destructive"><AlertCircle /><AlertTitle>Detalhes indisponíveis</AlertTitle><AlertDescription className="space-y-3">{query.error.message}{query.error instanceof ListarEditaisError && query.error.requestId && <p className="text-xs">Identificador da solicitação: {query.error.requestId}</p>}{query.error instanceof ListarEditaisError && query.error.status !== 404 && <Button variant="outline" size="sm" onClick={() => void query.refetch()}>Tentar novamente</Button>}</AlertDescription></Alert>}
    {edital && <>
      <header className="space-y-4 border-b pb-6">
        <div className="flex flex-wrap gap-2">{edital.derived_status && <Badge variant="secondary">{edital.derived_status}</Badge>}{edital.modalidade && <Badge variant="outline">{edital.modalidade}</Badge>}</div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{edital.objeto || 'Objeto não informado'}</h1>
        <p className="break-all font-mono text-xs text-muted-foreground">Identificador: {id}</p>
        {officialUrl && <Button asChild><a href={officialUrl} target="_blank" rel="noopener noreferrer">Abrir publicação oficial no PNCP <ExternalLink /></a></Button>}
      </header>
      <Card className="p-5 sm:p-6"><h2 className="font-semibold">Dados do edital</h2><dl className="mt-5 grid gap-5 sm:grid-cols-2">
        <Fact label="Órgão" value={edital.orgao?.nome || edital.orgao?.razaoSocial || 'Órgão não informado'} />
        <Fact label="CNPJ do órgão" value={edital.orgao?.cnpj || 'Não informado'} />
        <Fact label="Unidade" value={edital.unidade?.nome || edital.unidade?.nomeUnidade || 'Unidade não informada'} />
        <Fact label="Código da unidade" value={edital.unidade?.codigo || edital.unidade?.codigoUnidade || 'Não informado'} />
        <Fact label="Situação oficial" value={edital.official_status || edital.situacao || 'Não informada'} />
        <Fact label="Situação derivada" value={edital.derived_status || 'Não informada'} />
        <Fact label="Data de publicação" value={date(edital.data_publicacao || edital.dados_semanticos?.data_publicacao?.valor || null)} />
        <Fact label="Prazo para proposta" value={date(edital.prazo_proposta_final)} />
        <Fact label="Ano da compra" value={anoCompra?.toString() || 'Não informado'} />
        <Fact label="Última atualização" value={date(edital.atualizado_em)} />
      </dl></Card>
      <Card className="p-5 sm:p-6"><h2 className="font-semibold">Informações disponíveis</h2><div className="mt-4 flex flex-wrap gap-5 text-sm text-muted-foreground"><span className="inline-flex items-center gap-2"><FileCheck2 aria-hidden="true" />{edital.itens_disponiveis ? 'Itens disponíveis para consulta' : 'Itens não disponíveis'}</span><span className="inline-flex items-center gap-2"><Paperclip aria-hidden="true" />{edital.anexos_disponiveis ? 'Anexos disponíveis para consulta' : 'Anexos não disponíveis'}</span><span className="inline-flex items-center gap-2"><CalendarDays aria-hidden="true" />Dados sincronizados da fonte {edital.source || 'PNCP'}</span></div></Card>
      <p className="text-xs leading-5 text-muted-foreground">Esta página apresenta dados sincronizados para consulta. A participação e o envio de propostas são realizados exclusivamente na plataforma oficial.</p>
    </>}
  </main>;
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value}</dd></div>;
}
