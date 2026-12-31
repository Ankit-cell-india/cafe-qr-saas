import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { slugify } from '@/lib/utils';

export async function POST(req: NextRequest) {
  const session = await requireRole('SUPER_ADMIN');
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const slug = slugify(typeof body.slug === 'string' && body.slug.trim() ? body.slug : name);
    const accentColor =
      typeof body.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.accentColor)
        ? body.accentColor
        : '#C26D2D';
    const staffPin =
      typeof body.staffPin === 'string' && /^\d{4}$/.test(body.staffPin.trim())
        ? body.staffPin.trim()
        : '1234';
    const monthlyMsgLimit = Math.max(
      10,
      Math.floor(Number(body.monthlyMsgLimit) || 500)
    );
    const googleReviewUrl =
      typeof body.googleReviewUrl === 'string' && body.googleReviewUrl.trim()
        ? body.googleReviewUrl.trim()
        : null;
    const ownerEmail =
      typeof body.ownerEmail === 'string'
        ? body.ownerEmail.trim().toLowerCase()
        : '';
    const ownerPassword =
      typeof body.ownerPassword === 'string' ? body.ownerPassword : '';

    if (name.length < 2) {
      return NextResponse.json(
        { error: 'Cafe name is required.' },
        { status: 400 }
      );
    }
    if (!slug) {
      return NextResponse.json(
        { error: 'Valid cafe slug is required.' },
        { status: 400 }
      );
    }
    if (!ownerEmail || !ownerEmail.includes('@')) {
      return NextResponse.json(
        { error: 'Valid owner email is required.' },
        { status: 400 }
      );
    }
    if (ownerPassword.length < 6) {
      return NextResponse.json(
        { error: 'Owner password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const db = getDb();
    if (db.prepare('SELECT 1 FROM cafes WHERE slug = ?').get(slug)) {
      return NextResponse.json(
        { error: `Slug "${slug}" is already taken.` },
        { status: 409 }
      );
    }
    if (db.prepare('SELECT 1 FROM users WHERE lower(email) = ?').get(ownerEmail)) {
      return NextResponse.json(
        { error: `Email "${ownerEmail}" is already registered.` },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(ownerPassword);

    const createdCafeId = db.transaction(() => {
      const cafeInfo = db
        .prepare(
          `INSERT INTO cafes (
             name, slug, accent_color, staff_pin, status, monthly_msg_limit, google_review_url
           ) VALUES (?, ?, ?, ?, 'active', ?, ?)`
        )
        .run(name, slug, accentColor, staffPin, monthlyMsgLimit, googleReviewUrl);

      const cafeId = Number(cafeInfo.lastInsertRowid);

      db.prepare(
        `INSERT INTO users (email, password_hash, role, cafe_id)
         VALUES (?, ?, 'CAFE_OWNER', ?)`
      ).run(ownerEmail, passwordHash, cafeId);

      db.prepare(
        `INSERT INTO offers (cafe_id, title, discount_percent, type, tone_notes, is_active)
         VALUES (?, '15% Off Your Welcome Visit', 15, 'WELCOME', 'Warm, casual neighbourhood cafe tone', 1)`
      ).run(cafeId);

      return cafeId;
    })();

    const created = db
      .prepare('SELECT * FROM cafes WHERE id = ?')
      .get(createdCafeId);

    return NextResponse.json({ cafe: created }, { status: 201 });
  } catch (err) {
    console.error('[api/hq/cafes POST]', err);
    return NextResponse.json(
      { error: 'Failed to create cafe tenant.' },
      { status: 500 }
    );
  }
}
