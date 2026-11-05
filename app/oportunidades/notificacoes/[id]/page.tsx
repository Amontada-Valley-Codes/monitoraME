import { notFound } from 'next/navigation';

import { companyDemoFixture } from '@/features/opportunities/demo-fixture';
import { NotificationDetailPage } from '@/features/opportunities/notification-detail-page';

export const instant = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notification = companyDemoFixture.notifications.find((item) => item.id === id);

  if (!notification) notFound();

  return <NotificationDetailPage notification={notification} />;
}
