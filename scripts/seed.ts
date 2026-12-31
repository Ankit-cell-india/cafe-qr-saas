import { getDb } from '../src/lib/db';
import { hashPassword } from '../src/lib/auth';
import { formatSqliteDate } from '../src/lib/utils';

function daysAgoDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return formatSqliteDate(d);
}

function futureDob(daysFromToday: number): { day: number; month: number } {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return { day: d.getDate(), month: d.getMonth() + 1 };
}

async function seed() {
  const db = getDb();
  console.log('Seeding Cafe Loyalty MVP database...');

  const adminHash = await hashPassword('admin123');
  const ownerHash = await hashPassword('owner123');

  // 1. Super Admin
  db.prepare(
    `INSERT OR IGNORE INTO users (email, password_hash, role, cafe_id)
     VALUES (?, ?, 'SUPER_ADMIN', NULL)`
  ).run('admin@hq.local', adminHash);

  // 2. Sample Cafe: Chai Craft Cafe
  db.prepare(
    `INSERT OR IGNORE INTO cafes (
       name, slug, accent_color, staff_pin, status, monthly_msg_limit, google_review_url
     ) VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'Chai Craft Cafe',
    'chai-craft',
    '#C26D2D',
    '1234',
    'active',
    500,
    'https://g.page/r/chai-craft-cafe/review'
  );

  const cafe = db
    .prepare('SELECT id FROM cafes WHERE slug = ?')
    .get('chai-craft') as { id: number };

  // 3. Cafe Owner login
  db.prepare(
    `INSERT OR IGNORE INTO users (email, password_hash, role, cafe_id)
     VALUES (?, ?, 'CAFE_OWNER', ?)`
  ).run('owner@chaicraft.local', ownerHash, cafe.id);

  // 4. Default 3 Offers (only insert if cafe currently has none)
  const existingOfferCount = (
    db
      .prepare('SELECT COUNT(*) as count FROM offers WHERE cafe_id = ?')
      .get(cafe.id) as { count: number }
  ).count;

  if (existingOfferCount === 0) {
    const insertOffer = db.prepare(
      `INSERT INTO offers (cafe_id, title, discount_percent, type, tone_notes, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`
    );

    insertOffer.run(
      cafe.id,
      '15% Off Your Table Order',
      15,
      'WELCOME',
      'Warm, inviting neighbourhood chai bar vibe'
    );
    insertOffer.run(
      cafe.id,
      'Birthday Treat: 20% Off',
      20,
      'BIRTHDAY',
      'Celebratory, friendly, invite them with friends'
    );
    insertOffer.run(
      cafe.id,
      'Miss You! 15% Off Your Next Cup',
      15,
      'WINBACK',
      'Casual, nostalgic, mention freshly brewed masala chai and bun maska'
    );
  }

  // 5. 8 Realistic Indian Customers (2 birthdays in next 2 days, 3 win-back 35-50 days ago)
  const bdayTomorrow = futureDob(1);
  const bdayInTwoDays = futureDob(2);

  const customersSeed = [
    {
      name: 'Aarav Sharma',
      phone: '9876543210',
      dob_day: bdayTomorrow.day,
      dob_month: bdayTomorrow.month,
      dob_year: 1996,
      visit_count: 3,
      last_visit_at: daysAgoDate(5),
      whatsapp_opt_in: 1,
    },
    {
      name: 'Ananya Iyer',
      phone: '9820112233',
      dob_day: bdayInTwoDays.day,
      dob_month: bdayInTwoDays.month,
      dob_year: 1998,
      visit_count: 2,
      last_visit_at: daysAgoDate(12),
      whatsapp_opt_in: 1,
    },
    {
      name: 'Rohan Kulkarni',
      phone: '9811223344',
      dob_day: 14,
      dob_month: 8,
      dob_year: 1994,
      visit_count: 4,
      last_visit_at: daysAgoDate(37),
      whatsapp_opt_in: 1,
    },
    {
      name: 'Priya Nair',
      phone: '9845001122',
      dob_day: 22,
      dob_month: 11,
      dob_year: 1997,
      visit_count: 2,
      last_visit_at: daysAgoDate(43),
      whatsapp_opt_in: 1,
    },
    {
      name: 'Kabir Mehta',
      phone: '9833445566',
      dob_day: 9,
      dob_month: 3,
      dob_year: 1992,
      visit_count: 1,
      last_visit_at: daysAgoDate(49),
      whatsapp_opt_in: 1,
    },
    {
      name: 'Meera Joshi',
      phone: '9890123456',
      dob_day: 18,
      dob_month: 6,
      dob_year: 1995,
      visit_count: 5,
      last_visit_at: daysAgoDate(1),
      whatsapp_opt_in: 1,
    },
    {
      name: 'Vikram Singhania',
      phone: '9867890123',
      dob_day: 4,
      dob_month: 10,
      dob_year: 1991,
      visit_count: 2,
      last_visit_at: daysAgoDate(3),
      whatsapp_opt_in: 1,
    },
    {
      name: 'Diya Chatterjee',
      phone: '9871234567',
      dob_day: 27,
      dob_month: 5,
      dob_year: 1999,
      visit_count: 1,
      last_visit_at: daysAgoDate(8),
      whatsapp_opt_in: 1,
    },
  ];

  const insertCustomer = db.prepare(
    `INSERT OR IGNORE INTO customers (
       cafe_id, name, phone, dob_day, dob_month, dob_year,
       visit_count, last_visit_at, whatsapp_opt_in, opted_out, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
  );

  for (const c of customersSeed) {
    insertCustomer.run(
      cafe.id,
      c.name,
      c.phone,
      c.dob_day,
      c.dob_month,
      c.dob_year,
      c.visit_count,
      c.last_visit_at,
      c.whatsapp_opt_in,
      c.last_visit_at
    );
  }

  // 6. Seed 2 sample redemptions + 2 sample messages_log rows if empty
  const redemptionCount = (
    db
      .prepare('SELECT COUNT(*) as count FROM redemptions WHERE cafe_id = ?')
      .get(cafe.id) as { count: number }
  ).count;

  if (redemptionCount === 0) {
    const welcomeOffer = db
      .prepare("SELECT id FROM offers WHERE cafe_id = ? AND type = 'WELCOME' LIMIT 1")
      .get(cafe.id) as { id: number } | undefined;

    const meera = db
      .prepare('SELECT id FROM customers WHERE cafe_id = ? AND phone = ?')
      .get(cafe.id, '9890123456') as { id: number } | undefined;

    const vikram = db
      .prepare('SELECT id FROM customers WHERE cafe_id = ? AND phone = ?')
      .get(cafe.id, '9867890123') as { id: number } | undefined;

    if (welcomeOffer && meera && vikram) {
      db.prepare(
        `INSERT OR IGNORE INTO redemptions
         (cafe_id, customer_id, offer_id, code, table_number, status, redeemed_at, created_at)
         VALUES (?, ?, ?, 'CHAI-72K4', '2', 'REDEEMED', ?, ?)`
      ).run(cafe.id, meera.id, welcomeOffer.id, daysAgoDate(1), daysAgoDate(1));

      db.prepare(
        `INSERT OR IGNORE INTO redemptions
         (cafe_id, customer_id, offer_id, code, table_number, status, redeemed_at, created_at)
         VALUES (?, ?, ?, 'CHAI-91M8', '4', 'REDEEMED', ?, ?)`
      ).run(cafe.id, vikram.id, welcomeOffer.id, daysAgoDate(3), daysAgoDate(3));
    }
  }

  const msgCount = (
    db
      .prepare('SELECT COUNT(*) as count FROM messages_log WHERE cafe_id = ?')
      .get(cafe.id) as { count: number }
  ).count;

  if (msgCount === 0) {
    const meera = db
      .prepare('SELECT id FROM customers WHERE cafe_id = ? AND phone = ?')
      .get(cafe.id, '9890123456') as { id: number } | undefined;
    const vikram = db
      .prepare('SELECT id FROM customers WHERE cafe_id = ? AND phone = ?')
      .get(cafe.id, '9867890123') as { id: number } | undefined;

    if (meera && vikram) {
      db.prepare(
        `INSERT INTO messages_log
         (cafe_id, customer_id, trigger_type, message_body, channel, status, created_at)
         VALUES (?, ?, 'FESTIVAL', ?, 'WHATSAPP', 'SIMULATED', ?)`
      ).run(
        cafe.id,
        meera.id,
        'Hey Meera! Warm festive wishes from all of us at Chai Craft Cafe. Drop in with friends for 15% off your favourite brews & bites this week!',
        daysAgoDate(2)
      );

      db.prepare(
        `INSERT INTO messages_log
         (cafe_id, customer_id, trigger_type, message_body, channel, status, created_at)
         VALUES (?, ?, 'WINBACK', ?, 'WHATSAPP', 'SIMULATED', ?)`
      ).run(
        cafe.id,
        vikram.id,
        'Hey Vikram! Your favourite corner at Chai Craft Cafe misses you. Swing by for a fresh kullad chai and enjoy 15% off at the counter.',
        daysAgoDate(4)
      );
    }
  }

  console.log('\nSeed complete! Demo accounts ready:');
  console.log('  Founder HQ  -> admin@hq.local / admin123');
  console.log('  Cafe Owner  -> owner@chaicraft.local / owner123');
  console.log('  Customer QR -> /c/chai-craft?table=3 (Staff PIN: 1234)\n');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
