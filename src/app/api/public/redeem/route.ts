import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { formatSqliteDate } from '@/lib/utils';

interface RedemptionJoinRow {
  id: number;
  code: string;
  status: 'ISSUED' | 'REDEEMED';
  redeemed_at: string | null;
  staff_pin: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    const pin = typeof body.pin === 'string' ? body.pin.trim() : '';

    if (!code || !pin) {
      return NextResponse.json(
        { error: 'Redemption code and 4-digit staff PIN are required.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const row = db
      .prepare(
        `SELECT r.id, r.code, r.status, r.redeemed_at, c.staff_pin
         FROM redemptions r
         JOIN cafes c ON c.id = r.cafe_id
         WHERE r.code = ?`
      )
      .get(code) as RedemptionJoinRow | undefined;

    if (!row) {
      return NextResponse.json(
        { error: 'Pass code not found.' },
        { status: 404 }
      );
    }

    if (row.status === 'REDEEMED') {
      return NextResponse.json(
        { error: 'This pass has already been redeemed.' },
        { status: 409 }
      );
    }

    if (row.staff_pin !== pin) {
      return NextResponse.json(
        { error: 'Incorrect staff PIN. Please try again.' },
        { status: 403 }
      );
    }

    const redeemedAt = formatSqliteDate(new Date());
    db.prepare(
      "UPDATE redemptions SET status = 'REDEEMED', redeemed_at = ? WHERE id = ?"
    ).run(redeemedAt, row.id);

    return NextResponse.json({
      ok: true,
      status: 'REDEEMED',
      redeemedAt,
    });
  } catch (err) {
    console.error('[api/public/redeem]', err);
    return NextResponse.json(
      { error: 'Could not redeem pass.' },
      { status: 500 }
    );
  }
}
