import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

const globalForDb = globalThis as unknown as {
  __cafeLoyaltyDb?: Database.Database;
};

function initializeSchema(db: Database.Database): void {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS cafes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      accent_color TEXT NOT NULL DEFAULT '#C26D2D',
      staff_pin TEXT NOT NULL DEFAULT '1234',
      status TEXT NOT NULL DEFAULT 'trial' CHECK(status IN ('trial', 'active', 'paused')),
      monthly_msg_limit INTEGER NOT NULL DEFAULT 500,
      google_review_url TEXT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('SUPER_ADMIN', 'CAFE_OWNER')),
      cafe_id INTEGER NULL REFERENCES cafes(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cafe_id INTEGER NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      dob_day INTEGER NOT NULL,
      dob_month INTEGER NOT NULL,
      dob_year INTEGER NULL,
      visit_count INTEGER NOT NULL DEFAULT 1,
      last_visit_at TEXT NOT NULL DEFAULT (datetime('now')),
      whatsapp_opt_in INTEGER NOT NULL DEFAULT 1,
      opted_out INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(cafe_id, phone)
    );

    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cafe_id INTEGER NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      discount_percent INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('WELCOME', 'BIRTHDAY', 'FESTIVAL', 'WINBACK')),
      tone_notes TEXT DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS redemptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cafe_id INTEGER NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      offer_id INTEGER NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
      code TEXT NOT NULL UNIQUE,
      table_number TEXT NULL,
      status TEXT NOT NULL DEFAULT 'ISSUED' CHECK(status IN ('ISSUED', 'REDEEMED')),
      redeemed_at TEXT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS messages_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cafe_id INTEGER NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      trigger_type TEXT NOT NULL,
      message_body TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'WHATSAPP',
      status TEXT NOT NULL DEFAULT 'SIMULATED',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cafe_id INTEGER NOT NULL REFERENCES cafes(id) ON DELETE CASCADE,
      customer_id INTEGER NULL REFERENCES customers(id) ON DELETE SET NULL,
      redemption_id INTEGER NULL REFERENCES redemptions(id) ON DELETE SET NULL,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      feedback_text TEXT NULL,
      routed_to TEXT NOT NULL CHECK(routed_to IN ('GOOGLE', 'PRIVATE')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_users_cafe_id ON users(cafe_id);
    CREATE INDEX IF NOT EXISTS idx_customers_cafe_phone ON customers(cafe_id, phone);
    CREATE INDEX IF NOT EXISTS idx_customers_cafe_dob ON customers(cafe_id, dob_month, dob_day);
    CREATE INDEX IF NOT EXISTS idx_customers_cafe_last_visit ON customers(cafe_id, last_visit_at);
    CREATE INDEX IF NOT EXISTS idx_offers_cafe_type ON offers(cafe_id, type, is_active);
    CREATE INDEX IF NOT EXISTS idx_redemptions_cafe_status ON redemptions(cafe_id, status);
    CREATE INDEX IF NOT EXISTS idx_redemptions_code ON redemptions(code);
    CREATE INDEX IF NOT EXISTS idx_messages_log_cafe_created ON messages_log(cafe_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_reviews_cafe_created ON reviews(cafe_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_reviews_cafe_routed ON reviews(cafe_id, routed_to);
  `);
}

export function getDb(): Database.Database {
  if (!globalForDb.__cafeLoyaltyDb) {
    const dataDir = path.join(process.cwd(), 'data');
    fs.mkdirSync(dataDir, { recursive: true });
    const dbPath = path.join(dataDir, 'app.db');
    const db = new Database(dbPath);
    initializeSchema(db);
    globalForDb.__cafeLoyaltyDb = db;
  }
  return globalForDb.__cafeLoyaltyDb;
}
