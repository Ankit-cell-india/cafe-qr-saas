import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';

interface ReviewAggregateRow {
  avg_rating: number | null;
  total_reviews: number;
  google_redirects: number;
  private_feedback_count: number;
}

export async function GET() {
  const session = await requireRole('CAFE_OWNER');
  if (!session || !session.cafeId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();

  const agg = db
    .prepare(
      `SELECT
         ROUND(AVG(rating), 1) as avg_rating,
         COUNT(*) as total_reviews,
         COALESCE(SUM(CASE WHEN routed_to = 'GOOGLE' THEN 1 ELSE 0 END), 0) as google_redirects,
         COALESCE(SUM(CASE WHEN routed_to = 'PRIVATE' THEN 1 ELSE 0 END), 0) as private_feedback_count
       FROM reviews
       WHERE cafe_id = ?`
    )
    .get(session.cafeId) as ReviewAggregateRow;

  const reviews = db
    .prepare(
      `SELECT
         r.id,
         r.cafe_id,
         r.customer_id,
         r.redemption_id,
         r.rating,
         r.feedback_text,
         r.routed_to,
         r.created_at,
         cu.name as customer_name,
         cu.phone as customer_phone
       FROM reviews r
       LEFT JOIN customers cu ON cu.id = r.customer_id
       WHERE r.cafe_id = ?
       ORDER BY r.created_at DESC, r.id DESC
       LIMIT 25`
    )
    .all(session.cafeId);

  const avgRating = agg.avg_rating ?? 0;
  const totalReviews = agg.total_reviews ?? 0;
  const googleRedirects = agg.google_redirects ?? 0;
  const privateFeedbackCount = agg.private_feedback_count ?? 0;

  return NextResponse.json({
    avgRating,
    totalReviews,
    googleRedirects,
    privateFeedbackCount,
    stats: {
      avgRating,
      totalReviews,
      googleRedirects,
      privateFeedbackCount,
    },
    reviews,
  });
}
