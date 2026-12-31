import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { requireRole } from '@/lib/auth';
import { getDb } from '@/lib/db';
import type { Cafe } from '@/lib/types';

export async function POST(req: NextRequest) {
  const session = await requireRole('CAFE_OWNER');
  if (!session || !session.cafeId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const startTable = Math.max(1, Math.floor(Number(body.startTable) || 1));
    const endTable = Math.max(startTable, Math.floor(Number(body.endTable) || startTable));

    if (endTable - startTable + 1 > 30) {
      return NextResponse.json(
        { error: 'Please generate up to 30 table stickers per batch.' },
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

    const origin =
      (typeof body.origin === 'string' && body.origin.startsWith('http')
        ? body.origin.replace(/\/+$/, '')
        : null) ||
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, '') ||
      req.nextUrl.origin;

    const stickers = [];
    for (let table = startTable; table <= endTable; table++) {
      const url = `${origin}/c/${cafe.slug}?table=${table}`;
      const dataUrl = await QRCode.toDataURL(url, {
        width: 320,
        margin: 1,
        color: {
          dark: '#18181b',
          light: '#ffffff',
        },
      });
      stickers.push({
        tableNumber: table,
        url,
        dataUrl,
      });
    }

    return NextResponse.json({
      cafeName: cafe.name,
      accentColor: cafe.accent_color,
      stickers,
    });
  } catch (err) {
    console.error('[api/owner/qr]', err);
    return NextResponse.json(
      { error: 'Failed to generate QR stickers.' },
      { status: 500 }
    );
  }
}
