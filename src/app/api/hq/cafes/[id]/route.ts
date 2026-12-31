import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';
import type { CafeStatus } from '@/lib/types';

const VALID_STATUSES: CafeStatus[] = ['trial', 'active', 'paused'];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireRole('SUPER_ADMIN');
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const cafeId = Number(id);
    if (!Number.isInteger(cafeId)) {
      return NextResponse.json({ error: 'Invalid cafe ID.' }, { status: 400 });
    }

    const body = await req.json();
    const db = getDb();

    const existing = db.prepare('SELECT * FROM cafes WHERE id = ?').get(cafeId);
    if (!existing) {
      return NextResponse.json({ error: 'Cafe not found.' }, { status: 404 });
    }

    if (body.status !== undefined) {
      if (!VALID_STATUSES.includes(body.status)) {
        return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
      }
      db.prepare('UPDATE cafes SET status = ? WHERE id = ?').run(
        body.status,
        cafeId
      );
    }

    if (body.monthlyMsgLimit !== undefined) {
      const limit = Math.floor(Number(body.monthlyMsgLimit));
      if (!Number.isFinite(limit) || limit < 0 || limit > 1000000) {
        return NextResponse.json(
          { error: 'Invalid monthly message limit.' },
          { status: 400 }
        );
      }
      db.prepare('UPDATE cafes SET monthly_msg_limit = ? WHERE id = ?').run(
        limit,
        cafeId
      );
    }

    const updated = db.prepare('SELECT * FROM cafes WHERE id = ?').get(cafeId);
    return NextResponse.json({ cafe: updated });
  } catch (err) {
    console.error('[api/hq/cafes PATCH]', err);
    return NextResponse.json(
      { error: 'Failed to update cafe.' },
      { status: 500 }
    );
  }
}
