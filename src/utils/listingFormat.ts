import type { LandListing } from '../types';

export function computeMonthlyPrice(price: number | string | undefined | null, frequency?: string | null): number {
  const num = Number(price);
  if (!Number.isFinite(num) || num < 0) return 0;
  switch (String(frequency || 'monthly').toLowerCase()) {
    case 'monthly':
      return num;
    case 'quarterly':
      return Math.round(num / 3);
    case 'half_yearly':
    case 'seasonal':
      return Math.round(num / 6);
    case 'yearly':
      return Math.round(num / 12);
    default:
      return num;
  }
}

export function computeAreaInAcres(area: number | string | undefined | null, unit?: string | null): number {
  const num = Number(area);
  if (!Number.isFinite(num) || num <= 0) return 0;
  switch (String(unit || 'acres').toLowerCase()) {
    case 'acres':
      return num;
    case 'hectares':
      return num * 2.47105;
    case 'cents':
      return num * 0.01;
    case 'gunthas':
      return num * 0.025;
    case 'sq_ft':
      return num / 43560;
    case 'sq_yards':
      return num / 4840;
    case 'bigha':
      return num * 0.619;
    default:
      return num;
  }
}

export function formatAcresValue(area: number, unit?: string | null): string {
  const acres = computeAreaInAcres(area, unit);
  if (acres <= 0) return '0 acres';
  if (acres >= 1) return `${Number(acres.toFixed(2))} acres`;
  if (acres >= 0.01) return `${Number(acres.toFixed(2))} acres`;
  return `${Number(acres.toFixed(3))} acres`;
}

export function formatAreaDisplay(
  area: number,
  unit: string,
  unitLabel: string
): { primary: string; secondary?: string } {
  const u = String(unit || 'acres').toLowerCase();
  if (u === 'acres') {
    return { primary: `${Number(area)} ${unitLabel}` };
  }
  return {
    primary: `${Number(area).toLocaleString('en-IN')} ${unitLabel}`,
    secondary: `≈ ${formatAcresValue(area, u)}`,
  };
}

export function formatMonthlyPriceDisplay(
  price: number,
  frequency: string,
  freqLabel: string,
  monthlyLabel: string
): { primary: string; primarySuffix: string; secondary?: string } {
  const freq = String(frequency || 'monthly').toLowerCase();
  if (freq === 'monthly') {
    return {
      primary: `₹${Number(price).toLocaleString('en-IN')}`,
      primarySuffix: `/ ${monthlyLabel}`,
    };
  }
  const monthly = computeMonthlyPrice(price, freq);
  return {
    primary: `₹${monthly.toLocaleString('en-IN')}`,
    primarySuffix: `/ ${monthlyLabel}`,
    secondary: `₹${Number(price).toLocaleString('en-IN')} / ${freqLabel}`,
  };
}

export function listingHasBorewell(
  listing: Pick<LandListing, 'borewell_available' | 'water_source' | 'additional_facilities' | 'description'>
): boolean {
  if (listing.borewell_available === true) return true;
  const text = `${listing.water_source || ''} ${listing.additional_facilities || ''} ${listing.description || ''}`;
  return /\bbore\s*well|\bborewell|\btube\s*well|\btubewell/i.test(text);
}

export function formatAgreementStatus(status?: string | null): 'Draft' | 'Created' {
  return String(status || '').toLowerCase() === 'draft' ? 'Draft' : 'Created';
}

export const AGREEMENT_LEGAL_NOTICE =
  'This agreement is a generated rental document. Both parties must review the terms and sign the printed agreement. Applicable legal formalities must be completed separately.';
