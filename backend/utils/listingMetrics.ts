export function toMonthlyPrice(price: number | string | null | undefined, frequency?: string | null): number {
  const num = Number(price);
  if (!Number.isFinite(num) || num < 0) return 0;
  const freq = String(frequency || 'monthly').toLowerCase().trim();
  switch (freq) {
    case 'monthly':
      return num;
    case 'quarterly':
      return Math.round(num / 3);
    case 'half_yearly':
    case 'half-yearly':
    case 'seasonal':
      return Math.round(num / 6);
    case 'yearly':
    case 'annual':
      return Math.round(num / 12);
    default:
      return num;
  }
}

export function toAcres(area: number | string | null | undefined, unit?: string | null): number {
  const num = Number(area);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const u = String(unit || 'acres').toLowerCase().trim();
  switch (u) {
    case 'acres':
    case 'acre':
      return num;
    case 'hectares':
    case 'hectare':
      return Number((num * 2.47105).toFixed(4));
    case 'cents':
    case 'cent':
      return Number((num * 0.01).toFixed(4));
    case 'gunthas':
    case 'guntha':
      return Number((num * 0.025).toFixed(4));
    case 'sq_ft':
    case 'sqft':
      return Number((num / 43560).toFixed(4));
    case 'sq_yards':
    case 'sqyards':
      return Number((num / 4840).toFixed(4));
    case 'bigha':
      return Number((num * 0.619).toFixed(4));
    default:
      return num;
  }
}

export function hasBorewell(listing: {
  borewell_available?: boolean | null;
  water_source?: string | null;
  additional_facilities?: string | null;
  description?: string | null;
}): boolean {
  if (listing.borewell_available === true) return true;
  const haystack = [
    listing.water_source || '',
    listing.additional_facilities || '',
    listing.description || '',
  ]
    .join(' ')
    .toLowerCase();
  return /\bbore\s*well|\bborewell|\btube\s*well|\btubewell/i.test(haystack);
}

export function normalizeAgreementStatus(row: {
  status?: string | null;
  content_json?: Record<string, unknown> | null;
}): 'draft' | 'created' {
  const raw = String(row.status || '').toLowerCase().trim();
  const docStatus =
    row.content_json && typeof row.content_json === 'object'
      ? String((row.content_json as Record<string, unknown>).document_status || '').toLowerCase().trim()
      : '';
  if (docStatus === 'created') return 'created';
  if (docStatus === 'draft') return 'draft';
  if (raw === 'draft') return 'draft';
  return 'created';
}

export const SUBTYPE_LAND_TYPE: Record<string, 'agricultural' | 'commercial'> = {
  paddy: 'agricultural',
  poultry: 'agricultural',
  dairy: 'agricultural',
  horticulture: 'agricultural',
  organic: 'agricultural',
  shop: 'commercial',
  warehouse: 'commercial',
  plot: 'commercial',
};

export const SUBTYPE_KEYWORDS: Record<string, string[]> = {
  paddy: ['paddy', 'rice', 'crop', 'farming', 'cultivation', 'sugarcane', 'cotton', 'wheat', 'maize', 'groundnut', 'chilli', 'vegetable', 'turmeric'],
  poultry: ['poultry', 'broiler', 'layer', 'hatchery', 'chicken', 'egg'],
  dairy: ['dairy', 'cattle', 'livestock', 'milk', 'buffalo', 'goat', 'sheep', 'fodder'],
  horticulture: ['horticulture', 'orchard', 'mango', 'coconut', 'banana', 'fruit', 'flower', 'floriculture', 'jasmine', 'plantation', 'coffee', 'spice', 'arecanut', 'tea'],
  organic: ['organic', 'greenhouse', 'polyhouse', 'hydroponic', 'nursery', 'aquaculture', 'fish'],
  shop: ['shop', 'retail', 'showroom', 'store', 'outlet', 'commercial shop', 'market', 'supermarket', 'pharmacy', 'clinic'],
  warehouse: ['warehouse', 'godown', 'cold storage', 'logistics', 'depot', 'distribution', 'storage yard', 'industrial storage'],
  plot: ['commercial plot', 'plot', 'office', 'yard', 'highway', 'industrial', 'factory', 'workshop', 'parking', 'truck', 'showroom plot', 'complex'],
};

export function matchesSubtype(
  listing: { intended_usage?: string | null; title?: string | null; description?: string | null; land_type?: string | null },
  subtypeRaw: string
): boolean {
  const sub = subtypeRaw.toLowerCase().trim();
  if (!sub) return true;
  const expectedType = SUBTYPE_LAND_TYPE[sub];
  if (expectedType && listing.land_type && listing.land_type.toLowerCase() !== expectedType) {
    return false;
  }
  const haystack = [listing.intended_usage || '', listing.title || '', listing.description || '']
    .join(' ')
    .toLowerCase();
  const keywords = SUBTYPE_KEYWORDS[sub];
  if (keywords) {
    return keywords.some((kw) => haystack.includes(kw));
  }
  return haystack.includes(sub);
}

export function matchesUsageOrPurpose(
  listing: { intended_usage?: string | null; title?: string | null; description?: string | null },
  termRaw: string
): boolean {
  const term = termRaw.toLowerCase().trim();
  if (!term) return true;
  const haystack = [listing.intended_usage || '', listing.title || '', listing.description || '']
    .join(' ')
    .toLowerCase();
  if (haystack.includes(term)) return true;
  if (term === 'farming' || term === 'farm' || term === 'agriculture') {
    return SUBTYPE_KEYWORDS.paddy.some((kw) => haystack.includes(kw)) || haystack.includes('farm') || haystack.includes('agri');
  }
  if (term === 'poultry') return SUBTYPE_KEYWORDS.poultry.some((kw) => haystack.includes(kw));
  if (term === 'dairy') return SUBTYPE_KEYWORDS.dairy.some((kw) => haystack.includes(kw));
  if (term === 'shop') return SUBTYPE_KEYWORDS.shop.some((kw) => haystack.includes(kw));
  if (term === 'warehouse' || term === 'godown') return SUBTYPE_KEYWORDS.warehouse.some((kw) => haystack.includes(kw));
  if (term === 'horticulture' || term === 'orchard') return SUBTYPE_KEYWORDS.horticulture.some((kw) => haystack.includes(kw));
  const tokens = term.split(/\s+/).filter((t) => t.length >= 3);
  if (tokens.length > 1) {
    return tokens.some((tok) => haystack.includes(tok));
  }
  return false;
}
