import React, { useEffect, useState } from 'react';
import { ImagePlus, Trash2, Video } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useDistrictsForState, useIndianStates } from '../hooks/useIndianLocations';
import { apiRequest } from '../services/api';
import { listingHasBorewell } from '../utils/listingFormat';
import type { LandListing, LandMedia } from '../types';

interface AddListingPageProps {
  listingId?: string;
  onRequireAuth: () => void;
  onSaved: () => void;
  onCancel: () => void;
}

const EMPTY_FORM = {
  title: '',
  owner_name: '',
  contact_number: '',
  email: '',
  state_id: '',
  state_name: '',
  district_id: '',
  district_name: '',
  city_village: '',
  full_address: '',
  land_type: 'agricultural' as 'agricultural' | 'commercial',
  intended_usage: 'Paddy Cultivation',
  land_area: '2',
  area_unit: 'acres' as LandListing['area_unit'],
  rental_price: '25000',
  payment_frequency: 'monthly' as LandListing['payment_frequency'],
  rental_duration: '1 Year',
  soil_type: '',
  water_availability: true,
  borewell_available: false,
  water_source: '',
  electricity_availability: true,
  road_access_toggle: true,
  road_accessibility: 'Paved Village Road',
  additional_facilities: '',
  description: '',
  status: 'published' as LandListing['status'],
};

export function AddListingPage({
  listingId,
  onRequireAuth,
  onSaved,
  onCancel,
}: AddListingPageProps) {
  const { t } = useTranslation();
  const { userId, profile } = useAuth();
  const states = useIndianStates();

  const [form, setForm] = useState(EMPTY_FORM);
  const { districts } = useDistrictsForState(form.state_id);

  const [existingMedia, setExistingMedia] = useState<LandMedia[]>([]);
  const [queuedImages, setQueuedImages] = useState<File[]>([]);
  const [queuedVideos, setQueuedVideos] = useState<File[]>([]);

  const [loadingInitial, setLoadingInitial] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!listingId && profile) {
      setForm((prev) => ({
        ...prev,
        owner_name: prev.owner_name || profile.full_name || '',
        contact_number: prev.contact_number || profile.phone || '',
        email: prev.email || profile.email || '',
      }));
    }
  }, [listingId, profile]);

  useEffect(() => {
    if (!listingId || !userId) return;
    setLoadingInitial(true);
    apiRequest<{ listing: LandListing }>(`/api/listings/${listingId}`)
      .then((res) => {
        const item = res.listing;
        if (!item) return;
        setForm({
          title: item.title,
          owner_name: item.owner_name,
          contact_number: item.contact_number || '',
          email: item.email || '',
          state_id: item.state_id,
          state_name: item.state_name,
          district_id: item.district_id,
          district_name: item.district_name,
          city_village: item.city_village,
          full_address: item.full_address || '',
          land_type: item.land_type,
          intended_usage: item.intended_usage,
          land_area: String(item.land_area),
          area_unit: item.area_unit,
          rental_price: String(item.rental_price),
          payment_frequency: item.payment_frequency,
          rental_duration: item.rental_duration,
          soil_type: item.soil_type || '',
          water_availability: item.water_availability,
          borewell_available: listingHasBorewell(item),
          water_source: item.water_source || '',
          electricity_availability: item.electricity_availability,
          road_access_toggle: Boolean(item.road_accessibility?.trim()),
          road_accessibility: item.road_accessibility || '',
          additional_facilities: item.additional_facilities || '',
          description: item.description,
          status: item.status,
        });
        setExistingMedia(item.land_media || []);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load listing for editing.');
      })
      .finally(() => setLoadingInitial(false));
  }, [listingId, userId]);

  if (!userId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 space-y-4 shadow-xs">
          <h1 className="text-2xl font-bold text-[#111827]">{t('owner.addLandListing')}</h1>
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

  const handleStateChange = (stateId: string) => {
    const found = states.find((s) => s.id === stateId);
    setForm((prev) => ({
      ...prev,
      state_id: stateId,
      state_name: found?.name || '',
      district_id: '',
      district_name: '',
    }));
  };

  const handleDistrictChange = (districtId: string) => {
    const found = districts.find((d) => d.id === districtId);
    setForm((prev) => ({
      ...prev,
      district_id: districtId,
      district_name: found?.name || '',
    }));
  };

  const handleDeleteExistingMedia = async (mediaId: string) => {
    if (!listingId) return;
    try {
      await apiRequest(`/api/listings/${listingId}/media/${mediaId}`, {
        method: 'DELETE',
      });
      setExistingMedia((prev) => prev.filter((m) => m.id !== mediaId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete media file.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmitting(true);

    const payload = {
      title: form.title,
      owner_name: form.owner_name,
      contact_number: form.contact_number,
      email: form.email,
      state_id: form.state_id,
      state_name: form.state_name,
      district_id: form.district_id,
      district_name: form.district_name,
      city_village: form.city_village,
      full_address: form.full_address,
      land_type: form.land_type,
      intended_usage: form.intended_usage,
      land_area: Number(form.land_area),
      area_unit: form.area_unit,
      rental_price: Number(form.rental_price),
      payment_frequency: form.payment_frequency,
      rental_duration: form.rental_duration,
      soil_type: form.soil_type,
      water_availability: form.water_availability,
      borewell_available: form.borewell_available,
      water_source: form.water_source,
      electricity_availability: form.electricity_availability,
      road_accessibility: form.road_access_toggle
        ? form.road_accessibility || 'Available'
        : '',
      additional_facilities: form.additional_facilities,
      description: form.description,
      status: form.status,
    };

    try {
      let targetId = listingId;
      if (listingId) {
        await apiRequest(`/api/listings/${listingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        const created = await apiRequest<{ listing: LandListing }>('/api/listings', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        targetId = created.listing.id;
      }

      if (targetId) {
        const allMedia = [...queuedImages, ...queuedVideos];
        for (let i = 0; i < allMedia.length; i++) {
          const file = allMedia[i];
          setUploadStatus(`Uploading ${file.name} (${i + 1}/${allMedia.length})...`);
          const fd = new FormData();
          fd.append('file', file);
          await apiRequest(`/api/listings/${targetId}/media`, {
            method: 'POST',
            body: fd,
          });
        }
      }

      setUploadStatus('');
      setFeedback(listingId ? 'Listing updated successfully.' : 'Listing published successfully.');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save listing.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 h-96 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">
            {listingId ? t('owner.editListing') : t('owner.addLandListing')}
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">{t('owner.dashboardSubtitle')}</p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-[#111827] hover:bg-gray-50 cursor-pointer"
        >
          {t('common.cancel')}
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}
      {feedback && (
        <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 text-[#15803D] text-sm">
          {feedback}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
      >
        {/* 2-Column Responsive Form Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('owner.listingTitle')} *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Fertile Canal-Irrigated Paddy Land in Guntur"
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('seeker.landType')} *
            </label>
            <select
              value={form.land_type}
              onChange={(e) =>
                setForm({
                  ...form,
                  land_type: e.target.value as 'agricultural' | 'commercial',
                })
              }
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm bg-white"
            >
              <option value="agricultural">{t('common.agricultural')}</option>
              <option value="commercial">{t('common.commercial')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('owner.intendedUsage')} *
            </label>
            <input
              type="text"
              required
              value={form.intended_usage}
              onChange={(e) => setForm({ ...form, intended_usage: e.target.value })}
              placeholder="Farming, Poultry, Shop, Warehouse..."
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('owner.ownerName')} *
            </label>
            <input
              type="text"
              required
              value={form.owner_name}
              onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('owner.contactNumber')} *
            </label>
            <input
              type="tel"
              required
              value={form.contact_number}
              onChange={(e) => setForm({ ...form, contact_number: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('auth.email')} *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('owner.rentalDuration')} *
            </label>
            <input
              type="text"
              required
              value={form.rental_duration}
              onChange={(e) => setForm({ ...form, rental_duration: e.target.value })}
              placeholder="1 Year / 3 Years"
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('hero.stateLabel')} *
            </label>
            <select
              required
              value={form.state_id}
              onChange={(e) => handleStateChange(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm bg-white"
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
              {t('hero.districtLabel')} *
            </label>
            <select
              required
              value={form.district_id}
              disabled={!form.state_id}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm bg-white disabled:bg-gray-100"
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
              {t('seeker.cityVillage')} *
            </label>
            <input
              type="text"
              required
              value={form.city_village}
              onChange={(e) => setForm({ ...form, city_village: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('owner.fullAddress')} *
            </label>
            <input
              type="text"
              required
              value={form.full_address}
              onChange={(e) => setForm({ ...form, full_address: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                {t('common.area')} *
              </label>
              <input
                type="number"
                required
                min="0.1"
                step="0.1"
                value={form.land_area}
                onChange={(e) => setForm({ ...form, land_area: e.target.value })}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">Unit</label>
              <select
                value={form.area_unit}
                onChange={(e) =>
                  setForm({
                    ...form,
                    area_unit: e.target.value as LandListing['area_unit'],
                  })
                }
                className="w-full h-11 px-2.5 rounded-lg border border-gray-300 text-sm bg-white"
              >
                <option value="acres">{t('units.acres')}</option>
                <option value="hectares">{t('units.hectares')}</option>
                <option value="cents">{t('units.cents')}</option>
                <option value="gunthas">{t('units.gunthas')}</option>
                <option value="sq_ft">{t('units.sq_ft')}</option>
                <option value="sq_yards">{t('units.sq_yards')}</option>
                <option value="bigha">{t('units.bigha')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                {t('common.price')} (₹) *
              </label>
              <input
                type="number"
                required
                min="0"
                value={form.rental_price}
                onChange={(e) => setForm({ ...form, rental_price: e.target.value })}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                {t('owner.paymentFrequency')}
              </label>
              <select
                value={form.payment_frequency}
                onChange={(e) =>
                  setForm({
                    ...form,
                    payment_frequency: e.target.value as LandListing['payment_frequency'],
                  })
                }
                className="w-full h-11 px-2.5 rounded-lg border border-gray-300 text-sm bg-white"
              >
                <option value="monthly">{t('frequencies.monthly')}</option>
                <option value="quarterly">{t('frequencies.quarterly')}</option>
                <option value="half_yearly">{t('frequencies.half_yearly')}</option>
                <option value="yearly">{t('frequencies.yearly')}</option>
                <option value="seasonal">{t('frequencies.seasonal')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('common.soilType')}
            </label>
            <input
              type="text"
              value={form.soil_type}
              onChange={(e) => setForm({ ...form, soil_type: e.target.value })}
              placeholder="Alluvial / Black Cotton / Red Loam"
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('seeker.waterSource')}
            </label>
            <input
              type="text"
              value={form.water_source}
              onChange={(e) => setForm({ ...form, water_source: e.target.value })}
              placeholder="Canal + Borewell"
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          {/* Toggle Switches: Water, Borewell, Electricity, Road Access */}
          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-[#F8F9FA] border border-gray-200">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm font-medium text-[#111827]">{t('common.water')}</span>
              <input
                type="checkbox"
                checked={form.water_availability}
                onChange={(e) => setForm({ ...form, water_availability: e.target.checked })}
                className="w-5 h-5 accent-[#16A34A] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm font-medium text-[#111827]">
                {t('owner.borewellToggle', 'Borewell')}
              </span>
              <input
                type="checkbox"
                checked={form.borewell_available}
                onChange={(e) => setForm({ ...form, borewell_available: e.target.checked })}
                className="w-5 h-5 accent-[#16A34A] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm font-medium text-[#111827]">
                {t('owner.electricityToggle')}
              </span>
              <input
                type="checkbox"
                checked={form.electricity_availability}
                onChange={(e) =>
                  setForm({ ...form, electricity_availability: e.target.checked })
                }
                className="w-5 h-5 accent-[#16A34A] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm font-medium text-[#111827]">
                {t('owner.roadToggle')}
              </span>
              <input
                type="checkbox"
                checked={form.road_access_toggle}
                onChange={(e) => setForm({ ...form, road_access_toggle: e.target.checked })}
                className="w-5 h-5 accent-[#16A34A] cursor-pointer"
              />
            </label>
          </div>

          {form.road_access_toggle && (
            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                {t('common.roadAccess')}
              </label>
              <input
                type="text"
                value={form.road_accessibility}
                onChange={(e) => setForm({ ...form, road_accessibility: e.target.value })}
                placeholder="Paved Village Road / Highway"
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
              />
            </div>
          )}

          <div className={form.road_access_toggle ? '' : 'md:col-span-2'}>
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('owner.additionalFacilities')}
            </label>
            <input
              type="text"
              value={form.additional_facilities}
              onChange={(e) => setForm({ ...form, additional_facilities: e.target.value })}
              placeholder="Fencing, Tool Shed, 3-Phase Motor..."
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#6B7280] mb-1">
              {t('owner.description')} *
            </label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full p-3 rounded-lg border border-gray-300 text-sm"
            />
          </div>
        </div>

        {/* Dashed Upload Areas for Images & Videos */}
        <div className="space-y-4 pt-2 border-t border-gray-100">
          <h2 className="text-base font-bold text-[#111827]">{t('owner.mediaSection')}</h2>

          {existingMedia.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {existingMedia.map((m) => (
                <div
                  key={m.id}
                  className="relative rounded-xl border border-gray-200 overflow-hidden bg-gray-50"
                >
                  {m.media_type === 'image' ? (
                    <img
                      src={m.public_url}
                      alt={m.file_name}
                      className="w-full h-28 object-cover"
                    />
                  ) : (
                    <video src={m.public_url} className="w-full h-28 object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteExistingMedia(m.id)}
                    aria-label="Delete media"
                    className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Images Upload Dropzone */}
            <label className="border-2 border-dashed border-gray-300 hover:border-[#16A34A] rounded-xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-colors bg-[#F8F9FA]">
              <ImagePlus className="w-7 h-7 text-[#16A34A] mb-2" />
              <span className="text-sm font-semibold text-[#111827]">
                {t('owner.uploadImages')}
              </span>
              <span className="text-xs text-[#6B7280] mt-1">{t('owner.uploadHint')}</span>
              {queuedImages.length > 0 && (
                <span className="mt-2 text-xs font-semibold text-[#16A34A]">
                  {queuedImages.length} selected
                </span>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) {
                    setQueuedImages((prev) => [...prev, ...Array.from(e.target.files!)]);
                  }
                }}
              />
            </label>

            {/* Video Upload Dropzone */}
            <label className="border-2 border-dashed border-gray-300 hover:border-[#16A34A] rounded-xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-colors bg-[#F8F9FA]">
              <Video className="w-7 h-7 text-[#16A34A] mb-2" />
              <span className="text-sm font-semibold text-[#111827]">
                {t('owner.uploadVideos')}
              </span>
              <span className="text-xs text-[#6B7280] mt-1">{t('owner.uploadHint')}</span>
              {queuedVideos.length > 0 && (
                <span className="mt-2 text-xs font-semibold text-[#16A34A]">
                  {queuedVideos.length} selected
                </span>
              )}
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) {
                    setQueuedVideos((prev) => [...prev, ...Array.from(e.target.files!)]);
                  }
                }}
              />
            </label>

          </div>

          {queuedImages.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {queuedImages.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-50 border border-green-200 text-xs text-[#15803D]"
                >
                  <span className="truncate max-w-[160px]">{file.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setQueuedImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {uploadStatus && (
            <p className="text-sm font-medium text-[#15803D] bg-green-50 border border-green-200 rounded-lg p-3">
              {uploadStatus}
            </p>
          )}
        </div>

        {/* Full-Width Green Submit Button */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full h-12 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
        >
          {submitting
            ? t('common.loading')
            : listingId
            ? t('common.save')
            : t('owner.addLandListing')}
        </button>
      </form>
    </div>
  );
}
