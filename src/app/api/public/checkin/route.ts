import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import type { Cafe, Customer, Offer } from '@/lib/types';
import {
  formatSqliteDate,
  generateRedemptionCode,
  normalizeIndianPhone,
} from '@/lib/utils';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const rawPhone = typeof body.phone === 'string' ? body.phone : '';
    const dobDay = Number(body.dobDay);
    const dobMonth = Number(body.dobMonth);
    const dobYearRaw = body.dobYear ? Number(body.dobYear) : null;
    const whatsappOptIn = body.whatsappOptIn ? 1 : 0;
    const tableNumber =
      typeof body.tableNumber === 'string' && body.tableNumber.trim()
        ? body.tableNumber.trim().slice(0, 12)
        : null;

    if (!slug) {
      return NextResponse.json({ error: 'Cafe slug is required.' }, { status: 400 });
    }
    if (name.length < 2) {
      return NextResponse.json(
        { error: 'Please enter your name.' },
        { status: 400 }
      );
    }

    const phone = normalizeIndianPhone(rawPhone);
    if (!phone) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit Indian mobile number.' },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(dobDay) ||
      dobDay < 1 ||
      dobDay > 31 ||
      !Number.isInteger(dobMonth) ||
      dobMonth < 1 ||
      dobMonth > 12
    ) {
      return NextResponse.json(
        { error: 'Please select your birth day and month.' },
        { status: 400 }
      );
    }

    const dobYear =
      dobYearRaw &&
      Number.isInteger(dobYearRaw) &&
      dobYearRaw >= 1930 &&
      dobYearRaw <= new Date().getFullYear()
        ? dobYearRaw
        : null;

    const db = getDb();
    const cafe = db
      .prepare('SELECT * FROM cafes WHERE slug = ?')
      .get(slug) as Cafe | undefined;

    if (!cafe) {
      return NextResponse.json({ error: 'Cafe not found.' }, { status: 404 });
    }

    if (cafe.status === 'paused') {
      return NextResponse.json(
        { error: 'Instant offers are temporarily paused for this cafe.' },
        { status: 403 }
      );
    }

    const welcomeOffer =
      (db
        .prepare(
          "SELECT * FROM offers WHERE cafe_id = ? AND type = 'WELCOME' AND is_active = 1 ORDER BY id ASC LIMIT 1"
        )
        .get(cafe.id) as Offer | undefined) ||
      (db
        .prepare(
          'SELECT * FROM offers WHERE cafe_id = ? AND is_active = 1 ORDER BY id ASC LIMIT 1'
        )
        .get(cafe.id) as Offer | undefined);

    if (!welcomeOffer) {
      return NextResponse.json(
        { error: 'No active welcome offer is configured for this cafe yet.' },
        { status: 404 }
      );
    }

    const nowSqlite = formatSqliteDate(new Date());

    const result = db.transaction(() => {
      const existing = db
        .prepare('SELECT * FROM customers WHERE cafe_id = ? AND phone = ?')
        .get(cafe.id, phone) as Customer | undefined;

      let customerId: number;
      let visitCount: number;

      if (existing) {
        visitCount = existing.visit_count + 1;
        db.prepare(
          `UPDATE customers
           SET name = ?, dob_day = ?, dob_month = ?, dob_year = COALESCE(?, dob_year),
               visit_count = ?, last_visit_at = ?, whatsapp_opt_in = ?, opted_out = 0
           WHERE id = ?`
        ).run(
          name,
          dobDay,
          dobMonth,
          dobYear,
          visitCount,
          nowSqlite,
          whatsappOptIn,
          existing.id
        );
        customerId = existing.id;
      } else {
        visitCount = 1;
        const info = db
          .prepare(
            `INSERT INTO customers (
               cafe_id, name, phone, dob_day, dob_month, dob_year,
               visit_count, last_visit_at, whatsapp_opt_in, opted_out, created_at
             ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, 0, ?)`
          )
          .run(
            cafe.id,
            name,
            phone,
            dobDay,
            dobMonth,
            dobYear,
            nowSqlite,
            whatsappOptIn,
            nowSqlite
          );
        customerId = Number(info.lastInsertRowid);
      }

      let code = generateRedemptionCode(cafe.slug);
      let attempts = 0;
      while (
        db.prepare('SELECT 1 FROM redemptions WHERE code = ?').get(code) &&
        attempts < 10
      ) {
        code = generateRedemptionCode(cafe.slug);
        attempts += 1;
      }

      const redemptionInfo = db
        .prepare(
          `INSERT INTO redemptions (
             cafe_id, customer_id, offer_id, code, table_number, status, created_at
           ) VALUES (?, ?, ?, ?, ?, 'ISSUED', ?)`
        )
        .run(cafe.id, customerId, welcomeOffer.id, code, tableNumber, nowSqlite);

      return {
        customerId,
        redemptionId: Number(redemptionInfo.lastInsertRowid),
        code,
        visitCount,
      };
    })();

    const validDate = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    return NextResponse.json({
      pass: {
        customerId: result.customerId,
        redemptionId: result.redemptionId,
        code: result.code,
        discountPercent: welcomeOffer.discount_percent,
        offerTitle: welcomeOffer.title,
        visitCount: result.visitCount,
        customerName: name,
        tableNumber,
        validDate,
        cafeName: cafe.name,
        accentColor: cafe.accent_color,
        googleReviewUrl: cafe.google_review_url,
        status: 'ISSUED',
      },
    });
  } catch (err) {
    console.error('[api/public/checkin]', err);
    return NextResponse.json(
      { error: 'Could not unlock your pass. Please try again.' },
      { status: 500 }
    );
  }
}
