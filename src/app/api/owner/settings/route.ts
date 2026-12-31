import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function PATCH(req: NextRequest) {
  const session = await requireRole('CAFE_OWNER');
  if (!session || !session.cafeId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawUrl =
      typeof body.googleReviewUrl === 'string'
        ? body.googleReviewUrl
        : typeof body.google_review_url === 'string'
        ? body.google_review_url
        : '';

    const trimmed = rawUrl.trim();
    let normalizedUrl: string | null = null;

    if (trimmed.length > 0) {
      if (!trimmed.startsWith('https://')) {
        return NextResponse.json(
          { error: 'Google review link must start with https://' },
          { status: 400 }
        );
      }
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'https:') {
          return NextResponse.json(
            { error: 'Google review link must use https://' },
            { status: 400 }
          );
        }
        normalizedUrl = trimmed;
      } catch {
        return NextResponse.json(
          { error: 'Please enter a valid https:// Google review link.' },
          { status: 400 }
        );
      }
    }

    const db = getDb();
    db.prepare('UPDATE cafes SET google_review_url = ? WHERE id = ?').run(
      normalizedUrl,
      session.cafeId
    );

    return NextResponse.json({
      ok: true,
      googleReviewUrl: normalizedUrl,
    });
  } catch (err) {
    console.error('[api/owner/settings PATCH]', err);
    return NextResponse.json(
      { error: 'Failed to save review shield settings.' },
      { status: 500 }
    );
  }
}
