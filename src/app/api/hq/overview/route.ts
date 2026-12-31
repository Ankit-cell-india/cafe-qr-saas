import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getCurrentMonthStartSqlite } from '@/lib/utils';

export async function GET() {
  const session = await requireRole('SUPER_ADMIN');
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  const monthStart = getCurrentMonthStartSqlite();

  const totalCafes = (
    db.prepare('SELECT COUNT(*) as count FROM cafes').get() as { count: number }
  ).count;

  const totalCustomers = (
    db.prepare('SELECT COUNT(*) as count FROM customers').get() as { count: number }
  ).count;

  const totalMessagesSent = (
    db.prepare('SELECT COUNT(*) as count FROM messages_log').get() as {
      count: number;
    }
  ).count;

  const totalRedemptions = (
    db
      .prepare("SELECT COUNT(*) as count FROM redemptions WHERE status = 'REDEEMED'")
      .get() as { count: number }
  ).count;

  const cafes = db
    .prepare(
      `SELECT
         c.*,
         (SELECT email FROM users u WHERE u.cafe_id = c.id AND u.role = 'CAFE_OWNER' LIMIT 1) as owner_email,
         (SELECT COUNT(*) FROM customers cu WHERE cu.cafe_id = c.id) as customer_count,
         (SELECT COUNT(*) FROM messages_log m WHERE m.cafe_id = c.id AND m.created_at >= ?) as messages_this_month,
         (SELECT COUNT(*) FROM messages_log m WHERE m.cafe_id = c.id) as total_messages
       FROM cafes c
       ORDER BY c.created_at DESC, c.id DESC`
    )
    .all(monthStart);

  const recentMessages = db
    .prepare(
      `SELECT
         m.id, m.trigger_type, m.message_body, m.channel, m.status, m.created_at,
         c.name as cafe_name, c.slug as cafe_slug,
         cu.name as customer_name, cu.phone as customer_phone
       FROM messages_log m
       JOIN cafes c ON c.id = m.cafe_id
       JOIN customers cu ON cu.id = m.customer_id
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT 50`
    )
    .all();

  return NextResponse.json({
    kpis: {
      totalCafes,
      totalCustomers,
      totalMessagesSent,
      totalRedemptions,
    },
    cafes,
    recentMessages,
  });
}
