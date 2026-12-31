-- MOSA Multicultural Marketplace — Initial Supabase PostgreSQL Schema
-- Mirrors backend/src/db/schema.ts with native Postgres types, constraints, indexes, and RLS.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Core Accounts & Profiles (includes buyer/seller 0-100 Credibility Score)
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer', 'seller', 'admin')),
  preferred_language TEXT NOT NULL DEFAULT 'en'
    CHECK (preferred_language IN ('en', 'ru', 'fr', 'ar', 'zh', 'es')),
  campus_zone TEXT NOT NULL DEFAULT 'RUDN Campus',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  languages_json JSONB NOT NULL DEFAULT '["English"]'::jsonb,
  verified_seller BOOLEAN NOT NULL DEFAULT FALSE,
  credibility_score INTEGER NOT NULL DEFAULT 100
    CHECK (credibility_score BETWEEN 0 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Authenticated Server-Side Sessions (SHA-256 token_hash only)
CREATE TABLE IF NOT EXISTS public.sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Marketplace Listings (6 marketplaces, 240+ subcategories, 16 communities, 10 intentions)
CREATE TABLE IF NOT EXISTS public.listings (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  seller_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  marketplace TEXT NOT NULL
    CHECK (marketplace IN ('beauty', 'food', 'shop', 'services', 'events', 'living')),
  category_group TEXT NOT NULL,
  subcategory TEXT NOT NULL,
  title TEXT NOT NULL,
  title_ru TEXT NOT NULL,
  summary TEXT NOT NULL,
  summary_ru TEXT NOT NULL,
  description TEXT NOT NULL,
  description_ru TEXT NOT NULL,
  price_rub INTEGER NOT NULL CHECK (price_rub >= 0),
  price_unit TEXT NOT NULL,
  action_mode TEXT NOT NULL
    CHECK (action_mode IN ('book', 'order', 'buy', 'rent', 'custom', 'hire', 'attend', 'connect')),
  location_hub TEXT NOT NULL CHECK (location_hub IN ('rudn', 'belyaevo', 'moscow')),
  location_zone TEXT NOT NULL,
  languages_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  communities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  intentions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  launch_priority_category TEXT,
  photos_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'paused')),
  rating_avg DOUBLE PRECISION NOT NULL DEFAULT 0,
  rating_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Order & Appointment Requests
CREATE TABLE IF NOT EXISTS public.bookings (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  preferred_date TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  contact_channel TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'completed', 'cancelled', 'no_show', 'unfulfilled')),
  cancelled_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Atomic Credibility Audit Ledger (0-100 Score History)
CREATE TABLE IF NOT EXISTS public.credibility_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  booking_id TEXT REFERENCES public.bookings(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  delta INTEGER NOT NULL,
  score_before INTEGER NOT NULL,
  score_after INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Listing Reviews
CREATE TABLE IF NOT EXISTS public.reviews (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Saved Bookmarks (My List)
CREATE TABLE IF NOT EXISTS public.saved_items (
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  listing_id TEXT NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, listing_id)
);

-- 8. Campus Sponsor Placements (adblock-safe partner rail & featured banners)
CREATE TABLE IF NOT EXISTS public.ad_slots (
  id TEXT PRIMARY KEY,
  slot_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  placement TEXT NOT NULL
    CHECK (placement IN ('rail_featured', 'rail_grid', 'rail_stack', 'marketplace_banner')),
  price_weekly_rub INTEGER NOT NULL CHECK (price_weekly_rub >= 0),
  status TEXT NOT NULL CHECK (status IN ('occupied', 'open')),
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

-- 9. Sponsor Inquiry Submissions
CREATE TABLE IF NOT EXISTS public.ad_inquiries (
  id TEXT PRIMARY KEY,
  slot_key TEXT NOT NULL,
  business_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  target_url TEXT NOT NULL,
  pitch TEXT NOT NULL,
  budget_tier TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Security & Moderation Audit Log
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  actor_user_id TEXT,
  actor_role TEXT,
  ip_address TEXT,
  target_type TEXT,
  target_id TEXT,
  outcome TEXT NOT NULL,
  detail_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON public.sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON public.sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_listings_marketplace_status ON public.listings(marketplace, status);
CREATE INDEX IF NOT EXISTS idx_listings_seller_id ON public.listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_location_hub ON public.listings(location_hub);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_id ON public.bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_seller_id ON public.bookings(seller_id);
CREATE INDEX IF NOT EXISTS idx_credibility_events_user_id ON public.credibility_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_listing_id ON public.reviews(listing_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- Enable Row Level Security across all tables (backend uses service_role key; anon gets strict public read only)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credibility_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read-only catalog policies (approved listings, public reviews, active partner slots)
CREATE POLICY "Public can read approved listings"
  ON public.listings FOR SELECT
  USING (status = 'approved');

CREATE POLICY "Public can read reviews for approved listings"
  ON public.reviews FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id AND l.status = 'approved'
    )
  );

CREATE POLICY "Public can read partner placements"
  ON public.ad_slots FOR SELECT
  USING (TRUE);
