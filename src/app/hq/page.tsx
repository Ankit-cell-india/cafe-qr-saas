import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import HqDashboardClient from './HqDashboardClient';

export const dynamic = 'force-dynamic';

export default async function HqPage() {
  const session = await requireRole('SUPER_ADMIN');
  if (!session) {
    redirect('/login');
  }

  return <HqDashboardClient adminEmail={session.email} />;
}
