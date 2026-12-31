import { notFound } from 'next/navigation';
import { getDb } from '@/lib/db';
import type { Cafe, Offer } from '@/lib/types';
import CustomerQrClient from './CustomerQrClient';

export const dynamic = 'force-dynamic';

export default async function CustomerQrPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ table?: string }>;
}) {
  const { slug } = await params;
  const { table } = await searchParams;

  const db = getDb();
  const cafe = db
    .prepare('SELECT * FROM cafes WHERE slug = ?')
    .get(slug) as Cafe | undefined;

  if (!cafe) {
    notFound();
  }

  const welcomeOffer =
    (db
      .prepare(
        "SELECT * FROM offers WHERE cafe_id = ? AND type = 'WELCOME' AND is_active = 1 ORDER BY id ASC LIMIT 1"
      )
      .get(cafe.id) as Offer | undefined) ||
    (db
      .prepare(
        'SELECT * FROM offers WHERE cafe_id = ? AND is_active = 1 ORDER BY id ASC LIMIT 1'
      )
      .get(cafe.id) as Offer | undefined);

  return (
    <CustomerQrClient
      cafe={{
        name: cafe.name,
        slug: cafe.slug,
        accentColor: cafe.accent_color,
        status: cafe.status,
        googleReviewUrl: cafe.google_review_url,
      }}
      welcomeOffer={
        welcomeOffer
          ? {
              title: welcomeOffer.title,
              discountPercent: welcomeOffer.discount_percent,
            }
          : null
      }
      tableNumber={table?.trim() || null}
    />
  );
}
