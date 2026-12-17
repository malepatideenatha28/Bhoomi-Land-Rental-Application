import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LandCard } from '../components/LandCard';
import { useAuth } from '../contexts/AuthContext';
import { useDistrictsForState, useIndianStates } from '../hooks/useIndianLocations';
import { apiRequest } from '../services/api';
import type { LandListing } from '../types';

export interface SeekerFilterState {
  q: string;
  stateId: string;
  districtId: string;
  city: string;
  landType: string;
  subtype: string;
  purpose: string;
  minBudget: string;
  maxBudget: string;
  minArea: string;
  maxArea: string;
  duration: string;
  soilType: string;
  waterSource: string;
  roadAccess: string;
  waterAvailable: boolean;
  borewellAvailable: boolean;
  electricityAvailable: boolean;
  roadAvailable: boolean;
  minRating: string;
  demoFilter: string;
  sort: string;
}

const DEFAULT_FILTERS: SeekerFilterState = {
  q: '',
  stateId: '',
  districtId: '',
  city: '',
  landType: '',
  subtype: '',
  purpose: '',
  minBudget: '',
  maxBudget: '',
  minArea: '',
  maxArea: '',
  duration: '',
  soilType: '',
  waterSource: '',
  roadAccess: '',
  waterAvailable: false,
  borewellAvailable: false,
  electricityAvailable: false,
  roadAvailable: false,
  minRating: '',
  demoFilter: 'all',
  sort: 'recent',
};

const EXACT_EMPTY_MESSAGE =
  'No lands found matching your selected filters. Try changing your location or clearing some filters.';

interface SeekerPageProps {
  initialFilters?: Partial<SeekerFilterState>;
  onViewLand: (id: string) => void;
}

export function SeekerPage({ initialFilters, onViewLand }: SeekerPageProps) {
  const { t } = useTranslation();
  const { systemStatus } = useAuth();
  const states = useIndianStates();

  const [draftFilters, setDraftFilters] = useState<SeekerFilterState>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
  });
  const [appliedFilters, setAppliedFilters] = useState<SeekerFilterState>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
  });
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [listings, setListings] = useState<LandListing[]>([]);
  const [stateFallbackListings, setStateFallbackListings] = useState<LandListing[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { districts } = useDistrictsForState(draftFilters.stateId);

  useEffect(() => {
    if (initialFilters) {
      const merged = { ...DEFAULT_FILTERS, ...initialFilters };
      setDraftFilters(merged);
      setAppliedFilters(merged);
      setPage(1);
    }
  }, [initialFilters]);

  const fetchListings = useCallback(async () => {
    const isAppend = page > 1;
    if (isAppend) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('pageSize', String(pageSize));
      params.set('sort', appliedFilters.sort);

      if (appliedFilters.q) params.set('q', appliedFilters.q);
      if (appliedFilters.stateId) params.set('stateId', appliedFilters.stateId);
      if (appliedFilters.districtId) params.set('districtId', appliedFilters.districtId);
      if (appliedFilters.city) params.set('city', appliedFilters.city);
      if (appliedFilters.landType) params.set('landType', appliedFilters.landType);
      if (appliedFilters.subtype) params.set('subtype', appliedFilters.subtype);
      if (appliedFilters.purpose) params.set('purpose', appliedFilters.purpose);
      if (appliedFilters.minBudget) params.set('minBudget', appliedFilters.minBudget);
      if (appliedFilters.maxBudget) params.set('maxBudget', appliedFilters.maxBudget);
      if (appliedFilters.minArea) params.set('minArea', appliedFilters.minArea);
      if (appliedFilters.maxArea) params.set('maxArea', appliedFilters.maxArea);
      if (appliedFilters.duration) params.set('duration', appliedFilters.duration);
      if (appliedFilters.soilType) params.set('soilType', appliedFilters.soilType);
      if (appliedFilters.waterSource) params.set('waterSource', appliedFilters.waterSource);
      if (appliedFilters.roadAccess) params.set('roadAccess', appliedFilters.roadAccess);
      if (appliedFilters.waterAvailable) params.set('waterAvailable', 'true');
      if (appliedFilters.borewellAvailable) params.set('borewellAvailable', 'true');
      if (appliedFilters.electricityAvailable) params.set('electricityAvailable', 'true');
      if (appliedFilters.roadAvailable) params.set('roadAvailable', 'true');
      if (appliedFilters.minRating) params.set('minRating', appliedFilters.minRating);
      if (appliedFilters.demoFilter && appliedFilters.demoFilter !== 'all') {
        params.set('demoMode', appliedFilters.demoFilter);
      }

      const res = await apiRequest<{
        listings: LandListing[];
        stateFallbackListings?: LandListing[];
        total: number;
      }>(`/api/listings?${params.toString()}`);

      const incoming = res.listings || [];
      setListings((prev) => {
        if (!isAppend) return incoming;
        const seen = new Set(prev.map((item) => item.id));
        const merged = [...prev];
        for (const item of incoming) {
          if (!seen.has(item.id)) merged.push(item);
        }
        return merged;
      });
      setStateFallbackListings(res.stateFallbackListings || []);
      setTotal(res.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load listings.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [appliedFilters, page]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const updateDraft = <K extends keyof SeekerFilterState>(
    key: K,
    value: SeekerFilterState[K]
  ) => {
    setDraftFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'stateId') next.districtId = '';
      return next;
    });
  };

  const updateImmediate = <K extends keyof SeekerFilterState>(
    key: K,
    value: SeekerFilterState[K]
  ) => {
    setDraftFilters((prev) => ({ ...prev, [key]: value }));
    setAppliedFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleSearchSubmit = (e?: FormEvent) => {
    if (e) e.preventDefault();
    setPage(1);
    setAppliedFilters({ ...draftFilters });
    setMobileFiltersOpen(false);
  };

  const resetAll = () => {
    setPage(1);
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setMobileFiltersOpen(false);
  };

  const selectedAppliedStateName =
    states.find((s) => s.id === appliedFilters.stateId)?.name || appliedFilters.stateId;
  const hasMore = listings.length < total;

  const filterSidebarContent = (
    <form onSubmit={handleSearchSubmit} className="space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <h2 className="text-sm font-bold text-[#111827] flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#16A34A]" />
          <span>{t('common.filter')}</span>
        </h2>
        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A] hover:text-[#15803D] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t('common.reset')}</span>
        </button>
      </div>

      {/* Keyword Search */}
      <div>
        <label className="block text-xs font-semibold text-[#6B7280] mb-1">
          {t('common.search')}
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            value={draftFilters.q}
            onChange={(e) => updateDraft('q', e.target.value)}
            placeholder="Paddy, Poultry, Shop..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-gray-300 text-sm bg-white"
          />
        </div>
      </div>

      {/* State & District */}
      <div>
        <label className="block text-xs font-semibold text-[#6B7280] mb-1">
          {t('hero.stateLabel')}
        </label>
        <select
          value={draftFilters.stateId}
          onChange={(e) => updateDraft('stateId', e.target.value)}
          className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white"
        >
          <option value="">{t('hero.selectState')}</option>
          {states.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#6B7280] mb-1">
          {t('hero.districtLabel')}
        </label>
        <select
          value={draftFilters.districtId}
          onChange={(e) => updateDraft('districtId', e.target.value)}
          disabled={!draftFilters.stateId}
          className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white disabled:bg-gray-100"
        >
          <option value="">{t('hero.selectDistrict')}</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#6B7280] mb-1">
          {t('seeker.cityVillage')}
        </label>
        <input
          type="text"
          value={draftFilters.city}
          onChange={(e) => updateDraft('city', e.target.value)}
          className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white"
        />
      </div>

      {/* Land Type, Property Subtype & Usage Type */}
      <div>
        <label className="block text-xs font-semibold text-[#6B7280] mb-1">
          {t('seeker.landType')}
        </label>
        <select
          value={draftFilters.landType}
          onChange={(e) => updateDraft('landType', e.target.value)}
          className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white"
        >
          <option value="">{t('seeker.allTypes')}</option>
          <option value="agricultural">{t('common.agricultural')}</option>
          <option value="commercial">{t('common.commercial')}</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#6B7280] mb-1">
          {t('seeker.propertySubtype', 'Property Subtype')}
        </label>
        <select
          value={draftFilters.subtype}
          onChange={(e) => updateDraft('subtype', e.target.value)}
          className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white"
        >
          <option value="">{t('seeker.allTypes')}</option>
          <option value="paddy">Paddy / Crop Farming</option>
          <option value="poultry">Poultry Farm</option>
          <option value="dairy">Dairy Farm</option>
          <option value="horticulture">Horticulture / Orchard</option>
          <option value="organic">Organic / Greenhouse / Aquaculture</option>
          <option value="shop">Retail Shop / Showroom</option>
          <option value="warehouse">Warehouse / Godown</option>
          <option value="plot">Commercial Plot / Office</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#6B7280] mb-1">
          {t('seeker.usageType', 'Usage Type')}
        </label>
        <input
          type="text"
          value={draftFilters.purpose}
          onChange={(e) => updateDraft('purpose', e.target.value)}
          placeholder="Farming, Poultry, Warehouse..."
          className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white"
        />
      </div>

      {/* Monthly Rental Price Range Slider + Inputs */}
      <div className="pt-2 border-t border-gray-100 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-[#6B7280]">
            {t('seeker.monthlyPriceRange', 'Monthly Rental Price (₹)')}
          </label>
          <span className="text-xs font-semibold text-[#16A34A] tabular-nums">
            {draftFilters.maxBudget
              ? `Up to ₹${Number(draftFilters.maxBudget).toLocaleString('en-IN')}`
              : 'Any'}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="200000"
          step="1000"
          value={Number(draftFilters.maxBudget || 200000)}
          onChange={(e) =>
            updateDraft('maxBudget', Number(e.target.value) >= 200000 ? '' : e.target.value)
          }
          className="w-full accent-[#16A34A] cursor-pointer"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            max="200000"
            placeholder={t('seeker.minBudget')}
            value={draftFilters.minBudget}
            onChange={(e) => updateDraft('minBudget', e.target.value)}
            className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs tabular-nums"
          />
          <input
            type="number"
            min="0"
            max="200000"
            placeholder={t('seeker.maxBudget')}
            value={draftFilters.maxBudget}
            onChange={(e) => updateDraft('maxBudget', e.target.value)}
            className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs tabular-nums"
          />
        </div>
      </div>

      {/* Area Size Range Slider + Inputs (0 - 100 acres) */}
      <div className="pt-2 border-t border-gray-100 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-[#6B7280]">
            {t('seeker.areaRangeAcres', 'Area Size (Acres)')}
          </label>
          <span className="text-xs font-semibold text-[#16A34A] tabular-nums">
            {draftFilters.minArea ? `${draftFilters.minArea}+ acres` : 'Any'}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="0.5"
          value={Number(draftFilters.minArea || 0)}
          onChange={(e) =>
            updateDraft('minArea', Number(e.target.value) <= 0 ? '' : e.target.value)
          }
          className="w-full accent-[#16A34A] cursor-pointer"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            placeholder={t('seeker.minArea')}
            value={draftFilters.minArea}
            onChange={(e) => updateDraft('minArea', e.target.value)}
            className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs tabular-nums"
          />
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            placeholder={t('seeker.maxArea')}
            value={draftFilters.maxArea}
            onChange={(e) => updateDraft('maxArea', e.target.value)}
            className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs tabular-nums"
          />
        </div>
      </div>

      {/* Soil, Water Source, Road Accessibility & Duration */}
      <div className="grid grid-cols-1 gap-3 pt-2 border-t border-gray-100">
        <div>
          <label className="block text-xs font-semibold text-[#6B7280] mb-1">
            {t('common.soilType')}
          </label>
          <input
            type="text"
            value={draftFilters.soilType}
            onChange={(e) => updateDraft('soilType', e.target.value)}
            placeholder="Alluvial, Black, Red..."
            className="w-full h-9 px-3 rounded-lg border border-gray-300 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B7280] mb-1">
            {t('seeker.waterSource')}
          </label>
          <input
            type="text"
            value={draftFilters.waterSource}
            onChange={(e) => updateDraft('waterSource', e.target.value)}
            placeholder="Canal, Borewell..."
            className="w-full h-9 px-3 rounded-lg border border-gray-300 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B7280] mb-1">
            {t('seeker.roadAccessibility', 'Road Accessibility')}
          </label>
          <input
            type="text"
            value={draftFilters.roadAccess}
            onChange={(e) => updateDraft('roadAccess', e.target.value)}
            placeholder="Highway, Main Road, Paved..."
            className="w-full h-9 px-3 rounded-lg border border-gray-300 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B7280] mb-1">
            {t('seeker.duration')}
          </label>
          <input
            type="text"
            value={draftFilters.duration}
            onChange={(e) => updateDraft('duration', e.target.value)}
            placeholder="1 Year, 3 Years..."
            className="w-full h-9 px-3 rounded-lg border border-gray-300 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B7280] mb-1">
            {t('seeker.minRating')}
          </label>
          <select
            value={draftFilters.minRating}
            onChange={(e) => updateDraft('minRating', e.target.value)}
            className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs bg-white"
          >
            <option value="">Any</option>
            <option value="3">3.0+</option>
            <option value="4">4.0+</option>
            <option value="4.5">4.5+</option>
          </select>
        </div>
      </div>

      {/* Utility Checkboxes */}
      <div className="space-y-2 pt-2 border-t border-gray-100">
        <label className="flex items-center gap-2 text-xs font-medium text-[#111827] cursor-pointer">
          <input
            type="checkbox"
            checked={draftFilters.waterAvailable}
            onChange={(e) => updateDraft('waterAvailable', e.target.checked)}
            className="w-4 h-4 accent-[#16A34A]"
          />
          <span>{t('seeker.waterRequired')}</span>
        </label>

        <label className="flex items-center gap-2 text-xs font-medium text-[#111827] cursor-pointer">
          <input
            type="checkbox"
            checked={draftFilters.borewellAvailable}
            onChange={(e) => updateDraft('borewellAvailable', e.target.checked)}
            className="w-4 h-4 accent-[#16A34A]"
          />
          <span>{t('seeker.borewellRequired', 'Borewell Available')}</span>
        </label>

        <label className="flex items-center gap-2 text-xs font-medium text-[#111827] cursor-pointer">
          <input
            type="checkbox"
            checked={draftFilters.electricityAvailable}
            onChange={(e) => updateDraft('electricityAvailable', e.target.checked)}
            className="w-4 h-4 accent-[#16A34A]"
          />
          <span>{t('seeker.electricityRequired')}</span>
        </label>

        <label className="flex items-center gap-2 text-xs font-medium text-[#111827] cursor-pointer">
          <input
            type="checkbox"
            checked={draftFilters.roadAvailable}
            onChange={(e) => updateDraft('roadAvailable', e.target.checked)}
            className="w-4 h-4 accent-[#16A34A]"
          />
          <span>{t('seeker.roadRequired')}</span>
        </label>
      </div>

      {/* Primary Search & Clear Action Buttons */}
      <div className="pt-3 border-t border-gray-200 flex items-center gap-2">
        <button
          type="submit"
          className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>{t('seeker.searchLands', 'Search Lands')}</span>
        </button>
        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center justify-center h-10 px-3 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-[#111827] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          {t('seeker.clearFilters', 'Clear Filters')}
        </button>
      </div>
    </form>
  );

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">
            {t('seeker.heading')}
          </h1>
          <p className="text-sm text-[#6B7280] mt-1 tabular-nums">
            <strong className="text-[#111827]">{total}</strong> {t('seeker.resultsCount')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-[#111827] cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#16A34A]" />
            <span>{t('common.filter')}</span>
          </button>

          {systemStatus.demoModeEnabled && (
            <select
              value={appliedFilters.demoFilter}
              onChange={(e) => updateImmediate('demoFilter', e.target.value)}
              aria-label={t('seeker.listingSource', 'Listing source')}
              className="h-10 px-3 rounded-lg border border-gray-300 bg-white text-sm font-medium text-[#111827]"
            >
              <option value="all">{t('seeker.sourceAll', 'All Listings')}</option>
              <option value="genuine">{t('seeker.sourceGenuine', 'Genuine Only')}</option>
              <option value="demo">{t('seeker.sourceDemo', 'Demo Listings Only')}</option>
            </select>
          )}

          <select
            value={appliedFilters.sort}
            onChange={(e) => updateImmediate('sort', e.target.value)}
            aria-label={t('common.sort')}
            className="h-10 px-3 rounded-lg border border-gray-300 bg-white text-sm font-medium text-[#111827]"
          >
            <option value="recent">{t('seeker.sortRecent')}</option>
            <option value="price_asc">{t('seeker.sortPriceAsc')}</option>
            <option value="price_desc">{t('seeker.sortPriceDesc')}</option>
            <option value="area_desc">{t('seeker.sortAreaDesc')}</option>
            <option value="rating_desc">{t('seeker.sortRatingDesc')}</option>
          </select>
        </div>
      </div>

      {/* Collapsible Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="lg:hidden bg-white border border-gray-200 rounded-2xl p-5 shadow-md space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B7280] cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>{t('common.close')}</span>
            </button>
          </div>
          {filterSidebarContent}
        </div>
      )}

      {/* Main Split Layout: White Left Filter Sidebar + 3-Col Listing Grid */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="hidden lg:block w-72 shrink-0 bg-white border border-gray-200 rounded-2xl p-5 shadow-xs">
          {filterSidebarContent}
        </aside>

        <div className="flex-1 w-full space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-gray-200 rounded-xl h-80 animate-pulse"
                />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="space-y-8">
              <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center max-w-xl mx-auto shadow-xs">
                <p className="text-base font-semibold text-[#111827]">
                  {t('seeker.emptyResults', EXACT_EMPTY_MESSAGE)}
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="mt-4 px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
                >
                  {t('seeker.clearFilters', 'Clear Filters')}
                </button>
              </div>

              {stateFallbackListings.length > 0 && selectedAppliedStateName && (
                <section className="space-y-4">
                  <div className="border-t border-gray-200 pt-6">
                    <h2 className="text-lg font-bold text-[#111827]">
                      {t('seeker.otherInState', {
                        state: selectedAppliedStateName,
                        defaultValue: `Other matching lands in ${selectedAppliedStateName}`,
                      })}
                    </h2>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      No exact match in the selected district. Showing nearby listings from other districts in {selectedAppliedStateName}.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                    {stateFallbackListings.map((item) => (
                      <LandCard key={item.id} listing={item} onViewDetails={onViewLand} />
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {listings.map((item) => (
                  <LandCard key={item.id} listing={item} onViewDetails={onViewLand} />
                ))}
              </div>

              <div className="flex flex-col items-center justify-center gap-3 pt-4">
                <p className="text-xs font-medium text-[#6B7280] tabular-nums">
                  Showing {listings.length} of {total}
                </p>
                {hasMore && (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold shadow-xs disabled:opacity-60 cursor-pointer"
                  >
                    {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{t('seeker.loadMore', 'Load More')}</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
