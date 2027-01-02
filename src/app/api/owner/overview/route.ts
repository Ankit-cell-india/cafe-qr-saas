import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';
import type { Cafe, Customer, Offer } from '@/lib/types';
import { daysSince, getCurrentMonthStartSqlite } from '@/lib/utils';

export async function GET() {
  const session = await requireRole('CAFE_OWNER');
  if (!session || !session.cafeId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  const cafeRow = db
    .prepare('SELECT * FROM cafes WHERE id = ?')
    .get(session.cafeId) as Cafe | undefined;

  if (!cafeRow) {
    return NextResponse.json({ error: 'Cafe not found' }, { status: 404 });
  }

  const cafe: Cafe = {
    ...cafeRow,
    accent_color: cafeRow.accent_color?.trim() || '#b45309',
  };

  const monthStart = getCurrentMonthStartSqlite();

  const totalCustomers = (
    db
      .prepare('SELECT COUNT(*) as count FROM customers WHERE cafe_id = ?')
      .get(cafe.id) as { count: number }
  ).count;

  const offersRedeemed = (
    db
      .prepare(
        "SELECT COUNT(*) as count FROM redemptions WHERE cafe_id = ? AND status = 'REDEEMED'"
      )
      .get(cafe.id) as { count: number }
  ).count;

  const messagesSentThisMonth = (
    db
      .prepare(
        'SELECT COUNT(*) as count FROM messages_log WHERE cafe_id = ? AND created_at >= ?'
      )
      .get(cafe.id, monthStart) as { count: number }
  ).count;

  const repeatVisitors = (
    db
      .prepare(
        'SELECT COUNT(*) as count FROM customers WHERE cafe_id = ? AND visit_count > 1'
      )
      .get(cafe.id) as { count: number }
  ).count;

  const customersRaw = db
    .prepare(
      'SELECT * FROM customers WHERE cafe_id = ? ORDER BY last_visit_at DESC'
    )
    .all(cafe.id) as Customer[];

  const customers = customersRaw.map((c) => ({
    ...c,
    days_since_last_visit: daysSince(c.last_visit_at),
  }));

  const offers = db
    .prepare('SELECT * FROM offers WHERE cafe_id = ? ORDER BY created_at DESC, id DESC')
    .all(cafe.id) as Offer[];

  const recentMessages = db
    .prepare(
      `SELECT m.id, m.trigger_type, m.message_body, m.channel, m.status, m.created_at,
              cu.name as customer_name, cu.phone as customer_phone
       FROM messages_log m
       JOIN customers cu ON cu.id = m.customer_id
       WHERE m.cafe_id = ?
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT 20`
    )
    .all(cafe.id);

  return NextResponse.json({
    cafe,
    kpis: {
      totalCustomers,
      offersRedeemed,
      messagesSentThisMonth,
      monthlyMsgLimit: cafe.monthly_msg_limit,
      repeatVisitors,
    },
    customers,
    offers,
    recentMessages,
  });
}
