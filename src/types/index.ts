export type SupportedLanguage =
  | 'en'
  | 'te'
  | 'hi'
  | 'ta'
  | 'kn'
  | 'ml'
  | 'mr'
  | 'gu'
  | 'bn'
  | 'ur';

export type UserRole = 'user' | 'land_owner' | 'land_seeker' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  preferred_language: SupportedLanguage;
  role: UserRole;
  avatar_url?: string | null;
  state_id?: string | null;
  district_id?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface StateOption {
  id: string;
  name: string;
  type: 'state' | 'ut';
}

export interface DistrictOption {
  id: string;
  name: string;
  stateId: string;
}

export interface LandMedia {
  id: string;
  media_type: 'image' | 'video';
  public_url: string;
  file_name: string;
  mime_type?: string;
  sort_order?: number;
}

export type VerificationStatus =
  | 'pending_verification'
  | 'under_review'
  | 'verified'
  | 'rejected';

export interface LandListing {
  id: string;
  owner_id: string | null;
  title: string;
  owner_name: string;
  contact_number?: string;
  email?: string;
  state_id: string;
  state_name: string;
  district_id: string;
  district_name: string;
  city_village: string;
  full_address?: string;
  land_type: 'agricultural' | 'commercial';
  intended_usage: string;
  land_area: number;
  area_unit: 'acres' | 'hectares' | 'cents' | 'gunthas' | 'sq_ft' | 'sq_yards' | 'bigha';
  area_acres?: number;
  rental_price: number;
  monthly_price?: number;
  payment_frequency: 'monthly' | 'quarterly' | 'half_yearly' | 'yearly' | 'seasonal';
  rental_duration: string;
  soil_type?: string | null;
  water_availability: boolean;
  borewell_available?: boolean;
  water_source?: string | null;
  electricity_availability: boolean;
  road_accessibility?: string | null;
  additional_facilities?: string | null;
  description: string;
  status: 'draft' | 'published' | 'unpublished' | 'rented';
  average_rating: number;
  review_count: number;
  view_count?: number;
  is_demo?: boolean;
  demo_key?: string | null;
  owner?: { avatar_url?: string | null; full_name?: string };
  created_at: string;
  updated_at?: string;
  land_media?: LandMedia[];
  image_url?: string | null;
}

export interface RentalRequest {
  id: string;
  listing_id: string;
  seeker_id: string;
  owner_id: string | null;
  proposed_price?: number | null;
  proposed_duration: string;
  intended_purpose: string;
  proposed_start_date: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'completed';
  owner_response_note?: string | null;
  is_demo?: boolean;
  created_at: string;
  updated_at?: string;
  listing?: Partial<LandListing>;
  seeker?: { id: string; full_name: string; email: string; phone: string };
  owner?: { id: string; full_name: string; email: string; phone: string };
  events?: Array<{
    id: string;
    event_type: string;
    old_status: string | null;
    new_status: string;
    note?: string | null;
    created_at: string;
  }>;
}

export interface AgreementStructuredClauses {
  payment_terms?: string;
  owner_responsibilities?: string;
  seeker_responsibilities?: string;
  maintenance_terms?: string;
  utility_terms?: string;
  permitted_usage?: string;
  termination_terms?: string;
  additional_terms?: string;
  is_demo?: boolean;
}

export interface DigitalAgreement {
  id: string;
  agreement_code: string;
  request_id: string | null;
  listing_id: string | null;
  owner_id: string | null;
  seeker_id: string | null;
  created_by?: string | null;
  owner_name?: string | null;
  seeker_name?: string | null;
  owner_contact?: string | null;
  seeker_contact?: string | null;
  land_title?: string | null;
  land_address?: string | null;
  land_type?: string | null;
  land_area?: string | null;
  is_demo?: boolean;
  rental_amount: number;
  payment_frequency: string;
  security_deposit: number;
  start_date: string;
  end_date: string;
  duration_text?: string | null;
  intended_usage: string;
  language: SupportedLanguage;
  draft_text: string;
  content_json: AgreementStructuredClauses & Record<string, unknown>;
  status: 'draft' | 'created';
  version: number;
  created_at: string;
  updated_at: string;
  listing?: Partial<LandListing>;
  owner?: { id: string; full_name: string; email: string; phone: string };
  seeker?: { id: string; full_name: string; email: string; phone: string };
  versions?: Array<{
    id: string;
    version_number: number;
    change_note?: string | null;
    created_at: string;
  }>;
}

export interface ReviewItem {
  id: string;
  listing_id: string;
  rental_request_id: string;
  rating: number;
  feedback: string;
  land_experience?: string | null;
  facility_feedback?: string | null;
  is_hidden?: boolean;
  created_at: string;
  reviewer?: { full_name: string };
}

export interface AIConversation {
  id: string;
  title: string;
  language: SupportedLanguage;
  created_at: string;
  updated_at: string;
}

export interface AIMessage {
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  voice_transcript?: string | null;
  recommended_listings?: LandListing[];
  used_fallback?: boolean;
  fallback_notice?: string;
  created_at?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type: string;
  link_path?: string | null;
  is_read: boolean;
  created_at: string;
}
