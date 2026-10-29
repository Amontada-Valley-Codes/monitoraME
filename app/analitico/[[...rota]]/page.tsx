import { getAdminAccess } from '@/features/admin/server/admin-access';
import AnalyticsApp from '@/features/analytics/app';

export const instant = false;

export default async function Page() {
  const adminAccess = await getAdminAccess();
  const isAdmin = adminAccess.status === 'granted';

  return <AnalyticsApp isAdmin={isAdmin} />;
}