import type { SqlDatabase } from './types.ts';

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('customer', 'seller', 'admin')),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK(preferred_language IN ('en', 'ru', 'fr', 'ar', 'zh', 'es')),
  campus_zone TEXT NOT NULL DEFAULT 'RUDN Campus',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  languages_json TEXT NOT NULL DEFAULT '["English"]',
  verified_seller INTEGER NOT NULL DEFAULT 0,
  credibility_score INTEGER NOT NULL DEFAULT 100 CHECK(credibility_score BETWEEN 0 AND 100),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  marketplace TEXT NOT NULL CHECK(marketplace IN ('beauty', 'food', 'shop', 'services', 'events', 'living')),
  category_group TEXT NOT NULL,
  subcategory TEXT NOT NULL,
  title TEXT NOT NULL,
  title_ru TEXT NOT NULL,
  summary TEXT NOT NULL,
  summary_ru TEXT NOT NULL,
  description TEXT NOT NULL,
  description_ru TEXT NOT NULL,
  price_rub INTEGER NOT NULL CHECK(price_rub >= 0),
  price_unit TEXT NOT NULL,
  action_mode TEXT NOT NULL CHECK(action_mode IN ('book', 'order', 'buy', 'rent', 'custom', 'hire', 'attend', 'connect')),
  location_hub TEXT NOT NULL CHECK(location_hub IN ('rudn', 'belyaevo', 'moscow')),
  location_zone TEXT NOT NULL,
  languages_json TEXT NOT NULL,
  communities_json TEXT NOT NULL,
  intentions_json TEXT NOT NULL,
  tags_json TEXT NOT NULL,
  featured INTEGER NOT NULL DEFAULT 0,
  launch_priority_category TEXT,
  photos_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'paused')),
  rating_avg REAL NOT NULL DEFAULT 0,
  rating_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  preferred_date TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  contact_channel TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'completed', 'cancelled', 'no_show', 'unfulfilled')),
  cancelled_by TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS credibility_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  booking_id TEXT REFERENCES bookings(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  delta INTEGER NOT NULL,
  score_before INTEGER NOT NULL,
  score_after INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_items (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, listing_id)
);

CREATE TABLE IF NOT EXISTS ad_slots (
  id TEXT PRIMARY KEY,
  slot_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  placement TEXT NOT NULL CHECK(placement IN ('rail_featured', 'rail_grid', 'rail_stack', 'marketplace_banner')),
  price_weekly_rub INTEGER NOT NULL CHECK(price_weekly_rub >= 0),
  status TEXT NOT NULL CHECK(status IN ('occupied', 'open')),
  advertiser_name TEXT,
  tagline TEXT,
  tagline_ru TEXT,
  badge_text TEXT,
  cta_url TEXT,
  icon_emoji TEXT,
  accent_hex TEXT,
  marketplace_scope TEXT NOT NULL DEFAULT 'all',
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS ad_inquiries (
  id TEXT PRIMARY KEY,
  slot_key TEXT NOT NULL,
  business_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  target_url TEXT NOT NULL,
  pitch TEXT NOT NULL,
  budget_tier TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'approved', 'rejected')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  actor_user_id TEXT,
  actor_role TEXT,
  ip_address TEXT,
  target_type TEXT,
  target_id TEXT,
  outcome TEXT NOT NULL,
  detail_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_listings_marketplace_status ON listings(marketplace, status);
CREATE INDEX IF NOT EXISTS idx_listings_seller_id ON listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_location_hub ON listings(location_hub);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_id ON bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_seller_id ON bookings(seller_id);
CREATE INDEX IF NOT EXISTS idx_credibility_events_user_id ON credibility_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_listing_id ON reviews(listing_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
`;

export function applySchema(db: SqlDatabase): void {
  db.exec(SCHEMA_SQL);

  // Idempotent migration for pre-existing local SQLite databases
  const usersSqlRow = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'")
    .get() as { sql?: string } | undefined;
  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  const needsUsersUpgrade =
    !userCols.some((c) => c.name === 'credibility_score') ||
    !userCols.some((c) => c.name === 'bio') ||
    !userCols.some((c) => c.name === 'avatar_url') ||
    !(usersSqlRow?.sql ?? '').includes("'es'");

  if (needsUsersUpgrade) {
    const hasCred = userCols.some((c) => c.name === 'credibility_score');
    const hasBio = userCols.some((c) => c.name === 'bio');
    const hasAvatar = userCols.some((c) => c.name === 'avatar_url');
    const hasLangs = userCols.some((c) => c.name === 'languages_json');

    db.exec(`
      PRAGMA foreign_keys = OFF;
      BEGIN IMMEDIATE;
      CREATE TABLE users_v2 (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('customer', 'seller', 'admin')),
        preferred_language TEXT NOT NULL DEFAULT 'en' CHECK(preferred_language IN ('en', 'ru', 'fr', 'ar', 'zh', 'es')),
        campus_zone TEXT NOT NULL DEFAULT 'RUDN Campus',
        bio TEXT NOT NULL DEFAULT '',
        avatar_url TEXT,
        languages_json TEXT NOT NULL DEFAULT '["English"]',
        verified_seller INTEGER NOT NULL DEFAULT 0,
        credibility_score INTEGER NOT NULL DEFAULT 100 CHECK(credibility_score BETWEEN 0 AND 100),
        created_at TEXT NOT NULL
      );
      INSERT INTO users_v2 (
        id, name, email, password_hash, role, preferred_language,
        campus_zone, bio, avatar_url, languages_json, verified_seller, credibility_score, created_at
      )
      SELECT
        id, name, email, password_hash, role, preferred_language,
        campus_zone,
        ${hasBio ? 'bio' : "''"},
        ${hasAvatar ? 'avatar_url' : 'NULL'},
        ${hasLangs ? 'languages_json' : '\'["English"]\''},
        verified_seller,
        ${hasCred ? 'credibility_score' : '100'},
        created_at
      FROM users;
      DROP TABLE users;
      ALTER TABLE users_v2 RENAME TO users;
      COMMIT;
      PRAGMA foreign_keys = ON;
    `);
  }

  const listingCols = db.prepare('PRAGMA table_info(listings)').all() as Array<{ name: string }>;
  if (!listingCols.some((c) => c.name === 'photos_json')) {
    db.exec("ALTER TABLE listings ADD COLUMN photos_json TEXT NOT NULL DEFAULT '[]';");
  }

  const bookingCols = db.prepare('PRAGMA table_info(bookings)').all() as Array<{ name: string }>;
  if (!bookingCols.some((c) => c.name === 'cancelled_by')) {
    // Rebuild bookings table cleanly so the expanded status CHECK constraint applies
    db.exec(`
      PRAGMA foreign_keys = OFF;
      BEGIN IMMEDIATE;
      CREATE TABLE bookings_v2 (
        id TEXT PRIMARY KEY,
        listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
        customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        preferred_date TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        contact_channel TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'completed', 'cancelled', 'no_show', 'unfulfilled')),
        cancelled_by TEXT,
        created_at TEXT NOT NULL
      );
      INSERT INTO bookings_v2 (id, listing_id, customer_id, seller_id, preferred_date, notes, contact_channel, status, cancelled_by, created_at)
      SELECT id, listing_id, customer_id, seller_id, preferred_date, notes, contact_channel, status, NULL, created_at FROM bookings;
      DROP TABLE bookings;
      ALTER TABLE bookings_v2 RENAME TO bookings;
      CREATE INDEX IF NOT EXISTS idx_bookings_customer_id ON bookings(customer_id);
      CREATE INDEX IF NOT EXISTS idx_bookings_seller_id ON bookings(seller_id);
      COMMIT;
      PRAGMA foreign_keys = ON;
    `);
  }
}
