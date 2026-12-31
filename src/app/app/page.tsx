import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import OwnerDashboardClient from './OwnerDashboardClient';

export const dynamic = 'force-dynamic';

export default async function OwnerAppPage() {
  const session = await requireRole('CAFE_OWNER');
  if (!session || !session.cafeId) {
    redirect('/login');
  }

  return <OwnerDashboardClient userEmail={session.email} />;
}
