import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import type { Cafe, ReviewRoute } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cafeSlug =
      typeof body.cafeSlug === 'string' ? body.cafeSlug.trim() : '';
    const rating = Number(body.rating);
    const rawCustomerId =
      body.customerId !== undefined && body.customerId !== null
        ? Number(body.customerId)
        : null;
    const rawRedemptionId =
      body.redemptionId !== undefined && body.redemptionId !== null
        ? Number(body.redemptionId)
        : null;
    const feedbackText =
      typeof body.feedbackText === 'string' && body.feedbackText.trim()
        ? body.feedbackText.trim().slice(0, 1000)
        : null;

    if (!cafeSlug) {
      return NextResponse.json(
        { error: 'Cafe slug is required.' },
        { status: 400 }
      );
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be a whole number between 1 and 5.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const cafe = db
      .prepare('SELECT * FROM cafes WHERE slug = ?')
      .get(cafeSlug) as Cafe | undefined;

    if (!cafe) {
      return NextResponse.json({ error: 'Cafe not found.' }, { status: 404 });
    }

    // Tenant-safe validation of optional customer_id and redemption_id
    let validRedemptionId: number | null = null;
    let validCustomerId: number | null = null;

    if (rawRedemptionId && Number.isInteger(rawRedemptionId)) {
      const redemptionRow = db
        .prepare(
          'SELECT id, customer_id FROM redemptions WHERE id = ? AND cafe_id = ?'
        )
        .get(rawRedemptionId, cafe.id) as
        | { id: number; customer_id: number }
        | undefined;
      if (redemptionRow) {
        validRedemptionId = redemptionRow.id;
        validCustomerId = redemptionRow.customer_id;
      }
    }

    if (!validCustomerId && rawCustomerId && Number.isInteger(rawCustomerId)) {
      const customerRow = db
        .prepare('SELECT id FROM customers WHERE id = ? AND cafe_id = ?')
        .get(rawCustomerId, cafe.id) as { id: number } | undefined;
      if (customerRow) {
        validCustomerId = customerRow.id;
      }
    }

    const routedTo: ReviewRoute = rating >= 4 ? 'GOOGLE' : 'PRIVATE';

    // Keep submission idempotent per redemption pass if user retries
    const existingForRedemption = validRedemptionId
      ? (db
          .prepare(
            'SELECT id FROM reviews WHERE cafe_id = ? AND redemption_id = ? LIMIT 1'
          )
          .get(cafe.id, validRedemptionId) as { id: number } | undefined)
      : undefined;

    if (existingForRedemption) {
      db.prepare(
        `UPDATE reviews
         SET rating = ?, feedback_text = ?, routed_to = ?
         WHERE id = ?`
      ).run(rating, feedbackText, routedTo, existingForRedemption.id);
    } else {
      db.prepare(
        `INSERT INTO reviews (
           cafe_id, customer_id, redemption_id, rating, feedback_text, routed_to
         ) VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        cafe.id,
        validCustomerId,
        validRedemptionId,
        rating,
        feedbackText,
        routedTo
      );
    }

    return NextResponse.json({
      ok: true,
      routedTo,
      googleReviewUrl: cafe.google_review_url || null,
    });
  } catch (err) {
    console.error('[api/public/review]', err);
    return NextResponse.json(
      { error: 'Unable to save your rating right now.' },
      { status: 500 }
    );
  }
}
