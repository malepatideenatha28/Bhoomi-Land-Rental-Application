-- Non-destructive migration: add real view_count tracking to land_listings
ALTER TABLE public.land_listings
  ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0;
