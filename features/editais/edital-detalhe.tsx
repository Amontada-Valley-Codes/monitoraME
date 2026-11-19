'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, AlertCircle, ChevronLeft, ChevronRight, ClipboardList, Download, ExternalLink, Eye, FileCheck2, History, Paperclip, Tag, CircleDotDashed } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OfficialLinkQr } from '@/features/opportunities/components/official-link-qr';
import { SaveOpportunityButton } from '@/features/opportunities/components/save-opportunity-button';
import { ListarEditaisError } from './api/listarEditais';
import type { EditalResumo } from './types';

type ItemEdital = {
  numero_item: number;
  numero_lote: number | null;
  descricao: string;
  quantidade: string | number | null;
  unidade: string | null;
  valor_unitario_estimado: string | number | null;
  valor_total_estimado: string | number | null;
  criterio_julgamento: string | null;
  situacao: string | null;
  resultado_status: string | null;
  revisao: number | null;
};

type ItensEditalResponse = {
  edital_id: string;
  itens: ItemEdital[];
  cobertura?: { lotes_identificados?: number; resultados?: number; itens_sem_resultado?: number };
};

type AnexoEdital = {
  sequencial_documento: number;
  titulo: string;
  tipo: string | null;
  publicado_em: string | null;
  url_oficial: string | null;
  disponibilidade: string | null;
  revisao: number | null;
};

type AnexosEditalResponse = {
  edital_id: string;
  anexos: AnexoEdital[];
  cobertura?: { total?: number; disponiveis?: number; temporariamente_indisponiveis?: number };
};

type HistoricoEvento = {
  compraAno: number;
  itemNumero: number | null;
  usuarioNome: string | null;
  documentoTipo: string | null;
  justificativa: string | null;
  compraOrgaoCnpj: string;
  documentoTitulo: string | null;
  compraSequencial: number;
  tipoLogManutencao: number;
  documentoSequencial: number | null;
  itemResultadoNumero: number | null;
  tipoLogManutencaoNome: string;
  categoriaLogManutencao: number;
  itemResultadoSequencial: number | null;
  logManutencaoDataInclusao: string;
  categoriaLogManutencaoNome: string;
};

type HistoricoEditalResponse = {
  edital_id: string;
  historico: HistoricoEvento[] | null;
  disponivel: boolean;
};

const PAGE_SIZE = 10;

async function buscarDetalhe(externalId: string[], signal: AbortSignal): Promise<EditalResumo> {
  const path = externalId.map(encodeURIComponent).join('/');
  const response = await fetch(`/api/editais/${path}`, { signal, cache: 'no-store' });
  if (!response.ok) throw new ListarEditaisError(response.status === 404 ? 'Este edital não foi encontrado.' : response.status === 503 ? 'Serviço temporariamente indisponível.' : `Não foi possível carregar o edital (HTTP ${response.status}).`, response.status, response.headers.get('X-Request-ID'));
  return await response.json() as EditalResumo;
}

async function buscarSecao<T>(externalId: string[], section: 'itens' | 'anexos' | 'historico', signal: AbortSignal): Promise<T> {
  const path = [...externalId, section].map(encodeURIComponent).join('/');
  const response = await fetch(`/api/editais/${path}`, { signal, cache: 'no-store' });
  const sectionName = section === 'itens' ? 'os itens' : section === 'anexos' ? 'os anexos' : 'o histórico';
  if (!response.ok) throw new ListarEditaisError(response.status === 404 ? 'Esta seção não foi encontrada no edital.' : response.status === 503 ? 'Serviço temporariamente indisponível.' : `Não foi possível carregar ${sectionName} (HTTP ${response.status}).`, response.status, response.headers.get('X-Request-ID'));
  return await response.json() as T;
}

function date(value: string | null) {
  if (!value || Number.isNaN(Date.parse(value))) return 'Não informado';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: value.includes('T') ? 'short' : undefined, timeZone: 'America/Fortaleza' }).format(new Date(value));
}

function currency(value: string | number | null) {
  if (value === null || value === '') return 'Não informado';
  const amount = Number(value);
  return Number.isFinite(amount) ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount) : 'Não informado';
}

function quantity(value: string | number | null) {
  if (value === null || value === '') return 'Não informado';
  const amount = Number(value);
  return Number.isFinite(amount) ? new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 }).format(amount) : 'Não informado';
}

function formatDay(value: string | null) {
  if (!value || Number.isNaN(Date.parse(value))) return 'Não informado';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Fortaleza' }).format(new Date(value));
}

function historyDate(value: string | null) {
  if (!value) return 'Não informado';
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  return date(hasTimezone ? value : `${value}-03:00`);
}

function sectionErrorMessage(error: Error) {
  return error instanceof ListarEditaisError ? error.message : 'Não foi possível carregar esta seção.';
}

export function EditalDetalhe({ externalId, returnToKanban = false }: { externalId: string[]; returnToKanban?: boolean }) {
  const router = useRouter();
  const id = externalId.join('/');
  const [activeTab, setActiveTab] = useState('itens');
  const reduceMotion = useReducedMotion();
  const [itemsPage, setItemsPage] = useState(1);
  const [attachmentsPage, setAttachmentsPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<ItemEdital | null>(null);
  const query = useQuery({ queryKey: ['edital-publico', id], queryFn: ({ signal }) => buscarDetalhe(externalId, signal), retry: false });
  const edital = query.data;
  const itemsQuery = useQuery({ queryKey: ['edital-publico-itens', id], queryFn: ({ signal }) => buscarSecao<ItensEditalResponse>(externalId, 'itens', signal), enabled: activeTab === 'itens' && edital?.itens_disponiveis === true, retry: false });
  const attachmentsQuery = useQuery({ queryKey: ['edital-publico-anexos', id], queryFn: ({ signal }) => buscarSecao<AnexosEditalResponse>(externalId, 'anexos', signal), enabled: activeTab === 'anexos' && edital?.anexos_disponiveis === true, retry: false });
  const historyQuery = useQuery({ queryKey: ['edital-publico-historico', id], queryFn: ({ signal }) => buscarSecao<HistoricoEditalResponse>(externalId, 'historico', signal), enabled: activeTab === 'historico', retry: false });
  const items = itemsQuery.data?.itens ?? [];
  const attachments = attachmentsQuery.data?.anexos ?? [];
  const history = historyQuery.data?.historico ?? [];
  const itemsPageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const attachmentsPageCount = Math.max(1, Math.ceil(attachments.length / PAGE_SIZE));
  const visibleItemsPage = Math.min(itemsPage, itemsPageCount);
  const visibleAttachmentsPage = Math.min(attachmentsPage, attachmentsPageCount);
  const historyPageCount = Math.max(1, Math.ceil(history.length / PAGE_SIZE));
  const visibleHistoryPage = Math.min(historyPage, historyPageCount);
  const visibleItems = items.slice((visibleItemsPage - 1) * PAGE_SIZE, visibleItemsPage * PAGE_SIZE);
  const visibleAttachments = attachments.slice((visibleAttachmentsPage - 1) * PAGE_SIZE, visibleAttachmentsPage * PAGE_SIZE);
  const visibleHistory = history.slice().sort((a, b) => b.logManutencaoDataInclusao.localeCompare(a.logManutencaoDataInclusao)).slice((visibleHistoryPage - 1) * PAGE_SIZE, visibleHistoryPage * PAGE_SIZE);
  const officialUrl = edital?.url_oficial && /^https:\/\//i.test(edital.url_oficial) ? edital.url_oficial : null;
  const anoCompra = edital?.ano_compra ?? (Number(id.match(/\/(\d{4})(?:\/|$)/)?.[1]) || null);

  return <main className="mx-auto min-h-[calc(100svh-var(--header-height))] w-full max-w-[1600px] p-0 sm:px-4 sm:py-5 lg:px-6">
    <div className="min-h-[calc(100svh-var(--header-height))] overflow-hidden rounded-none border-0 bg-card shadow-none sm:min-h-0 sm:rounded-xl sm:border sm:border-border sm:shadow-sm">
      <div className="flex min-h-14 items-center border-b px-4 sm:px-7">
        {returnToKanban ? (
          <Button asChild variant="ghost" className="-ml-2 h-10 gap-2 px-2 text-muted-foreground hover:text-foreground">
            <Link href="/oportunidades/salvos?visualizacao=kanban"><ArrowLeft className="size-4 text-(--icon-accent)" aria-hidden="true" /> Voltar ao Kanban</Link>
          </Button>
        ) : (
          <Button variant="ghost" className="-ml-2 h-10 gap-2 px-2 text-muted-foreground hover:text-foreground" onClick={() => router.back()}>
            <ArrowLeft className="size-4 text-(--icon-accent)" aria-hidden="true" /> Voltar
          </Button>
        )}
        <span className="ml-auto hidden text-xs text-muted-foreground sm:block">Detalhes da contratação</span>
      </div>

      {query.isPending && <div className="space-y-5 p-4 sm:p-6 lg:p-8" aria-label="Carregando detalhes"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-56 w-full" /><Skeleton className="h-40 w-full" /></div>}
      {query.isError && <div className="p-4 sm:p-6 lg:p-8"><Alert variant="destructive"><AlertCircle /><AlertTitle>Detalhes indisponíveis</AlertTitle><AlertDescription className="space-y-3">{query.error.message}{query.error instanceof ListarEditaisError && query.error.requestId && <p className="text-xs">Identificador da solicitação: {query.error.requestId}</p>}{query.error instanceof ListarEditaisError && query.error.status !== 404 && <Button variant="outline" size="sm" onClick={() => void query.refetch()}>Tentar novamente</Button>}</AlertDescription></Alert></div>}
      {edital && <div className="px-4 pb-5 sm:px-6 sm:pb-6 lg:px-8">
        <header className="border-b py-3 sm:py-4">
          <h1 className="wrap-break-word text-md font-semibold leading-tight tracking-tight text-foreground sm:text-2xl">{edital.objeto || 'Objeto não informado'}</h1>
          <div className="mt-3 grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_10rem] lg:gap-5">
            <dl className="grid min-w-0 grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-3 self-start lg:mt-4 lg:content-start">
              <dt className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <CircleDotDashed className="size-4 shrink-0 text-(--icon-accent)" aria-hidden="true" />
                Situação
              </dt>
              <dd className="flex min-w-0 flex-wrap items-center gap-1">
                {edital.derived_status && <Badge variant="outline" className="whitespace-nowrap border-border bg-muted text-foreground px-2 py-0.5 text-[10px] sm:text-xs">{edital.derived_status}</Badge>}
                {edital.official_status && edital.official_status !== edital.derived_status && <Badge variant="outline" className="whitespace-nowrap border-primary/35 bg-primary/10 px-2 py-0.5 text-[10px] text-primary sm:text-xs">{edital.official_status}</Badge>}
                {!edital.derived_status && !edital.official_status && <span className="text-xs text-muted-foreground">{edital.situacao || 'Não informada'}</span>}
              </dd>
              <dt className="inline-flex items-center gap-2 text-sm text-muted-foreground"><Tag className="size-4 shrink-0 text-(--icon-accent)" aria-hidden="true" />Modalidade</dt>
              <dd className="min-w-0 wrap-break-word text-sm font-medium leading-relaxed text-foreground">{edital.modalidade || 'Não informada'}</dd>
              <dt className="inline-flex items-center gap-2 text-sm text-muted-foreground"><ClipboardList className="size-4 shrink-0 text-(--icon-accent)" aria-hidden="true" />Identificador</dt>
              <dd className="min-w-0 break-all font-mono text-xs leading-relaxed text-foreground">{id}</dd>
            </dl>
            <aside className="grid w-full max-w-48 min-w-0 justify-self-center lg:block lg:max-w-none lg:justify-self-end" aria-label="Acesso ao edital pelo celular">
              {officialUrl
                ? <OfficialLinkQr url={officialUrl} title={edital.objeto || 'Edital público'} visible trailingAction={<SaveOpportunityButton procurementId={id} compact className="border border-border bg-muted" />} />
                : <p className="rounded-lg border border-dashed border-border p-3 text-center text-xs leading-relaxed text-muted-foreground">QR indisponível: a fonte não retornou um link oficial válido.</p>}
            </aside>
          </div>
        </header>

        <section aria-labelledby="edital-data-heading" className="border-b py-5 sm:py-6">
          <h2 id="edital-data-heading" className="text-base font-semibold text-foreground">Dados do edital</h2>
          <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:gap-x-8 xl:grid-cols-3">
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
          </dl>
        </section>

        <section aria-labelledby="edital-sections-heading" className="py-5 sm:py-2">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-3 gap-3 sm:mt-4">
            <TabsList variant="line" aria-label="Seções do edital" className="gap-1 grid grid-cols-3 overflow-visible rounded-none p-0 group-data-[orientation=horizontal]/tabs:h-12">
              <TabsTrigger value="itens" className="h-12 min-w-0 flex-1 whitespace-normal rounded-none px-1 text-center text-xs leading-tight after:hidden! data-[state=active]:text-primary sm:text-sm">
                <FileCheck2 className="size-4 shrink-0" aria-hidden="true" />Itens
                {activeTab === 'itens' && <motion.span layoutId="edital-active-tab-indicator" transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38 }} className="pointer-events-none absolute inset-x-0 -bottom-px z-10 h-0.5 rounded-full bg-primary" aria-hidden="true" />}
              </TabsTrigger>
              <TabsTrigger value="anexos" className="h-12 min-w-0 flex-1 whitespace-normal rounded-none px-1 text-center text-xs leading-tight after:hidden! data-[state=active]:text-primary sm:text-sm">
                <Paperclip className="size-4 shrink-0" aria-hidden="true" />Anexos
                {activeTab === 'anexos' && <motion.span layoutId="edital-active-tab-indicator" transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38 }} className="pointer-events-none absolute inset-x-0 -bottom-px z-10 h-0.5 rounded-full bg-primary" aria-hidden="true" />}
              </TabsTrigger>
              <TabsTrigger value="historico" className="h-12 min-w-0 flex-1 whitespace-normal rounded-none px-1 text-center text-xs leading-tight after:hidden! data-[state=active]:text-primary sm:text-sm">
                <History className="size-4 shrink-0" aria-hidden="true" />Histórico
                {activeTab === 'historico' && <motion.span layoutId="edital-active-tab-indicator" transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38 }} className="pointer-events-none absolute inset-x-0 -bottom-px z-10 h-0.5 rounded-full bg-primary" aria-hidden="true" />}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="itens" className="flex min-w-0 flex-col pt-1">
              {!edital.itens_disponiveis ? <UnavailableSection message="A fonte oficial não disponibilizou itens para este edital." /> : itemsQuery.isPending ? <TableLoading label="Carregando itens do edital" /> : itemsQuery.isError ? <SectionError error={itemsQuery.error} onRetry={() => void itemsQuery.refetch()} /> : itemsQuery.data?.itens.length ? <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>{items.length} {items.length === 1 ? 'item publicado' : 'itens publicados'} no PNCP · até {PAGE_SIZE} por página</span>{itemsQuery.data.cobertura?.lotes_identificados ? <span>{itemsQuery.data.cobertura.lotes_identificados} lotes identificados</span> : null}</div>
                <Table className="min-w-205">
                  <TableHeader><TableRow><TableHead className="w-20">Item</TableHead><TableHead>Descrição</TableHead><TableHead className="w-32 text-right">Quantidade</TableHead><TableHead className="w-36 text-right">Valor unitário</TableHead><TableHead className="w-36 text-right">Valor total</TableHead><TableHead className="w-16 text-center">Detalhar</TableHead></TableRow></TableHeader>
                  <TableBody>{visibleItems.map((item) => <TableRow key={`${item.numero_item}-${item.numero_lote ?? 'sem-lote'}-${item.revisao ?? 0}`}>
                    <TableCell className="font-medium">{item.numero_item}{item.numero_lote !== null && <span className="mt-1 block text-xs font-normal text-muted-foreground">Lote {item.numero_lote}</span>}</TableCell>
                    <TableCell className="min-w-72 max-w-xl whitespace-normal"><p className="line-clamp-3 leading-relaxed" title={item.descricao}>{item.descricao || 'Descrição não informada'}</p><div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">{item.criterio_julgamento && <span>{item.criterio_julgamento}</span>}{item.situacao && <span>{item.situacao}</span>}</div></TableCell>
                    <TableCell className="text-right tabular-nums">{quantity(item.quantidade)}<span className="mt-1 block text-xs text-muted-foreground">{item.unidade?.trim() || 'unidade não informada'}</span></TableCell>
                    <TableCell className="text-right tabular-nums">{currency(item.valor_unitario_estimado)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{currency(item.valor_total_estimado)}</TableCell>
                    <TableCell className="text-center"><Button type="button" variant="ghost" size="icon-sm" className="text-primary" onClick={() => setSelectedItem(item)} aria-label={`Detalhar item nº ${item.numero_item}`} title={`Detalhar item nº ${item.numero_item}`}><Eye className="size-4 text-(--icon-accent)" aria-hidden="true" /></Button></TableCell>
                  </TableRow>)}</TableBody>
                </Table>
                <Pagination page={visibleItemsPage} pageCount={itemsPageCount} total={items.length} onPageChange={setItemsPage} />
              </> : <UnavailableSection message="A API não retornou itens para esta contratação." />}
            </TabsContent>

            <TabsContent value="anexos" className="flex min-w-0 flex-col pt-1">
              {!edital.anexos_disponiveis ? <UnavailableSection message="A fonte oficial não disponibilizou anexos para este edital." /> : attachmentsQuery.isPending ? <TableLoading label="Carregando anexos do edital" /> : attachmentsQuery.isError ? <SectionError error={attachmentsQuery.error} onRetry={() => void attachmentsQuery.refetch()} /> : attachmentsQuery.data?.anexos.length ? <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>{attachments.length} {attachments.length === 1 ? 'documento publicado' : 'documentos publicados'} no PNCP · até {PAGE_SIZE} por página</span>{attachmentsQuery.data.cobertura?.temporariamente_indisponiveis ? <span>{attachmentsQuery.data.cobertura.temporariamente_indisponiveis} temporariamente indisponíveis</span> : null}</div>
                <Table className="min-w-160">
                  <TableCaption>Documentos publicados e links oficiais fornecidos pelo PNCP.</TableCaption>
                  <TableHeader><TableRow><TableHead>Documento</TableHead><TableHead>Tipo</TableHead><TableHead>Publicado em</TableHead><TableHead className="w-36 text-right">Acesso</TableHead></TableRow></TableHeader>
                  <TableBody>{visibleAttachments.map((anexo) => <TableRow key={`${anexo.sequencial_documento}-${anexo.revisao ?? 0}`}>
                    <TableCell className="min-w-64 whitespace-normal"><span className="font-medium leading-relaxed">{anexo.titulo || 'Documento sem título'}</span></TableCell>
                    <TableCell className="text-muted-foreground">{anexo.tipo || 'Tipo não informado'}</TableCell>
                    <TableCell className="tabular-nums">{formatDay(anexo.publicado_em)}</TableCell>
                    <TableCell className="text-right">{anexo.url_oficial && anexo.disponibilidade === 'DISPONIVEL' ? <Button asChild variant="ghost" size="sm" className="gap-1.5 text-primary"><a href={anexo.url_oficial} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${anexo.titulo} na fonte oficial`}><Download className="size-4 text-(--icon-accent)" aria-hidden="true" />Abrir<ExternalLink className="size-3.5 text-(--icon-accent)" aria-hidden="true" /></a></Button> : <span className="text-xs text-muted-foreground">{anexo.disponibilidade || 'Indisponível'}</span>}</TableCell>
                  </TableRow>)}</TableBody>
                </Table>
                <Pagination page={visibleAttachmentsPage} pageCount={attachmentsPageCount} total={attachments.length} onPageChange={setAttachmentsPage} />
              </> : <UnavailableSection message="A API não retornou documentos para esta contratação." />}
            </TabsContent>

            <TabsContent value="historico" className="flex min-w-0 flex-col pt-1">
              {historyQuery.isPending ? <TableLoading label="Carregando histórico do edital" /> : historyQuery.isError ? <SectionError error={historyQuery.error} onRetry={() => void historyQuery.refetch()} /> : !historyQuery.data?.disponivel || historyQuery.data.historico === null ? <UnavailableSection message="A fonte não disponibilizou o histórico desta contratação neste momento. Isso não significa que não existam alterações oficiais." /> : history.length === 0 ? <UnavailableSection message="A fonte disponibilizou a consulta, mas não retornou eventos para esta contratação." /> : <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>{history.length} {history.length === 1 ? 'evento registrado' : 'eventos registrados'} na fonte oficial · mais recentes primeiro · até {PAGE_SIZE} por página</span></div>
                <Table className="min-w-190">
                  <TableCaption className='mb-3 text-xs'>Eventos de manutenção publicados pela fonte oficial.</TableCaption>
                  <TableHeader><TableRow><TableHead>Data</TableHead><TableHead>Ação</TableHead><TableHead>Categoria</TableHead><TableHead>Registro relacionado</TableHead><TableHead>Responsável</TableHead></TableRow></TableHeader>
                  <TableBody>{visibleHistory.map((evento, index) => {
                    const relatedRecord = evento.documentoTitulo || (evento.itemNumero !== null ? `Item nº ${evento.itemNumero}` : evento.itemResultadoNumero !== null ? `Resultado do item nº ${evento.itemResultadoNumero}` : 'Contratação');
                    const key = `${evento.logManutencaoDataInclusao}-${evento.categoriaLogManutencao}-${evento.documentoSequencial ?? evento.itemNumero ?? evento.itemResultadoSequencial ?? index}`;
                    return <TableRow key={key}>
                      <TableCell className="min-w-44 whitespace-nowrap tabular-nums">{historyDate(evento.logManutencaoDataInclusao)}</TableCell>
                      <TableCell><Badge variant={evento.tipoLogManutencaoNome === 'Exclusão' ? 'destructive' : 'secondary'}>{evento.tipoLogManutencaoNome || 'Ação não informada'}</Badge></TableCell>
                      <TableCell className="min-w-40">{evento.categoriaLogManutencaoNome || 'Categoria não informada'}</TableCell>
                      <TableCell className="min-w-56 whitespace-normal"><span className="font-medium">{relatedRecord}</span>{evento.documentoTipo && <span className="mt-1 block text-xs text-muted-foreground">{evento.documentoTipo}</span>}{evento.justificativa && <span className="mt-1 block max-w-md whitespace-normal text-xs leading-relaxed text-muted-foreground">{evento.justificativa}</span>}</TableCell>
                      <TableCell className="min-w-48 whitespace-normal text-muted-foreground">{evento.usuarioNome || 'Não informado'}</TableCell>
                    </TableRow>;
                  })}</TableBody>
                </Table>
                <Pagination page={visibleHistoryPage} pageCount={historyPageCount} total={history.length} onPageChange={setHistoryPage} />
              </>}
            </TabsContent>
          </Tabs>
        </section>
        <p className="border-t pt-4 text-xs leading-5 text-muted-foreground">Esta página apresenta dados sincronizados para consulta. A participação e o envio de propostas são realizados exclusivamente na plataforma oficial.</p>
      </div>}
    </div>
    <Dialog open={selectedItem !== null} onOpenChange={(open) => { if (!open) setSelectedItem(null); }}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] max-w-[calc(100%-1rem)] overflow-y-auto rounded-lg p-4 sm:max-h-[calc(100dvh-2rem)] sm:max-w-2xl sm:rounded-xl sm:p-6">
        {selectedItem && <ItemDetails item={selectedItem} />}
      </DialogContent>
    </Dialog>
  </main>;
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="relative mt-1 pl-3 text-sm font-medium leading-relaxed text-foreground wrap-break-word before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-full before:bg-(--icon-accent)">
        {value}
      </dd>
    </div>
  );
}

function SectionError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return <Alert variant="destructive"><AlertCircle /><AlertTitle>Não foi possível carregar esta seção</AlertTitle><AlertDescription className="space-y-3">{sectionErrorMessage(error)}{error instanceof ListarEditaisError && error.requestId && <p className="text-xs">Identificador da solicitação: {error.requestId}</p>}<Button variant="outline" size="sm" onClick={onRetry}>Tentar novamente</Button></AlertDescription></Alert>;
}

function TableLoading({ label }: { label: string }) {
  return <div className="space-y-3 py-2" aria-label={label} aria-busy="true">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-11 w-full" />)}</div>;
}

function UnavailableSection({ message }: { message: string }) {
  return <div className="rounded-lg border border-dashed px-4 py-8 text-center"><p className="text-sm font-medium text-foreground">Nenhum dado disponível</p><p className="mx-auto mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">{message}</p></div>;
}

function Pagination({ page, pageCount, total, onPageChange }: { page: number; pageCount: number; total: number; onPageChange: (page: number) => void }) {
  const first = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);
  return <nav aria-label="Paginação da tabela" className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
    <p className="text-xs text-muted-foreground">Mostrando {first}–{last} de {total}</p>
    <div className="flex items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Página anterior"><ChevronLeft className="size-4 text-(--icon-accent)" aria-hidden="true" /><span className="hidden sm:inline">Anterior</span></Button>
      <span className="min-w-20 text-center text-xs tabular-nums text-muted-foreground" aria-live="polite">Página {page} de {pageCount}</span>
      <Button type="button" variant="outline" size="sm" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount} aria-label="Próxima página"><span className="hidden sm:inline">Próxima</span><ChevronRight className="size-4 text-(--icon-accent)" aria-hidden="true" /></Button>
    </div>
  </nav>;
}

function ItemDetails({ item }: { item: ItemEdital }) {
  return <>
    <DialogHeader className="pr-8">
      <DialogTitle>Item nº {item.numero_item}</DialogTitle>
      <DialogDescription>Detalhes retornados pela publicação do PNCP.</DialogDescription>
    </DialogHeader>
    <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
      <div className="sm:col-span-2"><Fact label="Descrição" value={item.descricao || 'Não informada'} /></div>
      <Fact label="Critério de julgamento" value={item.criterio_julgamento || 'Não informado'} />
      <Fact label="Situação" value={item.situacao || 'Não informada'} />
      <Fact label="Quantidade" value={quantity(item.quantidade)} />
      <Fact label="Unidade de medida" value={item.unidade?.trim() || 'Não informada'} />
      <Fact label="Valor unitário estimado" value={currency(item.valor_unitario_estimado)} />
      <Fact label="Valor total estimado" value={currency(item.valor_total_estimado)} />
      <Fact label="Lote" value={item.numero_lote === null ? 'Não informado' : String(item.numero_lote)} />
      <Fact label="Resultado" value={item.resultado_status || 'Não informado'} />
      <Fact label="Revisão publicada" value={item.revisao === null ? 'Não informada' : String(item.revisao)} />
    </dl>
    <p className="rounded-md border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">A resposta atual de itens não inclui tipo, categoria do item, incentivo produtivo, benefício, margens de preferência ou exigência de conteúdo nacional; esses campos não são inferidos nesta tela.</p>
  </>;
}
