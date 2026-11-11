import { OpportunityDetailPage } from '@/features/opportunities/opportunity-detail-page';

export const instant = false;

type OpportunityDetailsPageProps = { params: Promise<{ id: string }> };

export default async function OpportunityDetailsPage({ params }: OpportunityDetailsPageProps) {
  const { id } = await params;
  return <OpportunityDetailPage procurementId={id} />;
}
