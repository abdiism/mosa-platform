-- MOSA Migration 002 — Product & Provider Style Photo Galleries (Max 4 Images per Listing)

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS photos_json JSONB NOT NULL DEFAULT '[]'::jsonb;
