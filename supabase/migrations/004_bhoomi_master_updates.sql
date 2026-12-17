-- ============================================================================
-- BHOOMI – Land Rental Application
-- Migration 004: Unified Accounts, Standalone Digital Agreements,
-- Protected-Field Triggers, & Rental Status Transition Enforcement
-- Non-destructive & safe to rerun in Supabase SQL Editor.
-- Prerequisite: Run 001_bhoomi_schema.sql and 003_bhoomi_enhancements.sql first.
-- Keeps Row Level Security (RLS) enabled on every table.
-- ============================================================================

-- ============================================================================
-- 1. UNIFIED ACCOUNTS (Same user acts as both landowner and land seeker)
--    Keeps legacy 'land_owner' and 'land_seeker' values valid for existing rows.
-- ============================================================================

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'bhoomi_user_role' AND typnamespace = 'public'::regnamespace) THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_enum
      WHERE enumtypid = 'public.bhoomi_user_role'::regtype
        AND enumlabel = 'user'
    ) THEN
      ALTER TYPE public.bhoomi_user_role ADD VALUE 'user';
    END IF;
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
DECLARE
  c RECORD;
BEGIN
  FOR c IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('user', 'land_owner', 'land_seeker', 'admin'));

ALTER TABLE public.profiles
  ALTER COLUMN role SET DEFAULT 'user';

-- Update signup trigger: default to unified 'user' role, never allow 'admin' escalation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  requested_role TEXT;
  requested_lang TEXT;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'user');
  IF requested_role NOT IN ('user', 'land_owner', 'land_seeker') THEN
    requested_role := 'user';
  END IF;

  requested_lang := COALESCE(NEW.raw_user_meta_data->>'preferred_language', 'en');
  IF requested_lang NOT IN ('en','te','hi','ta','kn','ml','mr','gu','bn','ur') THEN
    requested_lang := 'en';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, phone, preferred_language, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    requested_lang,
    requested_role
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = CASE WHEN public.profiles.full_name = '' THEN EXCLUDED.full_name ELSE public.profiles.full_name END,
    phone = CASE WHEN public.profiles.phone = '' THEN EXCLUDED.phone ELSE public.profiles.phone END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND role IN ('user', 'land_owner', 'land_seeker'));

DROP POLICY IF EXISTS "Users update own profile without escalating role" ON public.profiles;
CREATE POLICY "Users update own profile without escalating role"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
      AND is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = auth.uid())
    )
  );

-- ============================================================================
-- 2. STANDALONE DIGITAL AGREEMENTS (Create anytime without an accepted request)
-- ============================================================================

ALTER TABLE public.digital_agreements
  ALTER COLUMN request_id DROP NOT NULL,
  ALTER COLUMN listing_id DROP NOT NULL,
  ALTER COLUMN owner_id DROP NOT NULL,
  ALTER COLUMN seeker_id DROP NOT NULL;

ALTER TABLE public.digital_agreements
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS owner_name TEXT,
  ADD COLUMN IF NOT EXISTS seeker_name TEXT,
  ADD COLUMN IF NOT EXISTS land_title TEXT,
  ADD COLUMN IF NOT EXISTS land_address TEXT,
  ADD COLUMN IF NOT EXISTS land_type TEXT,
  ADD COLUMN IF NOT EXISTS land_area TEXT;

UPDATE public.digital_agreements
SET created_by = COALESCE(created_by, owner_id, seeker_id)
WHERE created_by IS NULL;

CREATE INDEX IF NOT EXISTS idx_digital_agreements_created_by
  ON public.digital_agreements(created_by);

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_digital_agreements_dates'
      AND conrelid = 'public.digital_agreements'::regclass
  ) THEN
    ALTER TABLE public.digital_agreements
      ADD CONSTRAINT chk_digital_agreements_dates
      CHECK (end_date >= start_date) NOT VALID;
  END IF;
END $$;

DROP POLICY IF EXISTS "Parties or admin read digital agreements" ON public.digital_agreements;
CREATE POLICY "Parties or admin read digital agreements"
  ON public.digital_agreements FOR SELECT
  USING (
    created_by = auth.uid()
    OR owner_id = auth.uid()
    OR seeker_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Parties create/update digital agreements" ON public.digital_agreements;
CREATE POLICY "Parties create/update digital agreements"
  ON public.digital_agreements FOR ALL
  USING (
    created_by = auth.uid()
    OR owner_id = auth.uid()
    OR seeker_id = auth.uid()
    OR public.is_admin()
  )
  WITH CHECK (
    created_by = auth.uid()
    OR owner_id = auth.uid()
    OR seeker_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Parties or admin read/write agreement versions" ON public.agreement_versions;
CREATE POLICY "Parties or admin read/write agreement versions"
  ON public.agreement_versions FOR ALL
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.digital_agreements a
      WHERE a.id = agreement_id
        AND (a.created_by = auth.uid() OR a.owner_id = auth.uid() OR a.seeker_id = auth.uid())
    )
  )
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.digital_agreements a
      WHERE a.id = agreement_id
        AND (a.created_by = auth.uid() OR a.owner_id = auth.uid() OR a.seeker_id = auth.uid())
    )
  );

-- ============================================================================
-- 3. TIGHTEN RENTAL REQUEST EVENTS RLS
-- ============================================================================

DROP POLICY IF EXISTS "Parties insert rental request events" ON public.rental_request_events;
CREATE POLICY "Parties insert rental request events"
  ON public.rental_request_events FOR INSERT
  WITH CHECK (
    actor_id = auth.uid() AND (
      public.is_admin() OR EXISTS (
        SELECT 1 FROM public.rental_requests r
        WHERE r.id = request_id AND (r.seeker_id = auth.uid() OR r.owner_id = auth.uid())
      )
    )
  );

-- ============================================================================
-- 4. PROTECTED-FIELD & STATUS-TRANSITION SECURITY TRIGGERS
--    Uses current_user check so SECURITY DEFINER helpers (rating recalculation,
--    view_count increment) and service_role operations continue to work.
-- ============================================================================

-- 4.1 Protect profiles privileged fields from direct non-admin tampering
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS TRIGGER AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Only administrators can change account role.';
    END IF;
    IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Only administrators can change account active status.';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Email address cannot be modified directly in profile.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_protect_profile_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();

-- 4.2 Protect land_listings ownership, demo flag, verification, & computed counters
CREATE OR REPLACE FUNCTION public.protect_land_listing_fields()
RETURNS TRIGGER AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
      RAISE EXCEPTION 'Listing ownership cannot be transferred directly.';
    END IF;
    IF NEW.is_demo IS DISTINCT FROM OLD.is_demo OR NEW.demo_key IS DISTINCT FROM OLD.demo_key THEN
      RAISE EXCEPTION 'Demo listing flags are protected.';
    END IF;
    IF NEW.verification_status IS DISTINCT FROM OLD.verification_status
       OR NEW.verification_reason IS DISTINCT FROM OLD.verification_reason
       OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
       OR NEW.verified_by IS DISTINCT FROM OLD.verified_by THEN
      IF NOT (
        OLD.verification_status = 'rejected'
        AND NEW.verification_status = 'pending_verification'
        AND NEW.verification_reason IS NULL
        AND NEW.verified_at IS NULL
        AND NEW.verified_by IS NULL
      ) THEN
        RAISE EXCEPTION 'Only administrators can modify verification status.';
      END IF;
    END IF;
    IF NEW.average_rating IS DISTINCT FROM OLD.average_rating
       OR NEW.review_count IS DISTINCT FROM OLD.review_count
       OR NEW.view_count IS DISTINCT FROM OLD.view_count THEN
      RAISE EXCEPTION 'Listing ratings and view counts are managed automatically.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_protect_land_listing_fields ON public.land_listings;
CREATE TRIGGER trg_protect_land_listing_fields
  BEFORE UPDATE ON public.land_listings
  FOR EACH ROW EXECUTE FUNCTION public.protect_land_listing_fields();

-- 4.3 Validate rental_requests insert against actual listing (prevents spoofing owner_id/is_demo/status)
CREATE OR REPLACE FUNCTION public.enforce_rental_request_insert()
RETURNS TRIGGER AS $$
DECLARE
  listing_owner UUID;
  listing_demo BOOLEAN;
  listing_status TEXT;
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    SELECT owner_id, COALESCE(is_demo, FALSE), status
      INTO listing_owner, listing_demo, listing_status
    FROM public.land_listings
    WHERE id = NEW.listing_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Target land listing not found.';
    END IF;
    IF listing_status <> 'published' THEN
      RAISE EXCEPTION 'Rental requests can only be submitted for available published listings.';
    END IF;
    IF listing_demo = FALSE AND listing_owner = auth.uid() THEN
      RAISE EXCEPTION 'You cannot submit a rental request for your own listing.';
    END IF;

    NEW.status := 'pending';
    NEW.is_demo := listing_demo;
    NEW.owner_id := CASE WHEN listing_demo THEN NULL ELSE listing_owner END;
    NEW.owner_response_note := NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_enforce_rental_request_insert ON public.rental_requests;
CREATE TRIGGER trg_enforce_rental_request_insert
  BEFORE INSERT ON public.rental_requests
  FOR EACH ROW EXECUTE FUNCTION public.enforce_rental_request_insert();

-- 4.4 Enforce valid rental request status transitions & party permissions on update
CREATE OR REPLACE FUNCTION public.enforce_rental_request_security()
RETURNS TRIGGER AS $$
DECLARE
  transition_allowed BOOLEAN := FALSE;
BEGIN
  -- Always enforce valid status transitions whenever status changes
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status = 'pending' AND NEW.status IN ('accepted', 'rejected', 'cancelled') THEN
      transition_allowed := TRUE;
    ELSIF OLD.status = 'accepted' AND NEW.status IN ('completed', 'cancelled') THEN
      transition_allowed := TRUE;
    END IF;

    IF NOT transition_allowed THEN
      RAISE EXCEPTION 'Invalid rental request status transition from % to %.', OLD.status, NEW.status;
    END IF;
  END IF;

  -- Enforce immutable references and role-specific update permissions for non-admin callers
  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    IF NEW.listing_id IS DISTINCT FROM OLD.listing_id
       OR NEW.seeker_id IS DISTINCT FROM OLD.seeker_id
       OR NEW.owner_id IS DISTINCT FROM OLD.owner_id
       OR COALESCE(NEW.is_demo, FALSE) IS DISTINCT FROM COALESCE(OLD.is_demo, FALSE) THEN
      RAISE EXCEPTION 'Rental request ownership and listing references cannot be changed.';
    END IF;

    IF COALESCE(OLD.is_demo, FALSE) = FALSE AND OLD.owner_id IS NOT NULL THEN
      -- Genuine rental request
      IF auth.uid() = OLD.seeker_id AND auth.uid() IS DISTINCT FROM OLD.owner_id THEN
        IF NEW.owner_response_note IS DISTINCT FROM OLD.owner_response_note THEN
          RAISE EXCEPTION 'Only the landowner can write an owner response note.';
        END IF;
        IF NEW.status IS DISTINCT FROM OLD.status AND NOT (OLD.status = 'pending' AND NEW.status = 'cancelled') THEN
          RAISE EXCEPTION 'Seekers can only cancel a pending rental request.';
        END IF;
      ELSIF auth.uid() = OLD.owner_id THEN
        IF NEW.message IS DISTINCT FROM OLD.message
           OR NEW.intended_purpose IS DISTINCT FROM OLD.intended_purpose
           OR NEW.proposed_duration IS DISTINCT FROM OLD.proposed_duration
           OR NEW.proposed_start_date IS DISTINCT FROM OLD.proposed_start_date
           OR NEW.proposed_price IS DISTINCT FROM OLD.proposed_price THEN
          RAISE EXCEPTION 'Landowners cannot alter the seeker''s original request terms.';
        END IF;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_enforce_rental_request_security ON public.rental_requests;
CREATE TRIGGER trg_enforce_rental_request_security
  BEFORE UPDATE ON public.rental_requests
  FOR EACH ROW EXECUTE FUNCTION public.enforce_rental_request_security();

-- 4.5 Protect immutable digital agreement ownership/reference fields on update
CREATE OR REPLACE FUNCTION public.enforce_digital_agreement_security()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.end_date < NEW.start_date THEN
    RAISE EXCEPTION 'Agreement end date cannot be earlier than start date.';
  END IF;

  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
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
  BEFORE UPDATE ON public.digital_agreements
  FOR EACH ROW EXECUTE FUNCTION public.enforce_digital_agreement_security();

-- ============================================================================
-- 5. GRANTS & CONFIRM RLS REMAINS ENABLED
-- ============================================================================

GRANT EXECUTE ON FUNCTION public.handle_new_user() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_profile_fields() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_land_listing_fields() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_rental_request_insert() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_rental_request_security() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_digital_agreement_security() TO authenticated, service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.land_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.land_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_request_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agreement_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
