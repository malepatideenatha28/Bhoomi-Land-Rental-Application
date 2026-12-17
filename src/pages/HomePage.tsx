import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  FileCheck2,
  FilePlus2,
  Inbox,
  Search,
  Sprout,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LandCard } from '../components/LandCard';
import { useAuth } from '../contexts/AuthContext';
import { useDistrictsForState, useIndianStates } from '../hooks/useIndianLocations';
import { apiRequest } from '../services/api';
import type { LandListing } from '../types';

const HERO_IMG = '/src/assets/images/hero_bhoomi_farmland_1797418580155.jpg';
const AGRI_CARD_IMG = '/src/assets/images/category_agriculture_1797418579118.jpg';
const COMM_CARD_IMG = '/src/assets/images/category_commercial_warehouse_1797418581106.jpg';
const POULTRY_SHORTCUT_IMG = '/src/assets/images/shortcut_poultry_1797419843499.jpg';
const WAREHOUSE_SHORTCUT_IMG = '/src/assets/images/shortcut_warehouse_1797419844582.jpg';

interface HomePageProps {
  onSearchNavigate: (filters: {
    stateId?: string;
    districtId?: string;
    purpose?: string;
    landType?: string;
  }) => void;
  onViewLand: (id: string) => void;
  onNavigateAddListing: () => void;
  onNavigateRentRequests: () => void;
  onNavigateAgreements: () => void;
  onOpenAI: () => void;
}

export function HomePage({
  onSearchNavigate,
  onViewLand,
  onNavigateAddListing,
  onNavigateRentRequests,
  onNavigateAgreements,
  onOpenAI,
}: HomePageProps) {
  const { t } = useTranslation();
  const { systemStatus } = useAuth();
  const states = useIndianStates();

  const [selectedStateId, setSelectedStateId] = useState('');
  const [selectedDistrictId, setSelectedDistrictId] = useState('');

  const { districts } = useDistrictsForState(selectedStateId);
  const [featured, setFeatured] = useState<LandListing[]>([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);

  useEffect(() => {
    setSelectedDistrictId('');
  }, [selectedStateId]);

  useEffect(() => {
    let active = true;
    setLoadingFeatured(true);
    apiRequest<{ listings: LandListing[] }>('/api/listings?page=1&pageSize=6&sort=recent')
      .then((res) => {
        if (active) setFeatured(res.listings || []);
      })
      .catch(() => {
        if (active) setFeatured([]);
      })
      .finally(() => {
        if (active) setLoadingFeatured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const heroShortcuts = [
    {
      label: t('hero.farming'),
      image: HERO_IMG,
      purpose: 'Farming',
      landType: 'agricultural',
    },
    {
      label: t('hero.poultry'),
      image: POULTRY_SHORTCUT_IMG,
      purpose: 'Poultry',
      landType: 'agricultural',
    },
    {
      label: t('hero.shop'),
      image: COMM_CARD_IMG,
      purpose: 'Shop',
      landType: 'commercial',
    },
    {
      label: t('hero.warehouse'),
      image: WAREHOUSE_SHORTCUT_IMG,
      purpose: 'Warehouse',
      landType: 'commercial',
    },
  ];

  const quickAccessItems = [
    {
      label: t('quickAccess.searchLands'),
      icon: <Search className="w-5 h-5 text-[#16A34A]" />,
      bgClass: 'bg-green-50 border-green-100 hover:border-[#16A34A]',
      onClick: () => onSearchNavigate({}),
    },
    {
      label: t('quickAccess.addListing'),
      icon: <FilePlus2 className="w-5 h-5 text-[#F59E0B]" />,
      bgClass: 'bg-amber-50 border-amber-100 hover:border-[#F59E0B]',
      onClick: onNavigateAddListing,
    },
    {
      label: t('quickAccess.rentRequests'),
      icon: <Inbox className="w-5 h-5 text-[#2563EB]" />,
      bgClass: 'bg-blue-50 border-blue-100 hover:border-[#2563EB]',
      onClick: onNavigateRentRequests,
    },
    {
      label: t('quickAccess.agreements'),
      icon: <FileCheck2 className="w-5 h-5 text-emerald-700" />,
      bgClass: 'bg-emerald-50 border-emerald-100 hover:border-emerald-600',
      onClick: onNavigateAgreements,
    },
    {
      label: t('quickAccess.aiAssistant'),
      icon: <Bot className="w-5 h-5 text-[#15803D]" />,
      bgClass: 'bg-teal-50 border-teal-100 hover:border-teal-600',
      onClick: onOpenAI,
    },
  ];

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchNavigate({
      stateId: selectedStateId || undefined,
      districtId: selectedDistrictId || undefined,
    });
  };

  return (
    <div className="space-y-12 pb-16">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-[#14532D] text-white">
        <div className="absolute inset-0">
          <img
            src={HERO_IMG}
            alt="Indian agricultural farmland"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#0D3B1E]/75" />
        </div>

        <div className="relative max-w-[1100px] mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center space-y-6">
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              <span className="text-[#F59E0B]">{t('brand.name')}</span>{' '}
              <span className="text-white">– {t('brand.tagline')}</span>
            </h1>
            <p className="text-sm sm:text-lg text-white/90 max-w-2xl mx-auto leading-relaxed">
              {t('hero.subtitle')}
            </p>
          </div>

          {/* Centered White Search Card */}
          <form
            onSubmit={handleHeroSearch}
            className="max-w-3xl mx-auto bg-white text-[#111827] rounded-2xl p-5 sm:p-6 shadow-xl space-y-5 text-left"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#6B7280] mb-1.5">
                  {t('hero.stateLabel')}
                </label>
                <select
                  value={selectedStateId}
                  onChange={(e) => setSelectedStateId(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 bg-white text-sm text-[#111827] focus:border-[#16A34A]"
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
                <label className="block text-xs font-semibold text-[#6B7280] mb-1.5">
                  {t('hero.districtLabel')}
                </label>
                <select
                  value={selectedDistrictId}
                  onChange={(e) => setSelectedDistrictId(e.target.value)}
                  disabled={!selectedStateId}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 bg-white text-sm text-[#111827] disabled:bg-gray-100 disabled:text-gray-400 focus:border-[#16A34A]"
                >
                  <option value="">{t('hero.selectDistrict')}</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 px-6 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>{t('hero.searchBtn')}</span>
            </button>

            {/* 4 Circular Category Shortcuts */}
            <div className="pt-2 border-t border-gray-100 grid grid-cols-4 gap-2 sm:gap-4">
              {heroShortcuts.map((shortcut) => (
                <button
                  key={shortcut.purpose}
                  type="button"
                  onClick={() =>
                    onSearchNavigate({
                      stateId: selectedStateId || undefined,
                      districtId: selectedDistrictId || undefined,
                      purpose: shortcut.purpose,
                      landType: shortcut.landType,
                    })
                  }
                  className="group flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  <img
                    src={shortcut.image}
                    alt={shortcut.label}
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-gray-200 group-hover:border-[#16A34A] transition-colors"
                  />
                  <span className="text-xs sm:text-sm font-semibold text-[#111827] group-hover:text-[#16A34A]">
                    {shortcut.label}
                  </span>
                </button>
              ))}
            </div>
          </form>
        </div>
      </section>

      {/* 2. Quick Access Section */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mb-3">
            {t('quickAccess.title')}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {quickAccessItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`flex items-center gap-3 p-3.5 rounded-xl border transition-colors text-left cursor-pointer ${item.bgClass}`}
              >
                <div className="w-10 h-10 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0 shadow-xs">
                  {item.icon}
                </div>
                <span className="text-sm font-semibold text-[#111827] leading-tight">
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Land for Every Need (2 Side-by-Side Cards) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-5">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#111827]">
            {t('categories.sectionTitle')}
          </h2>
          <p className="text-[#6B7280] mt-1 text-sm sm:text-base">
            {t('categories.sectionSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Agricultural Land Card */}
          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs flex flex-col">
            <div className="aspect-[16/9] w-full overflow-hidden bg-green-50">
              <img
                src={AGRI_CARD_IMG}
                alt={t('categories.agriculturalTitle')}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-[#111827]">
                  {t('categories.agriculturalTitle')}
                </h3>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  {t('categories.agriculturalDesc')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    t('categories.tagFarming'),
                    t('categories.tagPoultry'),
                    t('categories.tagDairy'),
                    t('categories.tagHorticulture'),
                  ].map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-md bg-green-50 text-[#15803D] border border-green-200 text-xs font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSearchNavigate({ landType: 'agricultural' })}
                className="w-full py-2.5 px-4 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{t('categories.agriculturalBtn')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Commercial Shop & Warehouse Card */}
          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs flex flex-col">
            <div className="aspect-[16/9] w-full overflow-hidden bg-blue-50">
              <img
                src={COMM_CARD_IMG}
                alt={t('categories.commercialTitle')}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-[#111827]">
                  {t('categories.commercialTitle')}
                </h3>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  {t('categories.commercialDesc')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    t('categories.tagShop'),
                    t('categories.tagWarehouse'),
                    t('categories.tagCommercialPlot'),
                  ].map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-md bg-blue-50 text-[#2563EB] border border-blue-200 text-xs font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSearchNavigate({ landType: 'commercial' })}
                className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{t('categories.commercialBtn')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Featured Listings */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827]">
              {t('home.featuredTitle')}
            </h2>
            <p className="text-[#6B7280] mt-1 text-sm sm:text-base">
              {t('home.featuredSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSearchNavigate({})}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#16A34A] hover:text-[#15803D] cursor-pointer"
          >
            <span>{t('home.viewAll')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {!systemStatus.supabaseConfigured && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
            <p className="font-semibold">{t('home.setupNoticeTitle')}</p>
            <p className="mt-0.5 text-amber-800">{t('home.setupNoticeDesc')}</p>
          </div>
        )}

        {systemStatus.demoModeEnabled && featured.some((f) => f.is_demo) && (
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-900">
            {t(
              'home.demoNotice',
              'Demo Mode is enabled: sample listings marked "Demo Listing" are shown alongside genuine landowner listings for demonstration.'
            )}
          </div>
        )}

        {loadingFeatured ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-gray-200 rounded-xl h-80 animate-pulse"
              />
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center max-w-2xl mx-auto shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center mx-auto mb-3">
              <Sprout className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#111827]">{t('home.emptyTitle')}</h3>
            <p className="text-sm text-[#6B7280] mt-1.5">{t('home.emptyDesc')}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onNavigateAddListing}
                className="px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
              >
                {t('home.addFirstCta')}
              </button>
              <button
                type="button"
                onClick={() => onSearchNavigate({})}
                className="px-5 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-[#111827] text-sm font-semibold cursor-pointer"
              >
                {t('home.viewAll')}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((listing) => (
              <LandCard key={listing.id} listing={listing} onViewDetails={onViewLand} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
