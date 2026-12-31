import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { generateOfferMessage } from '@/lib/gemini';
import type { Cafe, CampaignTriggerType, Offer } from '@/lib/types';

export async function POST(req: NextRequest) {
  const session = await requireRole('CAFE_OWNER');
  if (!session || !session.cafeId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const triggerType = (body.triggerType || 'BIRTHDAY') as CampaignTriggerType;
    const festivalName =
      typeof body.festivalName === 'string' ? body.festivalName.trim() : '';
    const customDiscount = body.discountPercent ? Number(body.discountPercent) : null;

    if (!['BIRTHDAY', 'WINBACK', 'FESTIVAL'].includes(triggerType)) {
      return NextResponse.json({ error: 'Invalid trigger type.' }, { status: 400 });
    }

    const db = getDb();
    const cafe = db
      .prepare('SELECT * FROM cafes WHERE id = ?')
      .get(session.cafeId) as Cafe | undefined;

    if (!cafe) {
      return NextResponse.json({ error: 'Cafe not found.' }, { status: 404 });
    }

    const offer =
      (db
        .prepare(
          'SELECT * FROM offers WHERE cafe_id = ? AND type = ? AND is_active = 1 ORDER BY id DESC LIMIT 1'
        )
        .get(cafe.id, triggerType) as Offer | undefined) ||
      (db
        .prepare(
          'SELECT * FROM offers WHERE cafe_id = ? AND is_active = 1 ORDER BY id DESC LIMIT 1'
        )
        .get(cafe.id) as Offer | undefined);

    const discountPercent =
      customDiscount && Number.isFinite(customDiscount)
        ? customDiscount
        : offer?.discount_percent || 15;

    const offerTitle =
      offer?.title ||
      (triggerType === 'BIRTHDAY'
        ? 'Birthday Treat'
        : triggerType === 'WINBACK'
        ? 'Miss You Special'
        : festivalName || 'Festive Celebration Offer');

    const result = await generateOfferMessage({
      cafeName: cafe.name,
      triggerType,
      offerTitle,
      discountPercent,
      toneNotes: offer?.tone_notes || undefined,
      festivalName,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error('[api/owner/campaigns/preview]', err);
    return NextResponse.json(
      { error: 'Failed to generate AI preview.' },
      { status: 500 }
    );
  }
}
