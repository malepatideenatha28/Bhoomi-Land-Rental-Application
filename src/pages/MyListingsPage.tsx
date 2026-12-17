import { useCallback, useEffect, useState } from 'react';
import { Edit3, Eye, MapPin, Plus, Sprout, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../services/api';
import type { LandListing } from '../types';

interface MyListingsPageProps {
  onRequireAuth: () => void;
  onAddListing: () => void;
  onEditListing: (id: string) => void;
  onViewLand: (id: string) => void;
}

export function MyListingsPage({
  onRequireAuth,
  onAddListing,
  onEditListing,
  onViewLand,
}: MyListingsPageProps) {
  const { t } = useTranslation();
  const { userId } = useAuth();

  const [listings, setListings] = useState<LandListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadListings = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ listings: LandListing[] }>(
        '/api/listings?mine=true&pageSize=50'
      );
      setListings(res.listings || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your listings.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  if (!userId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 space-y-4 shadow-xs">
          <h1 className="text-2xl font-bold text-[#111827]">{t('owner.dashboardTitle')}</h1>
          <p className="text-[#6B7280]">{t('common.signInRequired')}</p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-6 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
          >
            {t('nav.signIn')}
          </button>
        </div>
      </div>
    );
  }

  const handleToggleStatus = async (item: LandListing, nextStatus: LandListing['status']) => {
    try {
      await apiRequest(`/api/listings/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadListings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update listing status.');
    }
  };

  const handleDeleteListing = async (id: string) => {
    try {
      await apiRequest(`/api/listings/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      await loadListings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete listing.');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">
            {t('owner.dashboardTitle')} ({listings.length})
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">{t('owner.dashboardSubtitle')}</p>
        </div>

        <button
          type="button"
          onClick={onAddListing}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t('owner.addLandListing')}</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl h-72 animate-pulse" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center max-w-lg mx-auto shadow-xs space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center mx-auto">
            <Sprout className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[#111827]">{t('owner.noListingsYet')}</h2>
            <p className="text-sm text-[#6B7280]">{t('owner.noListingsSub')}</p>
          </div>
          <button
            type="button"
            onClick={onAddListing}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('owner.addLandListing')}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((item) => {
            const img =
              item.image_url ||
              item.land_media?.find((m) => m.media_type === 'image')?.public_url;
            return (
              <div
                key={item.id}
                className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] bg-gray-100 relative overflow-hidden">
                    {img ? (
                      <img
                        src={img}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#16A34A]/5">
                        <Sprout className="w-8 h-8 text-[#16A34A]" />
                      </div>
                    )}
                    <span
                      className={`absolute top-3 left-3 px-2.5 py-1 rounded-md text-xs font-bold uppercase shadow-xs ${
                        item.status === 'rented'
                          ? 'bg-[#2563EB] text-white'
                          : item.status === 'published'
                          ? 'bg-white/95 text-[#15803D]'
                          : 'bg-gray-100/95 text-[#4B5563]'
                      }`}
                    >
                      {item.status === 'published'
                        ? t('owner.statusAvailable', 'Available')
                        : item.status === 'rented'
                        ? t('owner.statusRented', 'Rented')
                        : item.status}
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <h3 className="font-bold text-base text-[#111827] line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#6B7280] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                      <span className="truncate">
                        {item.city_village}, {item.district_name}, {item.state_name}
                      </span>
                    </p>
                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="font-extrabold text-sm text-[#16A34A] tabular-nums">
                        ₹{Number(item.rental_price).toLocaleString('en-IN')} /{' '}
                        {t(`frequencies.${item.payment_frequency}`)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#6B7280] tabular-nums">
                        <Eye className="w-3.5 h-3.5" />
                        {item.view_count ?? 0}
                      </span>
                    </div>

                  </div>
                </div>

                <div className="p-4 pt-3 border-t border-gray-100 space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onViewLand(item.id)}
                      className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-[#111827] hover:bg-gray-50 cursor-pointer"
                    >
                      {t('home.viewDetails')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditListing(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-[#111827] hover:bg-gray-50 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{t('common.edit')}</span>
                    </button>
                    {item.status === 'rented' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item, 'published')}
                        className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer"
                      >
                        {t('owner.markAvailable', 'Mark as Available')}
                      </button>
                    ) : (
                      <>
                        {item.status === 'published' ? (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item, 'unpublished')}
                            className="px-3 py-1.5 rounded-lg border border-amber-300 text-xs font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer"
                          >
                            {t('owner.unpublish')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item, 'published')}
                            className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer"
                          >
                            {t('owner.publish')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item, 'rented')}
                          className="px-3 py-1.5 rounded-lg border border-blue-300 bg-blue-50 text-xs font-semibold text-[#2563EB] hover:bg-blue-100 cursor-pointer"
                        >
                          {t('owner.markRented')}
                        </button>
                      </>
                    )}

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteListing(item.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-medium cursor-pointer"
                        >
                          {t('common.cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t('common.delete')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
