import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  classifyGeminiError,
  createGeminiInteractionWithFallback,
  isGeminiConfigured,
  sanitizeGeminiError,
} from '../config/gemini.ts';
import { getDemoModeEnabled } from '../config/supabase.ts';
import {
  INDIA_STATES_AND_DISTRICTS,
  findStateAndDistrict,
  getDistrictsByStateId,
  type DistrictItem,
  type StateItem,
} from '../data/indiaLocations.ts';
import {
  hasBorewell,
  matchesSubtype,
  matchesUsageOrPurpose,
  toAcres,
  toMonthlyPrice,
} from '../utils/listingMetrics.ts';

export const FALLBACK_NOTICE =
  'AI service is temporarily unavailable. Showing direct results from the Bhoomi database.';

export const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिन्दी)',
  ta: 'Tamil (தமிழ்)',
  kn: 'Kannada (ಕನ್ನಡ)',
  ml: 'Malayalam (മലയാളം)',
  mr: 'Marathi (मराठी)',
  gu: 'Gujarati (ગુજરાતી)',
  bn: 'Bengali (বাংলা)',
  ur: 'Urdu (اردو)',
};

export interface ChatHistoryItem {
  role: string;
  content: string;
}

export const structuredIntentSchema = z.object({
  intent: z.enum([
    'greeting',
    'land_search',
    'farming_guide',
    'business_guide',
    'agreement_help',
    'app_navigation',
    'general',
  ]),
  landType: z.enum(['agricultural', 'commercial']).nullable().optional(),
  subtype: z.string().nullable().optional(),
  purpose: z.string().nullable().optional(),
  cropType: z.string().nullable().optional(),
  rentalDuration: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  district: z.string().nullable().optional(),
  minBudget: z.number().nonnegative().nullable().optional(),
  maxBudget: z.number().nonnegative().nullable().optional(),
  budgetFrequency: z
    .enum(['monthly', 'quarterly', 'half_yearly', 'yearly', 'seasonal'])
    .nullable()
    .optional(),
  experienceLevel: z.enum(['beginner', 'intermediate', 'experienced']).nullable().optional(),
  waterRequired: z.boolean().nullable().optional(),
  borewellRequired: z.boolean().nullable().optional(),
  electricityRequired: z.boolean().nullable().optional(),
  soilType: z.string().nullable().optional(),
  minimumArea: z.number().positive().nullable().optional(),
  maxArea: z.number().positive().nullable().optional(),
  missingClarifications: z.array(z.string()).optional().default([]),
});

export type StructuredIntent = z.infer<typeof structuredIntentSchema>;

export interface RecommendedListing {
  id: string;
  title: string;
  state_name: string;
  district_name: string;
  city_village: string;
  land_type: string;
  intended_usage: string;
  land_area: number;
  area_unit: string;
  area_acres: number;
  rental_price: number;
  monthly_price: number;
  payment_frequency: string;
  rental_duration: string;
  soil_type?: string | null;
  water_availability: boolean;
  borewell_available: boolean;
  water_source?: string | null;
  electricity_availability: boolean;
  road_accessibility?: string | null;
  status: string;
  average_rating: number;
  review_count: number;
  description: string;
  image_url?: string | null;
  is_demo: boolean;
}

const GREETING_REGEX =
  /^(hi|hii+|hello|hey|heyy+|namaste|namaskaram|namaskar|vanakkam|salaam|salam|good\s*(morning|afternoon|evening|day)|how\s*are\s*you|నమస్కారం|నమస్తే|హలో|హాయ్)[!.,?\s]*$/i;

const ROMAN_TELUGU_REGEX =
  /\b(naku|naaku|kavali|kaavali|vyavasaya|vyavasayam|bhoomi|bhumi|panta|polam|ekaram|ekaralu|chupinchu|chupinchandi|unnaya|unnayi|kavalante|entha|adhe|rent\s+ki|bhoomulu)\b/i;

const STATE_ALIASES: Array<{ pattern: RegExp; stateName: string }> = [
  { pattern: /\b(andhra\s*pradesh|andhra)\b/i, stateName: 'Andhra Pradesh' },
  { pattern: /ఆంధ్రప్రదేశ్|ఆంధ్ర/, stateName: 'Andhra Pradesh' },
  { pattern: /\bAP\b/, stateName: 'Andhra Pradesh' },
  { pattern: /\btelangana\b/i, stateName: 'Telangana' },
  { pattern: /తెలంగాణ/, stateName: 'Telangana' },
  { pattern: /\b(TS|TG)\b/, stateName: 'Telangana' },
  { pattern: /\b(tamil\s*nadu|tamilnadu)\b/i, stateName: 'Tamil Nadu' },
  { pattern: /తమిళనాడు|தமிழ்நாடு/, stateName: 'Tamil Nadu' },
  { pattern: /\bTN\b/, stateName: 'Tamil Nadu' },
  { pattern: /\bkarnataka\b/i, stateName: 'Karnataka' },
  { pattern: /కర్ణాటక|ಕರ್ನಾಟಕ/, stateName: 'Karnataka' },
  { pattern: /\bKA\b/, stateName: 'Karnataka' },
  { pattern: /\bmaharashtra\b/i, stateName: 'Maharashtra' },
  { pattern: /\bMH\b/, stateName: 'Maharashtra' },
  { pattern: /\bkerala\b/i, stateName: 'Kerala' },
  { pattern: /\bKL\b/, stateName: 'Kerala' },
  { pattern: /\bgujarat\b/i, stateName: 'Gujarat' },
  { pattern: /\bGJ\b/, stateName: 'Gujarat' },
  { pattern: /\brajasthan\b/i, stateName: 'Rajasthan' },
  { pattern: /\bRJ\b/, stateName: 'Rajasthan' },
  { pattern: /\bpunjab\b/i, stateName: 'Punjab' },
  { pattern: /\bPB\b/, stateName: 'Punjab' },
  { pattern: /\bharyana\b/i, stateName: 'Haryana' },
  { pattern: /\bHR\b/, stateName: 'Haryana' },
  { pattern: /\b(uttar\s*pradesh)\b/i, stateName: 'Uttar Pradesh' },
  { pattern: /\bUP\b/, stateName: 'Uttar Pradesh' },
  { pattern: /\b(madhya\s*pradesh)\b/i, stateName: 'Madhya Pradesh' },
  { pattern: /\bMP\b/, stateName: 'Madhya Pradesh' },
  { pattern: /\b(west\s*bengal|bengal)\b/i, stateName: 'West Bengal' },
  { pattern: /\bWB\b/, stateName: 'West Bengal' },
  { pattern: /\b(odisha|orissa)\b/i, stateName: 'Odisha' },
  { pattern: /\bbihar\b/i, stateName: 'Bihar' },
  { pattern: /\bassam\b/i, stateName: 'Assam' },
  { pattern: /\bjharkhand\b/i, stateName: 'Jharkhand' },
  { pattern: /\bchhattisgarh\b/i, stateName: 'Chhattisgarh' },
  { pattern: /\buttarakhand\b/i, stateName: 'Uttarakhand' },
  { pattern: /\b(himachal\s*pradesh|himachal)\b/i, stateName: 'Himachal Pradesh' },
  { pattern: /\bgoa\b/i, stateName: 'Goa' },
  { pattern: /\bdelhi\b/i, stateName: 'Delhi' },
  { pattern: /\b(jammu\s*(and|&)\s*kashmir|kashmir)\b/i, stateName: 'Jammu and Kashmir' },
  { pattern: /\b(puducherry|pondicherry)\b/i, stateName: 'Puducherry' },
  { pattern: /\bchandigarh\b/i, stateName: 'Chandigarh' },
];

const AMBIGUOUS_DISTRICT_NAMES = new Set([
  'north',
  'south',
  'east',
  'west',
  'central',
  'city',
  'rural',
  'urban',
  'new',
  'old',
  'long',
]);

const ALL_DISTRICTS_SORTED: Array<{ stateName: string; districtName: string; lower: string }> =
  INDIA_STATES_AND_DISTRICTS.flatMap((s) =>
    s.districts
      .filter((d) => d.length >= 4 && !AMBIGUOUS_DISTRICT_NAMES.has(d.toLowerCase()))
      .map((d) => ({ stateName: s.name, districtName: d, lower: d.toLowerCase() }))
  ).sort((a, b) => b.districtName.length - a.districtName.length);

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isGreetingMessage(text: string): boolean {
  return GREETING_REGEX.test(text.trim());
}

export function detectPreferredResponseLanguage(message: string, uiLanguage: string): string {
  if (/[\u0C00-\u0C7F]/.test(message)) return 'te';
  if (/[\u0B80-\u0BFF]/.test(message)) return 'ta';
  if (/[\u0C80-\u0CFF]/.test(message)) return 'kn';
  if (/[\u0D00-\u0D7F]/.test(message)) return 'ml';
  if (/[\u0A80-\u0AFF]/.test(message)) return 'gu';
  if (/[\u0980-\u09FF]/.test(message)) return 'bn';
  if (/[\u0600-\u06FF]/.test(message)) return 'ur';
  if (/[\u0900-\u097F]/.test(message)) return uiLanguage === 'mr' ? 'mr' : 'hi';
  if (ROMAN_TELUGU_REGEX.test(message)) return 'te';
  return LANGUAGE_NAMES[uiLanguage] ? uiLanguage : 'en';
}

export function hasAnySearchFilter(intent: Partial<StructuredIntent>): boolean {
  return Boolean(
    intent.landType ||
      intent.subtype ||
      intent.purpose ||
      intent.cropType ||
      intent.state ||
      intent.district ||
      typeof intent.minBudget === 'number' ||
      typeof intent.maxBudget === 'number' ||
      intent.waterRequired === true ||
      intent.borewellRequired === true ||
      intent.electricityRequired === true ||
      intent.soilType ||
      typeof intent.minimumArea === 'number' ||
      typeof intent.maxArea === 'number'
  );
}

export { classifyGeminiError, sanitizeGeminiError };

export function mapRowToRecommendedListing(row: Record<string, unknown>): RecommendedListing {
  const media = Array.isArray(row.land_media) ? (row.land_media as Record<string, unknown>[]) : [];
  const sortedMedia = [...media].sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));
  const firstImage = sortedMedia.find((m) => m.media_type === 'image');
  const rentalPrice = Number(row.rental_price || 0);
  const paymentFrequency = String(row.payment_frequency || 'monthly');
  const landArea = Number(row.land_area || 0);
  const areaUnit = String(row.area_unit || 'acres');
  const borewell = hasBorewell({
    borewell_available: typeof row.borewell_available === 'boolean' ? row.borewell_available : null,
    water_source: row.water_source ? String(row.water_source) : null,
    additional_facilities: row.additional_facilities ? String(row.additional_facilities) : null,
    description: row.description ? String(row.description) : null,
  });

  return {
    id: String(row.id),
    title: String(row.title || 'Land Listing'),
    state_name: String(row.state_name || ''),
    district_name: String(row.district_name || ''),
    city_village: String(row.city_village || ''),
    land_type: String(row.land_type || 'agricultural'),
    intended_usage: String(row.intended_usage || ''),
    land_area: landArea,
    area_unit: areaUnit,
    area_acres: toAcres(landArea, areaUnit),
    rental_price: rentalPrice,
    monthly_price: toMonthlyPrice(rentalPrice, paymentFrequency),
    payment_frequency: paymentFrequency,
    rental_duration: String(row.rental_duration || ''),
    soil_type: row.soil_type ? String(row.soil_type) : null,
    water_availability: Boolean(row.water_availability) || borewell,
    borewell_available: borewell,
    water_source: row.water_source ? String(row.water_source) : null,
    electricity_availability: Boolean(row.electricity_availability),
    road_accessibility: row.road_accessibility ? String(row.road_accessibility) : null,
    status: String(row.status || 'published'),
    average_rating: Number(row.average_rating || 0),
    review_count: Number(row.review_count || 0),
    description: String(row.description || ''),
    image_url: firstImage?.public_url ? String(firstImage.public_url) : null,
    is_demo: Boolean(row.is_demo),
  };
}

function detectNonSearchIntent(message: string): StructuredIntent['intent'] | null {
  const lower = message.toLowerCase().trim();
  if (isGreetingMessage(message)) return 'greeting';

  if (
    /\b(digital\s*agreement|rental\s*agreement|lease\s*agreement|agreement|create\s*(an?\s*)?(digital\s*)?agreement|download\s*pdf|witness|sign\s*agreement|ఒప్పందం)\b/i.test(
      message
    ) &&
    !/\b(find|show|search|list)\b.*\bland\b/i.test(lower)
  ) {
    return 'agreement_help';
  }

  if (
    /\b(how\s*(to|do\s*i|can\s*i)|steps?\s*to|where\s*(to|can\s*i))\b/i.test(lower) &&
    /\b(add\s*(a\s*)?land|list\s*(my\s*)?land|post\s*(a\s*)?land|listing|rent\s*request|send\s*(a\s*)?request|request\s*land|contact\s*owner|call\s*owner|patta|map|gps|account|login|register|sign\s*up|profile|history|language)\b/i.test(
      lower
    )
  ) {
    return 'app_navigation';
  }

  if (
    /\b(how\s*to\s*(grow|cultivate|start\s*(a\s*)?(poultry|dairy|farm))|cultivation\s*tips|farming\s*tips|farming\s*guide|seed\s*selection|fertilizer|pest\s*control)\b/i.test(
      lower
    )
  ) {
    return 'farming_guide';
  }

  if (/\b(how\s*to\s*start\s*(a\s*)?(shop|warehouse|business)|business\s*tips|business\s*guide)\b/i.test(lower)) {
    return 'business_guide';
  }

  return null;
}

function parseIndianAmount(rawNum: string, unit?: string): number {
  const cleaned = Number(rawNum.replace(/,/g, ''));
  if (!Number.isFinite(cleaned) || cleaned < 0) return 0;
  const u = (unit || '').toLowerCase();
  if (u === 'k' || u === 'thousand') return Math.round(cleaned * 1000);
  if (u === 'lakh' || u === 'lakhs' || u === 'lac' || u === 'lacs' || u === 'l') {
    return Math.round(cleaned * 100000);
  }
  if (u === 'cr' || u === 'crore' || u === 'crores') {
    return Math.round(cleaned * 10000000);
  }
  return Math.round(cleaned);
}

function parseSingleTurnFilters(message: string): Partial<StructuredIntent> {
  const out: Partial<StructuredIntent> = {};
  const lower = message.toLowerCase();

  // Subtypes (also imply landType when unambiguous)
  if (/\b(poultry|broiler|layer|hatchery|chicken|egg|పౌల్ట్రీ)\b/i.test(message)) {
    out.subtype = 'poultry';
    out.landType = 'agricultural';
  } else if (/\b(dairy|cattle|livestock|buffalo|milk|goat|sheep|fodder|డైరీ)\b/i.test(message)) {
    out.subtype = 'dairy';
    out.landType = 'agricultural';
  } else if (/\b(warehouse|warehouses|godown|cold\s*storage|storage\s*yard|logistics|depot|గోడౌన్)\b/i.test(message)) {
    out.subtype = 'warehouse';
    out.landType = 'commercial';
  } else if (/\b(shop|shops|retail|showroom|storefront|outlet|supermarket|pharmacy|దుకాణం)\b/i.test(message)) {
    out.subtype = 'shop';
    out.landType = 'commercial';
  } else if (/\b(horticulture|orchard|mango|coconut|banana|plantation|floriculture|fruit\s*farm)\b/i.test(message)) {
    out.subtype = 'horticulture';
    out.landType = 'agricultural';
  } else if (/\b(organic|polyhouse|greenhouse|hydroponic|nursery|aquaculture|fish\s*farm)\b/i.test(message)) {
    out.subtype = 'organic';
    out.landType = 'agricultural';
  } else if (/\b(paddy|rice|వరి|sugarcane|cotton|wheat|maize|groundnut|chilli|turmeric|vegetable)\b/i.test(message)) {
    out.subtype = 'paddy';
    out.landType = 'agricultural';
  } else if (/\b(commercial\s*plot|industrial\s*plot|factory|workshop|office\s*space)\b/i.test(message)) {
    out.subtype = 'plot';
    out.landType = 'commercial';
  }

  // Explicit landType
  if (!out.landType) {
    if (
      /\b(agricultural|agriculture|agri|farming|farm\s*land|farmland|farms|crop|cultivation|vyavasaya|vyavasayam|polam)\b/i.test(
        message
      ) ||
      /వ్యవసాయ|పొలం|शेती|खेती|कृषि|விவசாய|ಕೃಷಿ/.test(message)
    ) {
      out.landType = 'agricultural';
    } else if (
      /\b(commercial|business\s*land|business\s*plot|industrial|retail)\b/i.test(message) ||
      /వాణిజ్య|व्यावसायिक/.test(message)
    ) {
      out.landType = 'commercial';
    }
  }

  // State matching (check aliases first, then exact dataset state names)
  for (const alias of STATE_ALIASES) {
    if (alias.pattern.test(message)) {
      out.state = alias.stateName;
      break;
    }
  }
  if (!out.state) {
    for (const s of INDIA_STATES_AND_DISTRICTS) {
      if (new RegExp(`\\b${escapeRegex(s.name)}\\b`, 'i').test(message)) {
        out.state = s.name;
        break;
      }
    }
  }

  // District matching
  const candidateDistricts = out.state
    ? ALL_DISTRICTS_SORTED.filter((d) => d.stateName === out.state)
    : ALL_DISTRICTS_SORTED;
  for (const d of candidateDistricts) {
    if (lower.includes(d.lower) && new RegExp(`\\b${escapeRegex(d.lower)}\\b`, 'i').test(lower)) {
      out.district = d.districtName;
      if (!out.state) out.state = d.stateName;
      break;
    }
  }

  // Payment frequency
  if (/\b(per\s*year|yearly|annual|annually|\/yr|\/year|సంవత్సరానికి)\b/i.test(message)) {
    out.budgetFrequency = 'yearly';
  } else if (/\b(per\s*month|monthly|\/mo|\/month|a\s*month|నెలకు)\b/i.test(message)) {
    out.budgetFrequency = 'monthly';
  } else if (/\b(quarterly|per\s*quarter)\b/i.test(message)) {
    out.budgetFrequency = 'quarterly';
  } else if (/\b(half[\s-]*yearly|6\s*months)\b/i.test(message)) {
    out.budgetFrequency = 'half_yearly';
  } else if (/\b(seasonal|per\s*season|crop\s*season)\b/i.test(message)) {
    out.budgetFrequency = 'seasonal';
  }

  // Budget parsing
  const betweenMatch = message.match(
    /(?:between|from)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k|thousand|lakhs?|lacs?|crores?|cr)?\s*(?:to|and|-|–)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k|thousand|lakhs?|lacs?|crores?|cr)?/i
  );
  if (betweenMatch) {
    const a = parseIndianAmount(betweenMatch[1], betweenMatch[2]);
    const b = parseIndianAmount(betweenMatch[3], betweenMatch[4]);
    if (a > 0 || b > 0) {
      out.minBudget = Math.min(a, b);
      out.maxBudget = Math.max(a, b);
    }
  } else {
    const maxMatch = message.match(
      /(?:under|below|less\s*than|up\s*to|upto|max(?:imum)?|within|budget\s*(?:of|is)?|లోపు)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k|thousand|lakhs?|lacs?|crores?|cr)?/i
    );
    if (maxMatch) {
      const val = parseIndianAmount(maxMatch[1], maxMatch[2]);
      if (val > 0) out.maxBudget = val;
    } else {
      const suffixMax = message.match(
        /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(k|thousand|lakhs?|lacs?|crores?|cr)?(?:\s*(?:or\s*less|max|below|under|లోపు))?/i
      );
      if (suffixMax) {
        const val = parseIndianAmount(suffixMax[1], suffixMax[2]);
        if (val > 0) out.maxBudget = val;
      } else {
        const minMatch = message.match(
          /(?:above|over|more\s*than|min(?:imum)?|at\s*least|starting\s*(?:at|from))\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k|thousand|lakhs?|lacs?|crores?|cr)?/i
        );
        if (minMatch) {
          const val = parseIndianAmount(minMatch[1], minMatch[2]);
          if (val > 0) out.minBudget = val;
        }
      }
    }
  }

  // Area parsing (convert hectares to acres if mentioned)
  const areaRange = message.match(
    /(?:between|from)?\s*(\d+(?:\.\d+)?)\s*(?:to|-|–)\s*(\d+(?:\.\d+)?)\s*(acres?|ac\b|hectares?|ha\b|ఎకరాలు|ఎకరం)/i
  );
  if (areaRange) {
    const unit = areaRange[3].toLowerCase().startsWith('h') ? 'hectares' : 'acres';
    out.minimumArea = toAcres(Number(areaRange[1]), unit);
    out.maxArea = toAcres(Number(areaRange[2]), unit);
  } else {
    const singleArea = message.match(
      /(?:(under|below|less\s*than|max|up\s*to)\s*)?(\d+(?:\.\d+)?)\+?\s*(acres?|ac\b|hectares?|ha\b|ఎకరాలు|ఎకరం|ekaralu|ekaram)/i
    );
    if (singleArea) {
      const num = Number(singleArea[2]);
      const unit = singleArea[3].toLowerCase().startsWith('h') ? 'hectares' : 'acres';
      const acres = toAcres(num, unit);
      if (acres > 0) {
        if (singleArea[1]) {
          out.maxArea = acres;
        } else {
          out.minimumArea = acres;
        }
      }
    }
  }

  // Utilities
  if (/\b(bore\s*well|borewell|tube\s*well|tubewell)\b/i.test(message) || /బోరు/.test(message)) {
    out.borewellRequired = true;
    out.waterRequired = true;
  } else if (/\b(water|irrigation|canal|river|drip|నీరు|నీటి)\b/i.test(message)) {
    out.waterRequired = true;
  }

  if (/\b(electricity|electric|power|current|3[\s-]*phase|three[\s-]*phase|కరెంట్|విద్యుత్)\b/i.test(message)) {
    out.electricityRequired = true;
  }

  // Soil type
  const soilMatch = message.match(/\b(black|red|alluvial|loamy|clay|sandy|laterite)\s*(?:cotton\s*)?soil\b/i);
  if (soilMatch) {
    out.soilType = soilMatch[1].toLowerCase();
  }

  return out;
}

export function parseIntentFallback(
  userMessage: string,
  conversationHistory: ChatHistoryItem[] = []
): StructuredIntent {
  const nonSearch = detectNonSearchIntent(userMessage);
  if (nonSearch === 'greeting' || nonSearch === 'agreement_help' || nonSearch === 'app_navigation') {
    return { intent: nonSearch, missingClarifications: [] };
  }

  const currentFilters = parseSingleTurnFilters(userMessage);
  const currentHasFilters = hasAnySearchFilter(currentFilters);

  if ((nonSearch === 'farming_guide' || nonSearch === 'business_guide') && !currentHasFilters) {
    return { intent: nonSearch, missingClarifications: [] };
  }

  const currentLooksLikeSearch =
    currentHasFilters ||
    /\b(find|show|search|list|browse|available|looking\s*for|need|want|rent|lease|land|lands|plot|plots|property|properties|bhoomi|భూమి|భూములు|kavali)\b/i.test(
      userMessage
    );

  // Merge contiguous prior user search turns so follow-ups ("In Andhra Pradesh", "Under ₹20,000", "With borewell") stack cleanly
  const merged: Partial<StructuredIntent> = {};
  if (currentLooksLikeSearch && conversationHistory.length > 0) {
    const priorUserMessages: string[] = [];
    for (let i = conversationHistory.length - 1; i >= 0; i--) {
      const item = conversationHistory[i];
      if (item.role !== 'user') continue;
      const priorNonSearch = detectNonSearchIntent(item.content);
      if (priorNonSearch) break;
      const priorFilters = parseSingleTurnFilters(item.content);
      if (!hasAnySearchFilter(priorFilters)) break;
      priorUserMessages.unshift(item.content);
      if (priorUserMessages.length >= 6) break;
    }

    for (const prevText of priorUserMessages) {
      const prevFilters = parseSingleTurnFilters(prevText);
      applyFilterOverlay(merged, prevFilters);
    }
  }

  applyFilterOverlay(merged, currentFilters);

  if (currentLooksLikeSearch && hasAnySearchFilter(merged)) {
    return {
      intent: 'land_search',
      ...merged,
      missingClarifications: [],
    };
  }

  if (/\b(find|show|search|available|browse)\s+(all\s+)?(land|lands|listings|properties)\b/i.test(userMessage)) {
    return { intent: 'land_search', missingClarifications: [] };
  }

  if (nonSearch) {
    return { intent: nonSearch, missingClarifications: [] };
  }

  return { intent: 'general', missingClarifications: [] };
}

function applyFilterOverlay(target: Partial<StructuredIntent>, next: Partial<StructuredIntent>) {
  if (next.landType && target.landType && next.landType !== target.landType) {
    delete target.subtype;
    delete target.purpose;
    delete target.cropType;
    delete target.soilType;
  }
  if (next.state && target.state && next.state !== target.state && !next.district) {
    delete target.district;
  }
  Object.assign(target, next);
}

export async function extractStructuredIntent(
  userMessage: string,
  conversationHistory: ChatHistoryItem[] = []
): Promise<StructuredIntent> {
  if (isGreetingMessage(userMessage)) {
    return { intent: 'greeting', missingClarifications: [] };
  }

  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const historyText = conversationHistory
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const combinedInput = historyText
    ? `Recent Conversation:\n${historyText}\n\nLatest User Message:\n${userMessage}`
    : userMessage;

  const { interaction: extraction } = await createGeminiInteractionWithFallback({
    label: 'AI Guru Intent',
    preferFastModel: true,
    maxRetries: 3,
    params: {
      input: combinedInput,
    system_instruction: `You are Bhoomi NLP Extractor. Extract structured parameters from the user's latest message (combining active search filters from the recent conversation when the user writes a follow-up like "in Andhra Pradesh", "under 20,000", or "with borewell").
Rules:
- Understand all 10 Indian languages plus transliterated input (e.g., Telugu "నాకు వ్యవసాయ భూమి కావాలి." and Roman Telugu "Naku agriculture land kavali." -> intent: "land_search", landType: "agricultural").
- intent = "greeting" only when the latest message is purely a greeting.
- intent = "land_search" when the user wants land suggestions, availability, rent options, or refines a previous land search.
- intent = "farming_guide" for general cultivation questions without asking to search listings.
- intent = "business_guide" for general commercial business startup questions.
- intent = "agreement_help" for digital rental agreement questions (creating, printing, signing offline).
- intent = "app_navigation" for how-to questions about using Bhoomi (adding a listing, sending a rent request, contacting owners, language, etc.).
- intent = "general" otherwise.
- If the latest message is a greeting, agreement_help, or app_navigation, omit land search filters.
- Normalize Indian currency values ("20k" -> 20000, "1.5 lakh" -> 150000). Default budgetFrequency to "monthly" when unclear or omit it.
- Convert land areas in hectares to acres (1 hectare = 2.47 acres).
- Set subtype to one of: "paddy", "poultry", "dairy", "horticulture", "organic", "shop", "warehouse", "plot" when applicable.
- Set borewellRequired: true when the user mentions borewell, bore well, tubewell, or బోరు.
- Omit fields that are not mentioned or not applicable (do not output nulls).`,
    store: false,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          intent: {
            type: 'string',
            enum: [
              'greeting',
              'land_search',
              'farming_guide',
              'business_guide',
              'agreement_help',
              'app_navigation',
              'general',
            ],
          },
          landType: { type: 'string', enum: ['agricultural', 'commercial'] },
          subtype: { type: 'string' },
          purpose: { type: 'string' },
          cropType: { type: 'string' },
          rentalDuration: { type: 'string' },
          state: { type: 'string' },
          district: { type: 'string' },
          minBudget: { type: 'number' },
          maxBudget: { type: 'number' },
          budgetFrequency: {
            type: 'string',
            enum: ['monthly', 'quarterly', 'half_yearly', 'yearly', 'seasonal'],
          },
          experienceLevel: {
            type: 'string',
            enum: ['beginner', 'intermediate', 'experienced'],
          },
          waterRequired: { type: 'boolean' },
          borewellRequired: { type: 'boolean' },
          electricityRequired: { type: 'boolean' },
          soilType: { type: 'string' },
          minimumArea: { type: 'number' },
          maxArea: { type: 'number' },
          missingClarifications: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['intent'],
      },
    },
    },
  });

  const rawText = (extraction.output_text || '{}')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed = JSON.parse(rawText);
  return structuredIntentSchema.parse(parsed);
}

function resolveStateAndDistrictLoose(
  stateInput?: string | null,
  districtInput?: string | null
): { state?: StateItem; district?: DistrictItem } {
  const direct = findStateAndDistrict(stateInput, districtInput);
  if (direct.state) return direct;
  if (districtInput) {
    const dNorm = districtInput.trim().toLowerCase();
    for (const s of INDIA_STATES_AND_DISTRICTS) {
      const list = getDistrictsByStateId(s.id);
      const found = list.find(
        (d) => d.id.toLowerCase() === dNorm || d.name.toLowerCase() === dNorm
      );
      if (found) return { state: s, district: found };
    }
  }
  return direct;
}

export async function queryMatchingListings(
  supabase: SupabaseClient | null,
  intentData: StructuredIntent
): Promise<{
  listings: RecommendedListing[];
  totalMatches: number;
  dbConfigured: boolean;
  filterSummary: Record<string, unknown>;
}> {
  const { state, district } = resolveStateAndDistrictLoose(intentData.state, intentData.district);
  const filterSummary: Record<string, unknown> = {
    landType: intentData.landType ?? null,
    subtype: intentData.subtype ?? null,
    purpose: intentData.purpose ?? null,
    cropType: intentData.cropType ?? null,
    rentalDuration: intentData.rentalDuration ?? null,
    state: state?.name ?? intentData.state ?? null,
    district: district?.name ?? intentData.district ?? null,
    minBudget: intentData.minBudget ?? null,
    maxBudget: intentData.maxBudget ?? null,
    budgetFrequency: intentData.budgetFrequency ?? (intentData.maxBudget || intentData.minBudget ? 'monthly' : null),
    waterRequired: intentData.waterRequired ?? null,
    borewellRequired: intentData.borewellRequired ?? null,
    electricityRequired: intentData.electricityRequired ?? null,
    soilType: intentData.soilType ?? null,
    minimumArea: intentData.minimumArea ?? null,
    maxArea: intentData.maxArea ?? null,
  };

  if (!supabase) {
    return { listings: [], totalMatches: 0, dbConfigured: false, filterSummary };
  }

  const demoModeEnabled = await getDemoModeEnabled(supabase);

  const buildQuery = (includeDemo: boolean, includeMedia: boolean, includeBorewell: boolean) => {
    const selectClause = [
      'id, title, state_id, state_name, district_id, district_name, city_village, land_type, intended_usage',
      'land_area, area_unit, rental_price, payment_frequency, rental_duration, soil_type',
      'water_availability, water_source, electricity_availability, road_accessibility, additional_facilities',
      'status, average_rating, review_count, description',
      includeBorewell ? 'borewell_available' : null,
      includeDemo ? 'is_demo' : null,
      includeMedia ? 'land_media(public_url, media_type, sort_order)' : null,
    ]
      .filter(Boolean)
      .join(', ');

    let query = supabase
      .from('land_listings')
      .select(selectClause)
      .in('status', ['published', 'rented'])
      .limit(250);

    if (includeDemo && !demoModeEnabled) {
      query = query.eq('is_demo', false);
    }
    if (intentData.landType) query = query.eq('land_type', intentData.landType);
    if (state) query = query.eq('state_id', state.id);
    if (district) query = query.eq('district_id', district.id);
    return query;
  };

  let includeDemo = true;
  let includeMedia = true;
  let includeBorewell = true;
  let { data, error } = await buildQuery(includeDemo, includeMedia, includeBorewell);

  for (let attempt = 0; attempt < 3 && error; attempt++) {
    const msg = error.message || '';
    let retry = false;
    if (msg.includes('is_demo') && includeDemo) {
      includeDemo = false;
      retry = true;
    }
    if (msg.includes('land_media') && includeMedia) {
      includeMedia = false;
      retry = true;
    }
    if (msg.includes('borewell_available') && includeBorewell) {
      includeBorewell = false;
      retry = true;
    }
    if (!retry) break;
    const retryRes = await buildQuery(includeDemo, includeMedia, includeBorewell);
    data = retryRes.data;
    error = retryRes.error;
  }

  if (error) {
    console.error('AI listing query error:', error.message);
    return { listings: [], totalMatches: 0, dbConfigured: true, filterSummary };
  }

  const rows = (data || []) as unknown as Record<string, unknown>[];
  const minMonthly =
    typeof intentData.minBudget === 'number'
      ? toMonthlyPrice(intentData.minBudget, intentData.budgetFrequency || 'monthly')
      : null;
  const maxMonthly =
    typeof intentData.maxBudget === 'number'
      ? toMonthlyPrice(intentData.maxBudget, intentData.budgetFrequency || 'monthly')
      : null;

  const filtered = rows
    .filter((row) => {
      if (!state && intentData.state) {
        if (!String(row.state_name || '').toLowerCase().includes(intentData.state.toLowerCase())) {
          return false;
        }
      }
      if (!district && intentData.district) {
        if (!String(row.district_name || '').toLowerCase().includes(intentData.district.toLowerCase())) {
          return false;
        }
      }
      return true;
    })
    .map(mapRowToRecommendedListing)
    .filter((mapped) => {
      if (minMonthly !== null && mapped.monthly_price < minMonthly) return false;
      if (maxMonthly !== null && mapped.monthly_price > maxMonthly) return false;
      if (typeof intentData.minimumArea === 'number' && mapped.area_acres < intentData.minimumArea) return false;
      if (typeof intentData.maxArea === 'number' && mapped.area_acres > intentData.maxArea) return false;
      if (intentData.borewellRequired === true && !mapped.borewell_available) return false;
      if (intentData.waterRequired === true && !mapped.water_availability) return false;
      if (intentData.electricityRequired === true && !mapped.electricity_availability) return false;
      if (intentData.soilType && intentData.soilType.trim()) {
        const sTarget = intentData.soilType.toLowerCase().trim();
        const sVal = `${mapped.soil_type || ''} ${mapped.description}`.toLowerCase();
        if (!sVal.includes(sTarget)) return false;
      }
      if (intentData.subtype && intentData.subtype.trim()) {
        if (!matchesSubtype(mapped, intentData.subtype)) return false;
      } else {
        const usageSearch = intentData.purpose || intentData.cropType;
        if (usageSearch && usageSearch.trim().length > 1) {
          if (!matchesUsageOrPurpose(mapped, usageSearch)) return false;
        }
      }
      if (intentData.rentalDuration && intentData.rentalDuration.trim().length > 1) {
        if (!mapped.rental_duration.toLowerCase().includes(intentData.rentalDuration.toLowerCase())) {
          return false;
        }
      }
      return true;
    });

  filtered.sort((a, b) => {
    const aAvail = a.status === 'published' ? 0 : 1;
    const bAvail = b.status === 'published' ? 0 : 1;
    if (aAvail !== bAvail) return aAvail - bAvail;
    const aDemo = a.is_demo ? 1 : 0;
    const bDemo = b.is_demo ? 1 : 0;
    if (aDemo !== bDemo) return aDemo - bDemo;
    return a.monthly_price - b.monthly_price;
  });

  return {
    listings: filtered.slice(0, 6),
    totalMatches: filtered.length,
    dbConfigured: true,
    filterSummary,
  };
}

export async function generateGroundedResponse(params: {
  userMessage: string;
  language: string;
  structuredIntent: StructuredIntent;
  listings: RecommendedListing[];
  totalMatches: number;
  dbConfigured: boolean;
  filterSummary: Record<string, unknown>;
  conversationHistory?: ChatHistoryItem[];
}): Promise<{ text: string; modelUsed: string; usedFallbackModel: boolean }> {
  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const targetLangName = LANGUAGE_NAMES[params.language] || 'English';

  const historySnippet = (params.conversationHistory || [])
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Bhoomi AI Guru'}: ${m.content}`)
    .join('\n');

  const promptContext = JSON.stringify(
    {
      userMessage: params.userMessage,
      targetResponseLanguage: targetLangName,
      extractedParameters: params.structuredIntent,
      backendSearchExecuted:
        params.structuredIntent.intent === 'land_search' || hasAnySearchFilter(params.structuredIntent),
      databaseConfigured: params.dbConfigured,
      appliedFilters: params.filterSummary,
      totalMatchingListings: params.totalMatches,
      matchingDatabaseListings: params.listings,
    },
    null,
    2
  );

  const systemInstruction = `You are "Bhoomi AI Guru", a warm, rural-friendly, multilingual assistant for Bhoomi – Land Rental Application (India's agricultural & commercial land rental platform).

MANDATORY RULES:
1. ALWAYS respond entirely in ${targetLangName}. Keep explanations simple, clear, and farmer-friendly. Avoid heavy markdown symbols like asterisks.
2. STRICT REAL DATA POLICY:
   - NEVER invent, fabricate, or guess land listings, prices, owner names, phone numbers, ratings, or locations.
   - NEVER describe any listing as "Verified", and NEVER mention Patta/ownership verification uploads, interactive maps/GPS coordinates, or online digital agreement acceptance/e-signatures.
   - When backendSearchExecuted is true:
     * If matchingDatabaseListings is non-empty, mention totalMatchingListings and summarize ONLY the listings present in matchingDatabaseListings (monthly_price normalized per month, area_acres, district/state, intended_usage, availability status Available vs Rented, and water/borewell/electricity).
     * Clearly label any listing with is_demo: true as a "Demo Listing".
     * Explain concisely that the user can click "View Details" on any card to inspect the property, call the owner directly (after signing in), or click "Send Rent Request".
     * If matchingDatabaseListings is empty: clearly state that no matching listings were found in the Bhoomi database for those exact filters, note which filters were applied, and suggest relaxing a filter (such as budget, district, borewell, or minimum area).
3. DIGITAL AGREEMENTS:
   - Explain that users can create a Digital Agreement anytime from the Digital Agreement page (standalone or linked to a rental request), save as Draft or Created, download/print the PDF, and have both parties plus two witnesses sign the printed copy offline. Mention that demo agreements are marked "DEMO – NOT A LEGAL AGREEMENT".
4. FARMING, BUSINESS & NAVIGATION:
   - For farming_guide or business_guide, share concise, practical step-by-step advice clearly labeled as general guidance.
   - For app_navigation, guide users accurately using Bhoomi's real pages: Home, Search, Add Land Listing, My Listings, Rent Request, Digital Agreement, History, and Profile.
5. Keep replies concise and helpful (under 220 words for typical queries).`;

  const inputPrompt = historySnippet
    ? `Recent Conversation:\n${historySnippet}\n\nCurrent Request Context:\n${promptContext}`
    : `Current Request Context:\n${promptContext}`;

  const { interaction: response, modelUsed, usedFallbackModel } =
    await createGeminiInteractionWithFallback({
      label: 'AI Guru Reply',
      preferFastModel: false,
      maxRetries: 3,
      params: {
        input: inputPrompt,
        system_instruction: systemInstruction,
        store: false,
        generation_config: { thinking_level: 'low' },
      },
    });

  return {
    text:
      response.output_text?.trim() ||
      'I could not generate a response right now. Please try again.',
    modelUsed,
    usedFallbackModel,
  };
}

function describeFiltersEnglish(f: Record<string, unknown>): string {
  const parts: string[] = [];
  if (f.subtype) parts.push(`${String(f.subtype)} properties`);
  else if (f.landType) parts.push(`${String(f.landType)} lands`);
  else parts.push('lands');
  if (f.district && f.state) parts.push(`in ${String(f.district)}, ${String(f.state)}`);
  else if (f.state) parts.push(`in ${String(f.state)}`);
  if (typeof f.maxBudget === 'number') {
    parts.push(`under ₹${f.maxBudget.toLocaleString('en-IN')} / ${String(f.budgetFrequency || 'month')}`);
  }
  if (typeof f.minBudget === 'number') {
    parts.push(`from ₹${f.minBudget.toLocaleString('en-IN')} / ${String(f.budgetFrequency || 'month')}`);
  }
  if (typeof f.minimumArea === 'number') {
    parts.push(`at least ${f.minimumArea} acres`);
  }
  if (f.borewellRequired === true) parts.push('with borewell');
  else if (f.waterRequired === true) parts.push('with water');
  if (f.electricityRequired === true) parts.push('with electricity');
  if (f.soilType) parts.push(`${String(f.soilType)} soil`);
  return parts.join(' ');
}

function describeFiltersTelugu(f: Record<string, unknown>): string {
  const parts: string[] = [];
  if (f.state) parts.push(`${String(f.state)} లో`);
  if (f.subtype === 'poultry') parts.push('పౌల్ట్రీ');
  else if (f.subtype === 'dairy') parts.push('డైరీ');
  else if (f.subtype === 'warehouse') parts.push('గోడౌన్/వేర్‌హౌస్');
  else if (f.subtype === 'shop') parts.push('షాపు');
  else if (f.landType === 'agricultural') parts.push('వ్యవసాయ');
  else if (f.landType === 'commercial') parts.push('వాణిజ్య');
  parts.push('భూములు');
  if (typeof f.maxBudget === 'number') {
    parts.push(`(నెలకు ₹${f.maxBudget.toLocaleString('en-IN')} లోపు)`);
  }
  if (typeof f.minimumArea === 'number') {
    parts.push(`(కనీసం ${f.minimumArea} ఎకరాలు)`);
  }
  if (f.borewellRequired === true) parts.push('(బోరు సదుపాయంతో)');
  return parts.join(' ');
}

export function buildFallbackReply(params: {
  userMessage: string;
  language: string;
  structuredIntent: StructuredIntent;
  listings: RecommendedListing[];
  totalMatches: number;
  dbConfigured: boolean;
  filterSummary: Record<string, unknown>;
}): string {
  const isTe = params.language === 'te';
  const lower = params.userMessage.toLowerCase();
  const intent = params.structuredIntent.intent;

  if (intent === 'greeting') {
    return isTe
      ? 'నమస్కారం! నేను భూమి AI గురు. వ్యవసాయ లేదా వాణిజ్య భూములను వెతకడానికి, అద్దె అభ్యర్థనలు పంపడానికి, లేదా డిజిటల్ ఒప్పందం తయారు చేయడానికి నేను సహాయం చేయగలను. మీకు ఎలాంటి భూమి కావాలి?'
      : 'Hello! Welcome to Bhoomi – Land Rental Application. I can help you find agricultural or commercial lands across India, check budget or borewell options, send rent requests, and create digital rental agreements. What would you like to look for today?';
  }

  if (intent === 'agreement_help') {
    return isTe
      ? 'డిజిటల్ ఒప్పందం తయారు చేయడం చాలా సులభం:\n1. పై మెనూలో Digital Agreement పేజీకి వెళ్లండి (ముందుగా సైన్ ఇన్ చేయండి).\n2. Create Agreement పై క్లిక్ చేసి, అద్దె అభ్యర్థనను ఎంచుకోండి లేదా స్వతంత్ర ఒప్పందం కోసం వివరాలను నింపండి.\n3. యజమాని, అద్దెదారు పేర్లు, ఫోన్ నంబర్లు, అద్దె మొత్తం, డిపాజిట్ మరియు తేదీలను నమోదు చేయండి.\n4. Draft లేదా Created గా సేవ్ చేసి, PDF డౌన్‌లోడ్ లేదా ప్రింట్ తీసుకోండి.\n5. ప్రింట్ చేసిన కాపీపై యజమాని, అద్దెదారు మరియు ఇద్దరు సాక్షులు సంతకం చేయాలి.'
      : 'To create a Digital Agreement on Bhoomi:\n1. Sign in and open the Digital Agreement page from the top menu.\n2. Click Create Agreement and either pick a rental request to auto-fill details or create a standalone custom agreement.\n3. Enter the owner and seeker names, contact numbers, rental amount, security deposit, dates, and terms (you can click Insert Standard Template).\n4. Save it as a Draft or Created agreement, then preview, print, or download the PDF.\n5. Both parties and two witnesses should review and sign the printed document offline.';
  }

  if (intent === 'app_navigation') {
    if (/\b(rent\s*request|send\s*(a\s*)?request|request\s*land)\b/i.test(lower)) {
      return isTe
        ? 'అద్దె అభ్యర్థన పంపే విధానం:\n1. Search పేజీలో మీకు నచ్చిన భూమిని ఎంచుకుని View Details పై క్లిక్ చేయండి.\n2. Send Rent Request బటన్ నొక్కండి (సైన్ ఇన్ అవసరం).\n3. వ్యవధి, ప్రారంభ తేదీ, ఉద్దేశ్యం మరియు సందేశం నమోదు చేసి Submit చేయండి.\n4. మీ అభ్యర్థన స్థితిని మరియు యజమాని సమాధానాన్ని Rent Request పేజీలో చూడవచ్చు.'
        : 'To send a rent request on Bhoomi:\n1. Open the Search page and click View Details on a land listing you like.\n2. Sign in if prompted, then click Send Rent Request.\n3. Enter your proposed duration, start date, intended purpose, optional rent offer, and message, then submit.\n4. Track owner responses and updates (Pending, Accepted, or Rejected) anytime in the Rent Request page.';
    }
    if (/\b(add\s*(a\s*)?land|list\s*(my\s*)?land|post\s*(a\s*)?land|listing)\b/i.test(lower)) {
      return isTe
        ? 'మీ భూమిని చేర్చే విధానం:\n1. సైన్ ఇన్ చేసి మెనూలో Add Land Listing పై క్లిక్ చేయండి.\n2. శీర్షిక, రాష్ట్రం, జిల్లా, గ్రామం, భూమి రకం, విస్తీర్ణం, నెలవారీ అద్దె మరియు బోరు/నీరు/విద్యుత్ వివరాలను నమోదు చేయండి.\n3. ఫోటోలు లేదా చిన్న వీడియోను అప్‌లోడ్ చేసి పబ్లిష్ చేయండి.\n4. తర్వాత My Listings పేజీ నుండి మార్పులు లేదా Rented/Available స్థితిని మార్చుకోవచ్చు.'
        : 'To add a land listing on Bhoomi:\n1. Sign in and click Add Land Listing in the navigation menu.\n2. Fill in the title, contact details, state, district, village/city, address, land type, area, monthly rent, and facilities (water, borewell, electricity, road access).\n3. Upload land photos or a short video, then save and publish.\n4. Manage availability (Available, Rented, or Unpublished) anytime from My Listings.';
    }
    return isTe
      ? 'భూమిలో మీరు Search ద్వారా భూములను వెతకవచ్చు, Add Land Listing ద్వారా మీ భూమిని చేర్చవచ్చు, Rent Request ద్వారా అభ్యర్థనలను నిర్వహించవచ్చు, మరియు Digital Agreement ద్వారా అద్దె ఒప్పందాలను PDF గా డౌన్‌లోడ్ చేసుకోవచ్చు.'
      : 'You can use the top menu to browse lands in Search, post your property in Add Land Listing, manage inquiries in Rent Request, draft printable PDFs in Digital Agreement, or review past activity in History.';
  }

  if (intent === 'land_search' || hasAnySearchFilter(params.structuredIntent)) {
    if (!params.dbConfigured) {
      return isTe
        ? 'ప్రస్తుతం డేటాబేస్ కనెక్షన్ అందుబాటులో లేదు. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.'
        : 'The Bhoomi database is currently unavailable. Please try again shortly or browse from the Search page.';
    }

    if (params.listings.length === 0) {
      const desc = isTe
        ? describeFiltersTelugu(params.filterSummary)
        : describeFiltersEnglish(params.filterSummary);
      return isTe
        ? `${desc} కోసం ప్రస్తుతం సరిపోయే భూములు కనబడలేదు. దయచేసి బడ్జెట్ పెంచడం, జిల్లా/రాష్ట్రం మార్చడం లేదా ఎకరాల పరిమితిని తగ్గించడం ద్వారా మళ్లీ ప్రయత్నించండి.`
        : `No matching listings were found in the Bhoomi database for ${desc}. Try increasing your monthly budget, broadening the state/district, lowering the minimum area, or checking the Search page with fewer filters.`;
    }

    const desc = isTe
      ? describeFiltersTelugu(params.filterSummary)
      : describeFiltersEnglish(params.filterSummary);
    const lines = params.listings.slice(0, 5).map((l, idx) => {
      const demoTag = l.is_demo ? ' [Demo Listing]' : '';
      const statusTag = l.status === 'rented' ? ' (Rented)' : '';
      const utils = [
        l.borewell_available ? 'Borewell' : l.water_availability ? 'Water' : null,
        l.electricity_availability ? 'Electricity' : null,
      ]
        .filter(Boolean)
        .join(', ');
      return `${idx + 1}. ${l.title}${demoTag}${statusTag} — ${l.district_name}, ${l.state_name} | ₹${l.monthly_price.toLocaleString('en-IN')}/month | ${Number(l.area_acres.toFixed(2))} acres${utils ? ` | ${utils}` : ''}`;
    });

    if (isTe) {
      return `${desc} కోసం మొత్తం ${params.totalMatches} భూములు లభించాయి. మొదటి ${lines.length} ఎంపికలు ఇక్కడ ఉన్నాయి:\n\n${lines.join('\n')}\n\nపూర్తి వివరాల కోసం మరియు అద్దె అభ్యర్థన పంపడానికి క్రింది కార్డ్‌లపై View Details పై క్లిక్ చేయండి.`;
    }

    const showingNote =
      params.totalMatches > lines.length
        ? `Found ${params.totalMatches} matching listings for ${desc}. Showing the top ${params.listings.length} cards below (summary of ${lines.length}):`
        : `Found ${params.totalMatches} matching listing${params.totalMatches === 1 ? '' : 's'} for ${desc}:`;

    return `${showingNote}\n\n${lines.join('\n')}\n\nClick View Details on any card below to inspect the property, call the owner, or send a rent request.`;
  }

  return isTe
    ? 'మీకు ఏ రాష్ట్రం/జిల్లాలో, ఎంత బడ్జెట్‌లో, ఎలాంటి భూమి (వ్యవసాయ, పౌల్ట్రీ, షాపు, వేర్‌హౌస్) కావాలో చెప్పండి. లేదా క్రింది సూచించిన ప్రశ్నలలో ఒకదానిని ఎంచుకోండి.'
    : 'I can help you search real listings on Bhoomi! Try asking for a land type, state, monthly budget, area in acres, or borewell availability — for example, "Find agricultural land in Andhra Pradesh" or "Show lands under ₹20,000 per month".';
}
