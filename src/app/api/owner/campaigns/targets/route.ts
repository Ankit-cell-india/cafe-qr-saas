import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';
import type { Cafe, CampaignTriggerType, Customer, Offer } from '@/lib/types';
import {
  daysSince,
  getCurrentMonthStartSqlite,
  getUpcomingBirthdayInfo,
} from '@/lib/utils';

const VALID_TRIGGERS: CampaignTriggerType[] = ['BIRTHDAY', 'WINBACK', 'FESTIVAL'];

export async function GET(req: NextRequest) {
  const session = await requireRole('CAFE_OWNER');
  if (!session || !session.cafeId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawType = (req.nextUrl.searchParams.get('type') || 'BIRTHDAY').toUpperCase();
  const triggerType: CampaignTriggerType = VALID_TRIGGERS.includes(
    rawType as CampaignTriggerType
  )
    ? (rawType as CampaignTriggerType)
    : 'BIRTHDAY';

  const db = getDb();
  const cafe = db
    .prepare('SELECT * FROM cafes WHERE id = ?')
    .get(session.cafeId) as Cafe | undefined;

  if (!cafe) {
    return NextResponse.json({ error: 'Cafe not found.' }, { status: 404 });
  }

  const optedInCustomers = db
    .prepare(
      `SELECT * FROM customers
       WHERE cafe_id = ? AND whatsapp_opt_in = 1 AND opted_out = 0
       ORDER BY last_visit_at DESC`
    )
    .all(cafe.id) as Customer[];

  const targets = optedInCustomers
    .map((c) => {
      const daysAgo = daysSince(c.last_visit_at);
      const bday = getUpcomingBirthdayInfo(c.dob_day, c.dob_month, 3);
      return {
        ...c,
        days_since_last_visit: daysAgo,
        days_until_birthday: bday.daysUntil,
        is_upcoming_birthday: bday.isMatch,
      };
    })
    .filter((c) => {
      if (triggerType === 'BIRTHDAY') return c.is_upcoming_birthday;
      if (triggerType === 'WINBACK') return c.days_since_last_visit >= 30;
      return true;
    })
    .sort((a, b) => {
      if (triggerType === 'BIRTHDAY') {
        return a.days_until_birthday - b.days_until_birthday;
      }
      if (triggerType === 'WINBACK') {
        return b.days_since_last_visit - a.days_since_last_visit;
      }
      return b.visit_count - a.visit_count;
    });

  const matchingOffer =
    (db
      .prepare(
        'SELECT * FROM offers WHERE cafe_id = ? AND type = ? AND is_active = 1 ORDER BY id DESC LIMIT 1'
      )
      .get(cafe.id, triggerType) as Offer | undefined) ||
    (db
      .prepare(
        'SELECT * FROM offers WHERE cafe_id = ? AND is_active = 1 ORDER BY id DESC LIMIT 1'
      )
      .get(cafe.id) as Offer | undefined) ||
    null;

  const monthStart = getCurrentMonthStartSqlite();
  const usedThisMonth = (
    db
      .prepare(
        'SELECT COUNT(*) as count FROM messages_log WHERE cafe_id = ? AND created_at >= ?'
      )
      .get(cafe.id, monthStart) as { count: number }
  ).count;

  return NextResponse.json({
    triggerType,
    targets,
    matchingOffer,
    quota: {
      usedThisMonth,
      monthlyLimit: cafe.monthly_msg_limit,
      remaining: Math.max(0, cafe.monthly_msg_limit - usedThisMonth),
    },
  });
}
