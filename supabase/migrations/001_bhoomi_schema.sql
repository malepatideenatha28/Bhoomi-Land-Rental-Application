-- ============================================================================
-- BHOOMI – Land Rental Application
-- Complete Dependency-Ordered Supabase PostgreSQL Setup Script
-- Combines 001_bhoomi_schema.sql + 002_add_view_count.sql
-- Safe to rerun without deleting existing data. Contains no dummy data.
-- ============================================================================

-- ============================================================================
-- 1. ENABLE REQUIRED POSTGRESQL EXTENSIONS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 2. CREATE REQUIRED ENUM TYPES (Idempotent)
-- ============================================================================

DO $$ BEGIN
  CREATE TYPE public.bhoomi_user_role AS ENUM ('land_owner', 'land_seeker', 'admin');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.bhoomi_land_type AS ENUM ('agricultural', 'commercial');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.bhoomi_listing_status AS ENUM ('draft', 'published', 'unpublished', 'rented');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.bhoomi_verification_status AS ENUM ('pending_verification', 'under_review', 'verified', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.bhoomi_rental_status AS ENUM ('pending', 'accepted', 'rejected', 'cancelled', 'completed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.bhoomi_agreement_status AS ENUM ('draft', 'pending_acceptance', 'accepted', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================================
-- 3. CREATE THE PROFILES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (
    preferred_language IN ('en','te','hi','ta','kn','ml','mr','gu','bn','ur')
  ),
  role TEXT NOT NULL DEFAULT 'land_seeker' CHECK (
    role IN ('land_owner', 'land_seeker', 'admin')
  ),
  avatar_url TEXT,
  state_id TEXT,
  district_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 4. CREATE ALL REMAINING TABLES IN FOREIGN-KEY DEPENDENCY ORDER
-- ============================================================================

-- 4.1 LAND LISTINGS (depends on profiles)
CREATE TABLE IF NOT EXISTS public.land_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  contact_number TEXT NOT NULL,
  email TEXT NOT NULL,
  state_id TEXT NOT NULL,
  state_name TEXT NOT NULL,
  district_id TEXT NOT NULL,
  district_name TEXT NOT NULL,
  city_village TEXT NOT NULL,
  full_address TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  land_type TEXT NOT NULL CHECK (land_type IN ('agricultural', 'commercial')),
  intended_usage TEXT NOT NULL,
  land_area NUMERIC(12, 2) NOT NULL CHECK (land_area > 0),
  area_unit TEXT NOT NULL CHECK (area_unit IN ('acres', 'hectares', 'cents', 'gunthas', 'sq_ft', 'sq_yards', 'bigha')),
  rental_price NUMERIC(14, 2) NOT NULL CHECK (rental_price >= 0),
  payment_frequency TEXT NOT NULL CHECK (payment_frequency IN ('monthly', 'quarterly', 'half_yearly', 'yearly', 'seasonal')),
  rental_duration TEXT NOT NULL,
  soil_type TEXT,
  water_availability BOOLEAN NOT NULL DEFAULT FALSE,
  water_source TEXT,
  electricity_availability BOOLEAN NOT NULL DEFAULT FALSE,
  road_accessibility TEXT,
  additional_facilities TEXT,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'unpublished', 'rented')),
  verification_status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (
    verification_status IN ('pending_verification', 'under_review', 'verified', 'rejected')
  ),
  verification_reason TEXT,
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES public.profiles(id),
  average_rating NUMERIC(3, 2) NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.2 LAND MEDIA (depends on land_listings, profiles)
CREATE TABLE IF NOT EXISTS public.land_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.land_listings(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.3 VERIFICATION DOCUMENTS (depends on land_listings, profiles)
CREATE TABLE IF NOT EXISTS public.verification_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.land_listings(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
  status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (
    status IN ('pending_verification', 'under_review', 'verified', 'rejected')
  ),
  reviewer_id UUID REFERENCES public.profiles(id),
  review_notes TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.4 RENTAL REQUESTS (depends on land_listings, profiles)
CREATE TABLE IF NOT EXISTS public.rental_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.land_listings(id) ON DELETE CASCADE,
  seeker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  proposed_duration TEXT NOT NULL,
  intended_purpose TEXT NOT NULL,
  proposed_start_date DATE NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'accepted', 'rejected', 'cancelled', 'completed')
  ),
  owner_response_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.5 RENTAL REQUEST EVENTS (depends on rental_requests, profiles)
CREATE TABLE IF NOT EXISTS public.rental_request_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES public.rental_requests(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  old_status TEXT,
  new_status TEXT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.6 DIGITAL AGREEMENTS (depends on rental_requests, land_listings, profiles)
CREATE TABLE IF NOT EXISTS public.digital_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_code TEXT NOT NULL UNIQUE,
  request_id UUID NOT NULL REFERENCES public.rental_requests(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES public.land_listings(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seeker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rental_amount NUMERIC(14, 2) NOT NULL CHECK (rental_amount >= 0),
  payment_frequency TEXT NOT NULL,
  security_deposit NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (security_deposit >= 0),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  intended_usage TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  content_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  draft_text TEXT NOT NULL,
  owner_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  owner_accepted_at TIMESTAMPTZ,
  seeker_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  seeker_accepted_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'pending_acceptance', 'accepted', 'rejected')
  ),
  version INTEGER NOT NULL DEFAULT 1,
  storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.7 AGREEMENT VERSIONS (depends on digital_agreements, profiles)
CREATE TABLE IF NOT EXISTS public.agreement_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id UUID NOT NULL REFERENCES public.digital_agreements(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  content_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  draft_text TEXT NOT NULL,
  edited_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  change_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.8 REVIEWS (depends on land_listings, rental_requests, profiles)
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.land_listings(id) ON DELETE CASCADE,
  rental_request_id UUID NOT NULL REFERENCES public.rental_requests(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  feedback TEXT NOT NULL,
  land_experience TEXT,
  facility_feedback TEXT,
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  moderated_by UUID REFERENCES public.profiles(id),
  moderation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (rental_request_id, reviewer_id)
);

-- 4.9 AI CONVERSATIONS (depends on profiles)
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Bhoomi AI Assistant Chat',
  language TEXT NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.10 AI MESSAGES (depends on ai_conversations, profiles)
CREATE TABLE IF NOT EXISTS public.ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  voice_transcript TEXT,
  structured_intent JSONB,
  recommended_listing_ids UUID[] DEFAULT '{}',
  audio_storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.11 SEARCH HISTORY (depends on profiles)
CREATE TABLE IF NOT EXISTS public.search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  query_text TEXT,
  filters_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  result_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.12 ACTIVITY LOGS (depends on profiles)
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.13 NOTIFICATIONS (depends on profiles)
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  link_path TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.14 ADMIN AUDIT LOGS (depends on profiles)
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 5. CREATE INDEXES AND CONSTRAINTS (Includes view_count column guarantee)
-- ============================================================================

-- Non-destructive migration 002_add_view_count.sql guarantee for existing schemas
ALTER TABLE public.land_listings
  ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_land_listings_owner ON public.land_listings(owner_id);
CREATE INDEX IF NOT EXISTS idx_land_listings_location ON public.land_listings(state_id, district_id);
CREATE INDEX IF NOT EXISTS idx_land_listings_type_status ON public.land_listings(land_type, status, verification_status);
CREATE INDEX IF NOT EXISTS idx_land_listings_price ON public.land_listings(rental_price);
CREATE INDEX IF NOT EXISTS idx_land_listings_created ON public.land_listings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_land_listings_view_count ON public.land_listings(view_count DESC);

CREATE INDEX IF NOT EXISTS idx_land_media_listing ON public.land_media(listing_id);
CREATE INDEX IF NOT EXISTS idx_verification_docs_listing ON public.verification_documents(listing_id);

CREATE INDEX IF NOT EXISTS idx_rental_requests_listing ON public.rental_requests(listing_id);
CREATE INDEX IF NOT EXISTS idx_rental_requests_seeker ON public.rental_requests(seeker_id);
CREATE INDEX IF NOT EXISTS idx_rental_requests_owner ON public.rental_requests(owner_id);
CREATE INDEX IF NOT EXISTS idx_rental_events_request ON public.rental_request_events(request_id);

CREATE INDEX IF NOT EXISTS idx_digital_agreements_request ON public.digital_agreements(request_id);
CREATE INDEX IF NOT EXISTS idx_digital_agreements_parties ON public.digital_agreements(owner_id, seeker_id);
CREATE INDEX IF NOT EXISTS idx_agreement_versions_agreement ON public.agreement_versions(agreement_id);

CREATE INDEX IF NOT EXISTS idx_reviews_listing ON public.reviews(listing_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON public.ai_conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conv ON public.ai_messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_search_history_user ON public.search_history(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user ON public.activity_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON public.admin_audit_logs(created_at DESC);

-- ============================================================================
-- 6. CREATE DATABASE FUNCTIONS (After all tables exist!)
-- ============================================================================

-- Updated timestamp helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Role-checking helper
CREATE OR REPLACE FUNCTION public.get_user_role(uid UUID DEFAULT auth.uid())
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE id = uid;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- Admin-checking helper (SECURITY DEFINER avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = uid AND role = 'admin'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- Automatically create profile on Supabase Auth signup (blocks 'admin' via public metadata)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  requested_role TEXT;
  requested_lang TEXT;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'land_seeker');
  IF requested_role NOT IN ('land_owner', 'land_seeker') THEN
    requested_role := 'land_seeker';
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

-- Recalculate listing rating automatically on review changes
CREATE OR REPLACE FUNCTION public.recalculate_listing_rating()
RETURNS TRIGGER AS $$
DECLARE
  target_listing_id UUID;
BEGIN
  target_listing_id := COALESCE(NEW.listing_id, OLD.listing_id);
  UPDATE public.land_listings
  SET
    average_rating = COALESCE((
      SELECT ROUND(AVG(rating)::numeric, 2)
      FROM public.reviews
      WHERE listing_id = target_listing_id AND is_hidden = FALSE
    ), 0),
    review_count = (
      SELECT COUNT(*)
      FROM public.reviews
      WHERE listing_id = target_listing_id AND is_hidden = FALSE
    )
  WHERE id = target_listing_id;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Atomic view_count increment helper
CREATE OR REPLACE FUNCTION public.increment_listing_view_count(target_listing_id UUID)
RETURNS INTEGER AS $$
DECLARE
  new_count INTEGER;
BEGIN
  UPDATE public.land_listings
  SET view_count = COALESCE(view_count, 0) + 1
  WHERE id = target_listing_id
  RETURNING view_count INTO new_count;
  RETURN COALESCE(new_count, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ============================================================================
-- 7. CREATE AUTHENTICATION & TABLE TRIGGERS
-- ============================================================================

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_land_listings_updated_at ON public.land_listings;
CREATE TRIGGER trg_land_listings_updated_at
  BEFORE UPDATE ON public.land_listings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_rental_requests_updated_at ON public.rental_requests;
CREATE TRIGGER trg_rental_requests_updated_at
  BEFORE UPDATE ON public.rental_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_digital_agreements_updated_at ON public.digital_agreements;
CREATE TRIGGER trg_digital_agreements_updated_at
  BEFORE UPDATE ON public.digital_agreements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_ai_conversations_updated_at ON public.ai_conversations;
CREATE TRIGGER trg_ai_conversations_updated_at
  BEFORE UPDATE ON public.ai_conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_recalculate_listing_rating ON public.reviews;
CREATE TRIGGER trg_recalculate_listing_rating
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.recalculate_listing_rating();

-- ============================================================================
-- 8. ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================================================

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

-- ============================================================================
-- 9. CREATE ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Profiles RLS
DROP POLICY IF EXISTS "Users view own profile or admin views all" ON public.profiles;
CREATE POLICY "Users view own profile or admin views all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND role IN ('land_owner', 'land_seeker'));

DROP POLICY IF EXISTS "Users update own profile without escalating role" ON public.profiles;
CREATE POLICY "Users update own profile without escalating role"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = id AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()))
  );

-- Land Listings RLS
DROP POLICY IF EXISTS "Public reads published listings; owner or admin reads own/all" ON public.land_listings;
CREATE POLICY "Public reads published listings; owner or admin reads own/all"
  ON public.land_listings FOR SELECT
  USING (status = 'published' OR owner_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Authenticated owners insert own listings" ON public.land_listings;
CREATE POLICY "Authenticated owners insert own listings"
  ON public.land_listings FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Owners update own listings or admin updates any" ON public.land_listings;
CREATE POLICY "Owners update own listings or admin updates any"
  ON public.land_listings FOR UPDATE
  USING (owner_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Owners delete own listings or admin deletes any" ON public.land_listings;
CREATE POLICY "Owners delete own listings or admin deletes any"
  ON public.land_listings FOR DELETE
  USING (owner_id = auth.uid() OR public.is_admin());

-- Land Media RLS
DROP POLICY IF EXISTS "Public reads media of published listings; owner/admin reads all" ON public.land_media;
CREATE POLICY "Public reads media of published listings; owner/admin reads all"
  ON public.land_media FOR SELECT
  USING (
    owner_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.land_listings l
      WHERE l.id = listing_id AND l.status = 'published'
    )
  );

DROP POLICY IF EXISTS "Owners insert/delete own land media" ON public.land_media;
CREATE POLICY "Owners insert/delete own land media"
  ON public.land_media FOR ALL
  USING (owner_id = auth.uid() OR public.is_admin())
  WITH CHECK (owner_id = auth.uid() OR public.is_admin());

-- Verification Documents RLS (Strictly Private)
DROP POLICY IF EXISTS "Only owner and admin read verification documents" ON public.verification_documents;
CREATE POLICY "Only owner and admin read verification documents"
  ON public.verification_documents FOR SELECT
  USING (owner_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Owners insert own verification documents" ON public.verification_documents;
CREATE POLICY "Owners insert own verification documents"
  ON public.verification_documents FOR INSERT
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "Admins update verification documents" ON public.verification_documents;
CREATE POLICY "Admins update verification documents"
  ON public.verification_documents FOR UPDATE
  USING (public.is_admin());

-- Rental Requests RLS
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
  USING (seeker_id = auth.uid() OR owner_id = auth.uid() OR public.is_admin());

-- Rental Request Events RLS
DROP POLICY IF EXISTS "Parties or admin read rental request events" ON public.rental_request_events;
CREATE POLICY "Parties or admin read rental request events"
  ON public.rental_request_events FOR SELECT
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.rental_requests r
      WHERE r.id = request_id AND (r.seeker_id = auth.uid() OR r.owner_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Parties insert rental request events" ON public.rental_request_events;
CREATE POLICY "Parties insert rental request events"
  ON public.rental_request_events FOR INSERT
  WITH CHECK (actor_id = auth.uid());

-- Digital Agreements & Versions RLS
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
  );

-- Reviews RLS
DROP POLICY IF EXISTS "Public reads non-hidden reviews; admin reads all" ON public.reviews;
CREATE POLICY "Public reads non-hidden reviews; admin reads all"
  ON public.reviews FOR SELECT
  USING (is_hidden = FALSE OR reviewer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Seekers insert review for completed rental" ON public.reviews;
CREATE POLICY "Seekers insert review for completed rental"
  ON public.reviews FOR INSERT
  WITH CHECK (
    reviewer_id = auth.uid() AND EXISTS (
      SELECT 1 FROM public.rental_requests r
      WHERE r.id = rental_request_id AND r.seeker_id = auth.uid() AND r.status = 'completed'
    )
  );

DROP POLICY IF EXISTS "Admins moderate reviews" ON public.reviews;
CREATE POLICY "Admins moderate reviews"
  ON public.reviews FOR UPDATE
  USING (public.is_admin());

-- Private User AI History, Search History, Activity Logs, Notifications & Admin Audit Logs RLS
DROP POLICY IF EXISTS "Users manage own ai_conversations" ON public.ai_conversations;
CREATE POLICY "Users manage own ai_conversations"
  ON public.ai_conversations FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own ai_messages" ON public.ai_messages;
CREATE POLICY "Users manage own ai_messages"
  ON public.ai_messages FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own search_history" ON public.search_history;
CREATE POLICY "Users manage own search_history"
  ON public.search_history FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own activity_logs" ON public.activity_logs;
CREATE POLICY "Users manage own activity_logs"
  ON public.activity_logs FOR ALL
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own notifications" ON public.notifications;
CREATE POLICY "Users manage own notifications"
  ON public.notifications FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Only admins read/write admin_audit_logs" ON public.admin_audit_logs;
CREATE POLICY "Only admins read/write admin_audit_logs"
  ON public.admin_audit_logs FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 10. CREATE STORAGE BUCKETS
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('profile-images', 'profile-images', TRUE),
  ('land-images', 'land-images', TRUE),
  ('land-videos', 'land-videos', TRUE),
  ('verification-documents', 'verification-documents', FALSE),
  ('agreement-documents', 'agreement-documents', FALSE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 11. CREATE STORAGE ACCESS POLICIES
-- ============================================================================

DROP POLICY IF EXISTS "Public read land and profile media" ON storage.objects;
CREATE POLICY "Public read land and profile media"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('profile-images', 'land-images', 'land-videos'));

DROP POLICY IF EXISTS "Authenticated users upload to own folder in public buckets" ON storage.objects;
CREATE POLICY "Authenticated users upload to own folder in public buckets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated'
    AND bucket_id IN ('profile-images', 'land-images', 'land-videos')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Owners delete own media objects" ON storage.objects;
CREATE POLICY "Owners delete own media objects"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('profile-images', 'land-images', 'land-videos')
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

DROP POLICY IF EXISTS "Authorized users upload verification/agreement docs" ON storage.objects;
CREATE POLICY "Authorized users upload verification/agreement docs"
  ON storage.objects FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated'
    AND bucket_id IN ('verification-documents', 'agreement-documents')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Only uploader or admin reads private verification/agreement docs" ON storage.objects;
CREATE POLICY "Only uploader or admin reads private verification/agreement docs"
  ON storage.objects FOR SELECT
  USING (
    bucket_id IN ('verification-documents', 'agreement-documents')
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

-- ============================================================================
-- 12. VIEW_COUNT COLUMN & HELPER FUNCTION VERIFICATION
-- ============================================================================
-- Verified above:
-- - `public.land_listings.view_count` column (INTEGER NOT NULL DEFAULT 0) + `idx_land_listings_view_count`
-- - `public.increment_listing_view_count(UUID)` atomic view increment helper
-- ============================================================================
