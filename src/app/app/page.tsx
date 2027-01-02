import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';
import OwnerDashboardClient from './OwnerDashboardClient';

export const dynamic = 'force-dynamic';

export default async function OwnerAppPage() {
  const session = await requireRole('CAFE_OWNER');
  if (!session || !session.cafeId) {
    redirect('/login');
  }

  const db = getDb();
  const cafeRow = db
    .prepare('SELECT accent_color FROM cafes WHERE id = ?')
    .get(session.cafeId) as { accent_color: string | null } | undefined;

  const initialAccentColor = cafeRow?.accent_color?.trim() || '#b45309';

  return (
    <OwnerDashboardClient
      userEmail={session.email}
      initialAccentColor={initialAccentColor}
    />
  );
}
