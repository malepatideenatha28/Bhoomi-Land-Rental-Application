import { z } from 'zod';

export const SUPPORTED_LANGUAGES = [
  'en', 'te', 'hi', 'ta', 'kn', 'ml', 'mr', 'gu', 'bn', 'ur',
] as const;

export const ALLOWED_PUBLIC_ROLES = ['user', 'land_owner', 'land_seeker'] as const;

export const authSignUpSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters.')
    .max(128, 'Password is too long.'),
  full_name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number.')
    .max(20),
  preferred_language: z.enum(SUPPORTED_LANGUAGES).default('en'),
  role: z.enum(ALLOWED_PUBLIC_ROLES).optional(),
  email_redirect_to: z.string().url().optional(),
});

export const authLoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.').max(128),
});

export const authForgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  redirect_to: z.string().url().optional(),
});

export const authResendVerificationSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  email_redirect_to: z.string().url().optional(),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(20),
  preferred_language: z.enum(SUPPORTED_LANGUAGES),
  role: z.enum(ALLOWED_PUBLIC_ROLES).optional(),
  state_id: z.string().trim().max(20).optional().nullable(),
  district_id: z.string().trim().max(80).optional().nullable(),
});

export const createListingSchema = z.object({
  title: z.string().trim().min(4).max(160),
  owner_name: z.string().trim().min(2).max(120),
  contact_number: z.string().trim().min(7).max(20),
  email: z.string().trim().email(),
  state_id: z.string().trim().min(2).max(20),
  state_name: z.string().trim().min(2).max(80),
  district_id: z.string().trim().min(2).max(80),
  district_name: z.string().trim().min(2).max(100),
  city_village: z.string().trim().min(2).max(100),
  full_address: z.string().trim().min(5).max(300),
  land_type: z.enum(['agricultural', 'commercial']),
  intended_usage: z.string().trim().min(2).max(120),
  land_area: z.number().positive().max(100000),
  area_unit: z.enum(['acres', 'hectares', 'cents', 'gunthas', 'sq_ft', 'sq_yards', 'bigha']),
  rental_price: z.number().nonnegative().max(1000000000),
  payment_frequency: z.enum(['monthly', 'quarterly', 'half_yearly', 'yearly', 'seasonal']),
  rental_duration: z.string().trim().min(2).max(80),
  soil_type: z.string().trim().max(80).optional().nullable(),
  water_availability: z.boolean().default(false),
  borewell_available: z.boolean().optional().default(false),
  water_source: z.string().trim().max(100).optional().nullable(),
  electricity_availability: z.boolean().default(false),
  road_accessibility: z.string().trim().max(120).optional().nullable(),
  additional_facilities: z.string().trim().max(500).optional().nullable(),
  description: z.string().trim().min(10).max(3000),
  status: z.enum(['draft', 'published', 'unpublished', 'rented']).default('published'),
});

export const updateListingSchema = createListingSchema.partial();

export const createRentalRequestSchema = z.object({
  listing_id: z.string().uuid(),
  proposed_price: z.number().nonnegative().max(1000000000).optional(),
  proposed_duration: z.string().trim().min(2).max(80),
  intended_purpose: z.string().trim().min(2).max(120),
  proposed_start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  message: z.string().trim().max(1000).default(''),
});

export const updateRentalStatusSchema = z.object({
  status: z.enum(['accepted', 'rejected', 'cancelled', 'completed']),
  note: z.string().trim().max(500).optional(),
});

export const aiChatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  language: z.enum(SUPPORTED_LANGUAGES).default('en'),
  conversation_id: z.string().uuid().optional().nullable(),
  is_voice: z.boolean().optional().default(false),
  voice_transcript: z.string().trim().max(2000).optional().nullable(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(12)
    .optional(),
});

export const generateAgreementSchema = z.object({
  request_id: z.string().uuid(),
  language: z.enum(SUPPORTED_LANGUAGES).default('en'),
  security_deposit: z.number().nonnegative().max(1000000000).default(0),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  special_terms: z.string().trim().max(1500).optional().default(''),
});

export const generateModalTermsSchema = z.object({
  request_id: z.string().uuid().optional().nullable(),
  owner_name: z.string().trim().min(2).max(120),
  seeker_name: z.string().trim().min(2).max(120),
  owner_contact: z.string().trim().max(30).optional().default(''),
  seeker_contact: z.string().trim().max(30).optional().default(''),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rental_price: z.number().nonnegative().max(1000000000),
  payment_frequency: z.string().trim().max(40).optional().default('monthly'),
  security_deposit: z.number().nonnegative().max(1000000000).default(0),
  duration_text: z.string().trim().max(80).optional().default(''),
  intended_usage: z.string().trim().max(160).optional().default('Agricultural / Commercial Land Rental'),
  land_title: z.string().trim().max(160).optional().default('Land Parcel'),
  land_address: z.string().trim().max(300).optional().default(''),
  land_type: z.string().trim().max(40).optional().default(''),
  land_area: z.string().trim().max(60).optional().default(''),
  payment_terms: z.string().trim().max(1000).optional().default(''),
  owner_responsibilities: z.string().trim().max(1000).optional().default(''),
  seeker_responsibilities: z.string().trim().max(1000).optional().default(''),
  maintenance_terms: z.string().trim().max(1000).optional().default(''),
  utility_terms: z.string().trim().max(1000).optional().default(''),
  permitted_usage: z.string().trim().max(1000).optional().default(''),
  termination_terms: z.string().trim().max(1000).optional().default(''),
  additional_terms: z.string().trim().max(1500).optional().default(''),
  is_demo: z.boolean().optional().default(false),
  language: z.enum(SUPPORTED_LANGUAGES).default('en'),
});

export const saveAgreementSchema = z.object({
  request_id: z.string().uuid().nullable().optional(),
  listing_id: z.string().uuid().nullable().optional(),
  owner_id: z.string().uuid().nullable().optional(),
  seeker_id: z.string().uuid().nullable().optional(),
  owner_name: z.string().trim().max(120).nullable().optional(),
  seeker_name: z.string().trim().max(120).nullable().optional(),
  owner_contact: z.string().trim().max(30).nullable().optional(),
  seeker_contact: z.string().trim().max(30).nullable().optional(),
  land_title: z.string().trim().max(160).nullable().optional(),
  land_address: z.string().trim().max(300).nullable().optional(),
  land_type: z.string().trim().max(40).nullable().optional(),
  land_area: z.string().trim().max(60).nullable().optional(),
  rental_amount: z.number().nonnegative(),
  payment_frequency: z.string().trim().min(2).max(40),
  security_deposit: z.number().nonnegative().default(0),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  duration_text: z.string().trim().max(80).optional().default(''),
  intended_usage: z.string().trim().min(2).max(160),
  language: z.enum(SUPPORTED_LANGUAGES).default('en'),
  draft_text: z.string().trim().min(20).max(25000),
  content_json: z.record(z.string(), z.unknown()).default({}),
  status: z.enum(['draft', 'created']).default('created'),
  is_demo: z.boolean().optional().default(false),
  change_note: z.string().trim().max(300).optional(),
});

export const historyLogSchema = z.object({
  action_type: z.string().trim().min(2).max(80),
  entity_type: z.string().trim().min(2).max(80),
  entity_id: z.string().trim().max(120).optional().nullable(),
  details_json: z.record(z.string(), z.unknown()).optional().default({}),
});

export const reviewCreateSchema = z.object({
  listing_id: z.string().uuid(),
  rental_request_id: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  feedback: z.string().trim().min(4).max(1200),
  land_experience: z.string().trim().max(600).optional().nullable(),
  facility_feedback: z.string().trim().max(600).optional().nullable(),
});
