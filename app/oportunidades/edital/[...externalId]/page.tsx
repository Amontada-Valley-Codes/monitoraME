import { EditalDetalhe } from '@/features/editais/edital-detalhe';

export const instant = false;

type PageProps = {
  params: Promise<{ externalId: string[] }>;
  searchParams: Promise<{ retorno?: string | string[] }>;
};

export default async function EditalDetalhePage({ params, searchParams }: PageProps) {
  const [{ externalId }, query] = await Promise.all([params, searchParams]);
  const returnToKanban = query.retorno === 'kanban' || (Array.isArray(query.retorno) && query.retorno.includes('kanban'));
  return <EditalDetalhe externalId={externalId} returnToKanban={returnToKanban} />;
}
