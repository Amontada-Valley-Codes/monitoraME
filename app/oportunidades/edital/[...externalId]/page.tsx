import { EditalDetalhe } from '@/features/editais/edital-detalhe';

export const instant = false;

type PageProps = { params: Promise<{ externalId: string[] }> };

export default async function EditalDetalhePage({ params }: PageProps) {
  const { externalId } = await params;
  return <EditalDetalhe externalId={externalId} />;
}
