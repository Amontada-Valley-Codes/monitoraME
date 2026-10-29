import { Suspense } from 'react';
import { notFound } from 'next/navigation';

import { SupplierCommitmentsShell } from '@/features/analytics/suppliers/commitments-shell';
import { isValidSupplierRoute } from '@/features/analytics/suppliers/detail';

type SupplierExpensesPageProps = PageProps<'/analytics/fornecedores/[tipo]/[documento]/despesas'>;

export const instant = false;

export default function SupplierExpensesPage(props: SupplierExpensesPageProps) {
  return (
    <Suspense fallback={<main className="page-content"><div className="panel h-80 animate-pulse" /></main>}>
      <SupplierExpensesContent params={props.params} />
    </Suspense>
  );
}

async function SupplierExpensesContent(props: { params: SupplierExpensesPageProps['params'] }) {
  const { tipo, documento } = await props.params;
  if (!isValidSupplierRoute(tipo, documento)) notFound();
  return <SupplierCommitmentsShell type={tipo} document={documento} />;
}
