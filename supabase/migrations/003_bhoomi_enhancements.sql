-- ============================================================================
-- BHOOMI – Land Rental Application
-- Migration 003: Permissions, Demo Mode, Demo Listings (No Fake Users),
-- Rental Proposed Price, Agreement Enhancements, & Platform Settings
-- Non-destructive & safe to rerun in Supabase SQL Editor.
-- Keeps Row Level Security (RLS) enabled on every table.
-- ============================================================================

-- 1. SCHEMA & ROLE GRANTS (Fixes "permission denied for table ..." while keeping RLS enforced)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON public.land_listings TO anon;
GRANT SELECT ON public.land_media TO anon;
GRANT SELECT ON public.reviews TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO anon, authenticated, service_role;

-- 2. PLATFORM SETTINGS TABLE (Controls Demo Mode toggle & global config)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id TEXT PRIMARY KEY DEFAULT 'global',
  demo_mode_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

INSERT INTO public.platform_settings (id, demo_mode_enabled)
VALUES ('global', TRUE)
ON CONFLICT (id) DO NOTHING;

GRANT SELECT ON public.platform_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.platform_settings TO authenticated;
GRANT ALL PRIVILEGES ON public.platform_settings TO service_role;

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read platform settings" ON public.platform_settings;
CREATE POLICY "Anyone can read platform settings"
  ON public.platform_settings FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Only admins manage platform settings" ON public.platform_settings;
CREATE POLICY "Only admins manage platform settings"
  ON public.platform_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP TRIGGER IF EXISTS trg_platform_settings_updated_at ON public.platform_settings;
CREATE TRIGGER trg_platform_settings_updated_at
  BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. ADD DEMO SUPPORT WITHOUT FAKE USERS (owner_id nullable for is_demo = TRUE)
ALTER TABLE public.land_listings
  ALTER COLUMN owner_id DROP NOT NULL;

ALTER TABLE public.land_listings
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS demo_key TEXT;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'uq_land_listings_demo_key'
  ) THEN
    ALTER TABLE public.land_listings
      ADD CONSTRAINT uq_land_listings_demo_key UNIQUE (demo_key);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_land_listings_is_demo ON public.land_listings(is_demo);

ALTER TABLE public.land_media
  ALTER COLUMN owner_id DROP NOT NULL;

ALTER TABLE public.land_media
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS demo_key TEXT;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'uq_land_media_demo_key'
  ) THEN
    ALTER TABLE public.land_media
      ADD CONSTRAINT uq_land_media_demo_key UNIQUE (demo_key);
  END IF;
END $$;

-- 4. RENTAL REQUESTS: ADD PROPOSED_PRICE & DEMO SUPPORT
ALTER TABLE public.rental_requests
  ALTER COLUMN owner_id DROP NOT NULL;

ALTER TABLE public.rental_requests
  ADD COLUMN IF NOT EXISTS proposed_price NUMERIC(14, 2) CHECK (proposed_price >= 0),
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_rental_requests_is_demo ON public.rental_requests(is_demo);

-- 5. DIGITAL AGREEMENTS: ADD DURATION_TEXT & DEMO SUPPORT
ALTER TABLE public.digital_agreements
  ALTER COLUMN owner_id DROP NOT NULL;

ALTER TABLE public.digital_agreements
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS duration_text TEXT;

CREATE INDEX IF NOT EXISTS idx_digital_agreements_is_demo ON public.digital_agreements(is_demo);

-- 6. SAFE RLS FUNCTION & POLICY UPDATES FOR GENUINE + DEMO WORKFLOWS

CREATE OR REPLACE FUNCTION public.is_admin(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = uid AND role = 'admin'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO anon, authenticated, service_role;

-- 6.1 Land Listings: public published read + admins insert/manage demo listings (owner_id IS NULL AND is_demo = TRUE)
DROP POLICY IF EXISTS "Public reads published listings; owner or admin reads own/all" ON public.land_listings;
CREATE POLICY "Public reads published listings; owner or admin reads own/all"
  ON public.land_listings FOR SELECT
  USING (status = 'published' OR owner_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Authenticated owners insert own listings" ON public.land_listings;
CREATE POLICY "Authenticated owners insert own listings"
  ON public.land_listings FOR INSERT
  WITH CHECK (
    (auth.uid() = owner_id AND is_demo = FALSE)
    OR (public.is_admin() AND (owner_id = auth.uid() OR (is_demo = TRUE AND owner_id IS NULL)))
  );

DROP POLICY IF EXISTS "Owners update own listings or admin updates any" ON public.land_listings;
CREATE POLICY "Owners update own listings or admin updates any"
  ON public.land_listings FOR UPDATE
  USING (owner_id = auth.uid() OR public.is_admin())
  WITH CHECK (owner_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Owners delete own listings or admin deletes any" ON public.land_listings;
CREATE POLICY "Owners delete own listings or admin deletes any"
  ON public.land_listings FOR DELETE
  USING (owner_id = auth.uid() OR public.is_admin());

-- 6.2 Land Media: admins can also attach/delete media for demo listings
DROP POLICY IF EXISTS "Owners insert/delete own land media" ON public.land_media;
CREATE POLICY "Owners insert/delete own land media"
  ON public.land_media FOR ALL
  USING (owner_id = auth.uid() OR public.is_admin())
  WITH CHECK (owner_id = auth.uid() OR public.is_admin());

-- 6.3 Rental Requests: seekers can create & manage their own genuine or demo rental requests
DROP POLICY IF EXISTS "Seeker, owner, or admin reads rental requests" ON public.rental_requests;
CREATE POLICY "Seeker, owner, or admin reads rental requests"
  ON public.rental_requests FOR SELECT
  USING (seeker_id = auth.uid() OR owner_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Seekers create rental requests" ON public.rental_requests;
CREATE POLICY "Seekers create rental requests"
  ON public.rental_requests FOR INSERT
  WITH CHECK (seeker_id = auth.uid());

DROP POLICY IF EXISTS "Seeker, owner, or admin updates rental requests" ON public.rental_requests;
CREATE POLICY "Seeker, owner, or admin updates rental requests"
  ON public.rental_requests FOR UPDATE
  USING (seeker_id = auth.uid() OR owner_id = auth.uid() OR public.is_admin())
  WITH CHECK (seeker_id = auth.uid() OR owner_id = auth.uid() OR public.is_admin());

-- 6.4 Digital Agreements & Versions: parties (including seeker on demo agreements) or admin
DROP POLICY IF EXISTS "Parties or admin read digital agreements" ON public.digital_agreements;
CREATE POLICY "Parties or admin read digital agreements"
  ON public.digital_agreements FOR SELECT
  USING (owner_id = auth.uid() OR seeker_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Parties create/update digital agreements" ON public.digital_agreements;
CREATE POLICY "Parties create/update digital agreements"
  ON public.digital_agreements FOR ALL
  USING (owner_id = auth.uid() OR seeker_id = auth.uid() OR public.is_admin())
  WITH CHECK (owner_id = auth.uid() OR seeker_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Parties or admin read/write agreement versions" ON public.agreement_versions;
CREATE POLICY "Parties or admin read/write agreement versions"
  ON public.agreement_versions FOR ALL
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.digital_agreements a
      WHERE a.id = agreement_id AND (a.owner_id = auth.uid() OR a.seeker_id = auth.uid())
    )
  )
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.digital_agreements a
      WHERE a.id = agreement_id AND (a.owner_id = auth.uid() OR a.seeker_id = auth.uid())
    )
  );
