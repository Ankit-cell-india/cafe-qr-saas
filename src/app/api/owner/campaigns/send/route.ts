import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { sendMessage } from '@/lib/messaging';
import type { Cafe, CampaignTriggerType, Customer } from '@/lib/types';
import { formatSqliteDate, getCurrentMonthStartSqlite } from '@/lib/utils';

export async function POST(req: NextRequest) {
  const session = await requireRole('CAFE_OWNER');
  if (!session || !session.cafeId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const triggerType = (body.triggerType || 'BIRTHDAY') as CampaignTriggerType;
    const messageBody =
      typeof body.messageBody === 'string' ? body.messageBody.trim() : '';
    const customerIds: number[] = Array.isArray(body.customerIds)
      ? body.customerIds.map(Number).filter((n: number) => Number.isInteger(n))
      : [];

    if (!['BIRTHDAY', 'WINBACK', 'FESTIVAL'].includes(triggerType)) {
      return NextResponse.json({ error: 'Invalid trigger type.' }, { status: 400 });
    }
    if (messageBody.length < 10) {
      return NextResponse.json(
        { error: 'Message body is too short.' },
        { status: 400 }
      );
    }
    if (customerIds.length === 0) {
      return NextResponse.json(
        { error: 'Select at least one customer to send to.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const cafe = db
      .prepare('SELECT * FROM cafes WHERE id = ?')
      .get(session.cafeId) as Cafe | undefined;

    if (!cafe) {
      return NextResponse.json({ error: 'Cafe not found.' }, { status: 404 });
    }

    if (cafe.status === 'paused') {
      return NextResponse.json(
        { error: 'Your cafe account is paused. Contact HQ to resume campaigns.' },
        { status: 403 }
      );
    }

    const placeholders = customerIds.map(() => '?').join(',');
    const recipients = db
      .prepare(
        `SELECT * FROM customers
         WHERE cafe_id = ?
           AND whatsapp_opt_in = 1
           AND opted_out = 0
           AND id IN (${placeholders})`
      )
      .all(cafe.id, ...customerIds) as Customer[];

    if (recipients.length === 0) {
      return NextResponse.json(
        { error: 'No eligible opted-in recipients matched your selection.' },
        { status: 400 }
      );
    }

    const monthStart = getCurrentMonthStartSqlite();
    const usedThisMonth = (
      db
        .prepare(
          'SELECT COUNT(*) as count FROM messages_log WHERE cafe_id = ? AND created_at >= ?'
        )
        .get(cafe.id, monthStart) as { count: number }
    ).count;

    const remainingBefore = cafe.monthly_msg_limit - usedThisMonth;
    if (recipients.length > remainingBefore) {
      return NextResponse.json(
        {
          error: `Monthly message limit exceeded. You have ${Math.max(
            0,
            remainingBefore
          )} messages remaining this month, but selected ${recipients.length} recipients.`,
        },
        { status: 400 }
      );
    }

    const insertLog = db.prepare(
      `INSERT INTO messages_log (
         cafe_id, customer_id, trigger_type, message_body, channel, status, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    const nowSqlite = formatSqliteDate(new Date());
    const dispatched = [];

    for (const customer of recipients) {
      const result = await sendMessage({
        toPhone: customer.phone,
        customerName: customer.name,
        body: messageBody,
        cafeName: cafe.name,
        triggerType,
      });

      insertLog.run(
        cafe.id,
        customer.id,
        triggerType,
        result.renderedBody,
        result.channel,
        result.status,
        nowSqlite
      );

      dispatched.push({
        customerId: customer.id,
        customerName: customer.name,
        status: result.status,
      });
    }

    return NextResponse.json({
      sentCount: dispatched.length,
      usedThisMonth: usedThisMonth + dispatched.length,
      monthlyLimit: cafe.monthly_msg_limit,
      remainingQuota: Math.max(
        0,
        cafe.monthly_msg_limit - (usedThisMonth + dispatched.length)
      ),
      dispatched,
    });
  } catch (err) {
    console.error('[api/owner/campaigns/send]', err);
    return NextResponse.json(
      { error: 'Failed to send campaign.' },
      { status: 500 }
    );
  }
}
