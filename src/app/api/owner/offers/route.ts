import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';
import type { OfferType } from '@/lib/types';

const ALLOWED_TYPES: OfferType[] = ['WELCOME', 'BIRTHDAY', 'FESTIVAL', 'WINBACK'];

export async function POST(req: NextRequest) {
  const session = await requireRole('CAFE_OWNER');
  if (!session || !session.cafeId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const discountPercent = Number(body.discountPercent);
    const type = body.type as OfferType;
    const toneNotes =
      typeof body.toneNotes === 'string' ? body.toneNotes.trim() : '';

    if (!title || title.length < 3) {
      return NextResponse.json(
        { error: 'Offer title must be at least 3 characters.' },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(discountPercent) ||
      discountPercent < 1 ||
      discountPercent > 100
    ) {
      return NextResponse.json(
        { error: 'Discount must be between 1% and 100%.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(type)) {
      return NextResponse.json({ error: 'Invalid offer type.' }, { status: 400 });
    }

    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO offers (cafe_id, title, discount_percent, type, tone_notes, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`
      )
      .run(
        session.cafeId,
        title,
        Math.round(discountPercent),
        type,
        toneNotes
      );

    const created = db
      .prepare('SELECT * FROM offers WHERE id = ?')
      .get(Number(info.lastInsertRowid));

    return NextResponse.json({ offer: created }, { status: 201 });
  } catch (err) {
    console.error('[api/owner/offers POST]', err);
    return NextResponse.json(
      { error: 'Failed to create offer.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await requireRole('CAFE_OWNER');
  if (!session || !session.cafeId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = Number(body.id);
    const isActive = body.isActive ? 1 : 0;

    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: 'Invalid offer ID.' }, { status: 400 });
    }

    const db = getDb();
    const result = db
      .prepare('UPDATE offers SET is_active = ? WHERE id = ? AND cafe_id = ?')
      .run(isActive, id, session.cafeId);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Offer not found.' }, { status: 404 });
    }

    const updated = db.prepare('SELECT * FROM offers WHERE id = ?').get(id);
    return NextResponse.json({ offer: updated });
  } catch (err) {
    console.error('[api/owner/offers PATCH]', err);
    return NextResponse.json(
      { error: 'Failed to update offer.' },
      { status: 500 }
    );
  }
}
