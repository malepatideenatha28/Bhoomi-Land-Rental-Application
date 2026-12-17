import {
  Droplets,
  Eye,
  MapPin,
  Phone,
  Sprout,
  Star,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { LandListing } from '../types';
import {
  formatAreaDisplay,
  formatMonthlyPriceDisplay,
  listingHasBorewell,
} from '../utils/listingFormat';

interface LandCardProps {
  listing: LandListing;
  onViewDetails: (id: string) => void;
}

export function LandCard({ listing, onViewDetails }: LandCardProps) {
  const { t } = useTranslation();
  const primaryImage =
    listing.image_url ||
    listing.land_media?.find((m) => m.media_type === 'image')?.public_url ||
    null;

  const isCommercial = listing.land_type === 'commercial';
  const isRented = listing.status === 'rented';
  const hasBorewell = listingHasBorewell(listing);

  const areaDisplay = formatAreaDisplay(
    listing.land_area,
    listing.area_unit,
    t(`units.${listing.area_unit}`, listing.area_unit)
  );
  const priceDisplay = formatMonthlyPriceDisplay(
    listing.rental_price,
    listing.payment_frequency,
    t(`frequencies.${listing.payment_frequency}`, listing.payment_frequency),
    t('frequencies.monthly', 'Monthly').toLowerCase()
  );

  const ownerInitials = (listing.owner_name || 'Owner')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <article className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col">
      {/* Image Header */}
      <div className="aspect-[16/10] w-full bg-gray-100 relative overflow-hidden">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={listing.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#16A34A]/5 text-[#15803D] p-4 text-center">
            <Sprout className="w-10 h-10 mb-2 text-[#16A34A]" />
            <span className="text-sm font-semibold">{listing.intended_usage}</span>
          </div>
        )}

        {/* Top-Left Category Tag + Demo Label */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 max-w-[70%]">
          <span
            className={`px-2.5 py-1 rounded-md text-xs font-semibold text-white shadow-xs ${
              isCommercial ? 'bg-[#2563EB]' : 'bg-[#16A34A]'
            }`}
          >
            {t(`common.${listing.land_type}`)}
          </span>
          {listing.is_demo && (
            <span className="px-2 py-1 rounded-md text-[11px] font-bold bg-[#F59E0B] text-white shadow-xs">
              {t('common.demoListing', 'Demo Listing')}
            </span>
          )}
        </div>

        {/* Top-Right Availability Status (Available / Rented) */}
        <span
          className={`absolute top-3 right-3 px-2.5 py-1 rounded-md text-xs font-bold shadow-xs ${
            isRented ? 'bg-[#2563EB] text-white' : 'bg-white/95 text-[#15803D]'
          }`}
        >
          {isRented
            ? t('owner.statusRented', 'Rented')
            : t('owner.statusAvailable', 'Available')}
        </span>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
            <span className="font-medium truncate">{listing.intended_usage}</span>
            <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-[#6B7280]" />
                {listing.view_count ?? 0}
              </span>
              {listing.review_count > 0 && (
                <span className="inline-flex items-center gap-1 font-semibold text-[#111827]">
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  {Number(listing.average_rating).toFixed(1)}
                </span>
              )}
            </div>
          </div>

          <h3 className="text-base font-bold text-[#111827] line-clamp-1">{listing.title}</h3>

          <p className="flex items-center gap-1.5 text-xs text-[#6B7280]">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[#16A34A]" />
            <span className="truncate">
              {listing.city_village}, {listing.district_name}, {listing.state_name}
            </span>
          </p>
        </div>

        {/* Specs Row: Area in acres + Water/Borewell + Electricity */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563] pt-2.5 border-t border-gray-100">
          <div className="tabular-nums">
            <span className="font-semibold text-[#111827]">{areaDisplay.primary}</span>
            {areaDisplay.secondary && (
              <span className="text-[11px] text-[#6B7280] ml-1">({areaDisplay.secondary})</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1">
              <Droplets
                className={`w-3.5 h-3.5 ${
                  listing.water_availability ? 'text-[#2563EB]' : 'text-gray-300'
                }`}
              />
              <span>
                {hasBorewell
                  ? t('common.waterBorewell', 'Water & Borewell')
                  : listing.water_availability
                  ? t('common.water')
                  : t('common.noWater', 'No Water')}
              </span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Zap
                className={`w-3.5 h-3.5 ${
                  listing.electricity_availability ? 'text-[#F59E0B]' : 'text-gray-300'
                }`}
              />
              <span>{t('common.electricity')}</span>
            </span>
          </div>
        </div>

        {/* Monthly Price + Duration + Owner + View Details */}
        <div className="pt-2.5 border-t border-gray-100 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div>
                <span className="text-lg font-extrabold text-[#16A34A] tabular-nums">
                  {priceDisplay.primary}
                </span>
                <span className="text-xs text-[#6B7280] ml-1">{priceDisplay.primarySuffix}</span>
              </div>
              {priceDisplay.secondary && (
                <p className="text-[11px] text-[#6B7280] tabular-nums">{priceDisplay.secondary}</p>
              )}
            </div>
            <span className="text-xs text-[#6B7280] font-medium shrink-0 mt-1">
              {listing.rental_duration}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              {listing.owner?.avatar_url ? (
                <img
                  src={listing.owner.avatar_url}
                  alt={listing.owner_name}
                  className="w-6 h-6 rounded-full object-cover border border-gray-200 shrink-0"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-[#16A34A]/15 text-[#15803D] text-[10px] font-bold flex items-center justify-center shrink-0">
                  {ownerInitials}
                </div>
              )}
              <span className="font-medium text-[#111827] truncate">{listing.owner_name}</span>
            </div>

            {listing.contact_number && (
              <span className="inline-flex items-center gap-1 text-[#6B7280] tabular-nums shrink-0">
                <Phone className="w-3 h-3 text-[#16A34A]" />
                {listing.contact_number}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onViewDetails(listing.id)}
            className="w-full py-2.5 px-4 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {t('home.viewDetails')}
          </button>
        </div>
      </div>
    </article>
  );
}
