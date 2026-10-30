import { getStrictAdminAccess } from '@/features/admin/server/admin-access';
import AnalyticsApp from '@/features/analytics/app';

export const instant = false;

export default async function Page() {
  const adminAccess = await getStrictAdminAccess();
  const isAdmin = adminAccess.status === 'granted';   
  console.log(isAdmin)

  return <AnalyticsApp isAdmin={isAdmin} />;
}