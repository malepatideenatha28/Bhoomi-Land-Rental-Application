-- ============================================================================
-- Bhoomi – Land Rental Application
-- Migration 005: Search, Availability, Borewell & Simplified Digital Agreements
-- Strictly non-destructive and safe to rerun (idempotent).
-- Existing tables, legacy columns, storage buckets, and user data are preserved.
-- ============================================================================

-- 1. Digital Agreements: add owner/seeker contact fields and simplify status to ('draft', 'created')
ALTER TABLE public.digital_agreements
  ADD COLUMN IF NOT EXISTS owner_contact TEXT,
  ADD COLUMN IF NOT EXISTS seeker_contact TEXT;

-- Drop any existing CHECK constraint on digital_agreements.status
DO $$
DECLARE
  con_rec RECORD;
BEGIN
  FOR con_rec IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'digital_agreements'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.digital_agreements DROP CONSTRAINT IF EXISTS %I', con_rec.conname);
  END LOOP;
END $$;

-- Migrate legacy acceptance statuses and pre-005 created documents
UPDATE public.digital_agreements
SET status = 'created'
WHERE status IN ('pending_acceptance', 'accepted', 'rejected')
   OR (status = 'draft' AND COALESCE(content_json->>'document_status', '') = 'created');

-- Enforce only 'draft' and 'created' going forward
ALTER TABLE public.digital_agreements
  ADD CONSTRAINT digital_agreements_status_check
  CHECK (status IN ('draft', 'created'));

ALTER TABLE public.digital_agreements
  ALTER COLUMN status SET DEFAULT 'created';

-- 2. Update agreement security trigger: work on INSERT & UPDATE and disable online acceptance flags
CREATE OR REPLACE FUNCTION public.enforce_digital_agreement_security()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.end_date < NEW.start_date THEN
    RAISE EXCEPTION 'Agreement end date cannot be earlier than start date.';
  END IF;

  -- Online electronic acceptance is retired; agreements are printed and signed offline
  NEW.owner_accepted := FALSE;
  NEW.owner_accepted_at := NULL;
  NEW.seeker_accepted := FALSE;
  NEW.seeker_accepted_at := NULL;

  IF TG_OP = 'UPDATE' AND current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    IF NEW.created_by IS DISTINCT FROM OLD.created_by
       OR NEW.agreement_code IS DISTINCT FROM OLD.agreement_code
       OR NEW.request_id IS DISTINCT FROM OLD.request_id
       OR NEW.listing_id IS DISTINCT FROM OLD.listing_id
       OR NEW.owner_id IS DISTINCT FROM OLD.owner_id
       OR NEW.seeker_id IS DISTINCT FROM OLD.seeker_id
       OR COALESCE(NEW.is_demo, FALSE) IS DISTINCT FROM COALESCE(OLD.is_demo, FALSE) THEN
      RAISE EXCEPTION 'Agreement identifiers and party links cannot be modified directly.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_enforce_digital_agreement_security ON public.digital_agreements;
CREATE TRIGGER trg_enforce_digital_agreement_security
  BEFORE INSERT OR UPDATE ON public.digital_agreements
  FOR EACH ROW EXECUTE FUNCTION public.enforce_digital_agreement_security();

GRANT EXECUTE ON FUNCTION public.enforce_digital_agreement_security() TO authenticated, service_role;

-- 3. Land Listings: add dedicated borewell_available column & backfill from existing text fields
ALTER TABLE public.land_listings
  ADD COLUMN IF NOT EXISTS borewell_available BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE public.land_listings
SET borewell_available = TRUE
WHERE borewell_available = FALSE
  AND (
    COALESCE(water_source, '') ~* '\m(bore\s*well|borewell|tube\s*well|tubewell)'
    OR COALESCE(additional_facilities, '') ~* '\m(bore\s*well|borewell|tube\s*well|tubewell)'
    OR COALESCE(description, '') ~* '\m(bore\s*well|borewell|tube\s*well|tubewell)'
  );

CREATE INDEX IF NOT EXISTS idx_land_listings_borewell
  ON public.land_listings (borewell_available);

CREATE INDEX IF NOT EXISTS idx_land_listings_status_type
  ON public.land_listings (status, land_type);

-- 4. Public SELECT RLS: allow viewing both 'published' (Available) and 'rented' (Rented) listings & media
DROP POLICY IF EXISTS "Public reads published listings; owner or admin reads own/all" ON public.land_listings;
CREATE POLICY "Public reads published listings; owner or admin reads own/all"
  ON public.land_listings FOR SELECT
  USING (status IN ('published', 'rented') OR owner_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Public reads media of published listings; owner/admin reads all" ON public.land_media;
CREATE POLICY "Public reads media of published listings; owner/admin reads all"
  ON public.land_media FOR SELECT
  USING (
    owner_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.land_listings l
      WHERE l.id = listing_id AND l.status IN ('published', 'rented')
    )
  );

-- 5. Confirm Row Level Security stays enabled on all core tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.land_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.land_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_request_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agreement_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
