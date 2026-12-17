import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Droplets,
  Eye,
  Mail,
  MapPin,
  Phone,
  Send,
  Sprout,
  Star,
  User,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../services/api';
import {
  formatAreaDisplay,
  formatMonthlyPriceDisplay,
  listingHasBorewell,
} from '../utils/listingFormat';
import type { LandListing, RentalRequest, ReviewItem } from '../types';

interface LandDetailsPageProps {
  listingId: string;
  onBack: () => void;
  onRequireAuth: () => void;
}

export function LandDetailsPage({ listingId, onBack, onRequireAuth }: LandDetailsPageProps) {
  const { t } = useTranslation();
  const { userId, profile } = useAuth();

  const [listing, setListing] = useState<LandListing | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [completedRentals, setCompletedRentals] = useState<RentalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Rental Request State
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [proposedPrice, setProposedPrice] = useState('');
  const [proposedDuration, setProposedDuration] = useState('1 Year');
  const [intendedPurpose, setIntendedPurpose] = useState('');
  const [proposedStartDate, setProposedStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [message, setMessage] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqFeedback, setReqFeedback] = useState('');

  // Review Form State
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [landExperience, setLandExperience] = useState('');
  const [facilityFeedback, setFacilityFeedback] = useState('');
  const [selectedRentalId, setSelectedRentalId] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    Promise.all([
      apiRequest<{ listing: LandListing }>(`/api/listings/${listingId}`),
      apiRequest<{ reviews: ReviewItem[] }>(`/api/reviews/listing/${listingId}`),
    ])
      .then(([listingRes, reviewRes]) => {
        if (!active) return;
        setListing(listingRes.listing);
        setIntendedPurpose(listingRes.listing.intended_usage || '');
        setProposedDuration(listingRes.listing.rental_duration || '1 Year');
        setProposedPrice(String(listingRes.listing.rental_price || ''));
        const imgs = (listingRes.listing.land_media || []).filter((m) => m.media_type === 'image');
        setSelectedImage(imgs[0]?.public_url || null);
        setReviews(reviewRes.reviews || []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load listing.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (userId) {
      apiRequest<{ requests: RentalRequest[] }>('/api/rentals?scope=outgoing')
        .then((res) => {
          if (!active) return;
          const eligible = (res.requests || []).filter(
            (r) => r.listing_id === listingId && r.status === 'completed'
          );
          setCompletedRentals(eligible);
          if (eligible[0]) setSelectedRentalId(eligible[0].id);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [listingId, userId]);

  const handleRentalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      onRequireAuth();
      return;
    }
    setSubmittingReq(true);
    setReqFeedback('');
    try {
      await apiRequest('/api/rentals', {
        method: 'POST',
        body: JSON.stringify({
          listing_id: listingId,
          proposed_price: proposedPrice ? Number(proposedPrice) : undefined,
          proposed_duration: proposedDuration,
          intended_purpose: intendedPurpose,
          proposed_start_date: proposedStartDate,
          message,
        }),
      });
      setReqFeedback(
        listing?.is_demo
          ? t(
              'details.demoRequestSent',
              'Demo rental request created! Open Rent Requests to test Accept/Reject and Digital Agreement generation.'
            )
          : t('details.requestSent', 'Rental request sent successfully! Track updates in Rent Request.')
      );
      setShowRequestForm(false);
      setMessage('');
    } catch (err) {
      setReqFeedback(err instanceof Error ? err.message : 'Failed to send request.');
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRentalId) return;
    setReviewMsg('');
    try {
      const res = await apiRequest<{ review: ReviewItem }>('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          listing_id: listingId,
          rental_request_id: selectedRentalId,
          rating,
          feedback,
          land_experience: landExperience,
          facility_feedback: facilityFeedback,
        }),
      });
      setReviews((prev) => [res.review, ...prev]);
      setFeedback('');
      setLandExperience('');
      setFacilityFeedback('');
      setReviewMsg('Thank you! Your review has been published.');
    } catch (err) {
      setReviewMsg(err instanceof Error ? err.message : 'Failed to submit review.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 text-center text-[#6B7280]">
        {t('common.loading')}
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#16A34A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('common.back')}</span>
        </button>
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-800">
          {error || 'Listing not found.'}
        </div>
      </div>
    );
  }

  const images = (listing.land_media || []).filter((m) => m.media_type === 'image');
  const videos = (listing.land_media || []).filter((m) => m.media_type === 'video');
  const isCommercial = listing.land_type === 'commercial';
  const isRented = listing.status === 'rented';
  const hasBorewellFlag = listingHasBorewell(listing);
  const priceDisplay = formatMonthlyPriceDisplay(
    listing.rental_price,
    listing.payment_frequency,
    t(`frequencies.${listing.payment_frequency}`),
    t('frequencies.monthly')
  );
  const areaDisplay = formatAreaDisplay(
    listing.land_area,
    listing.area_unit,
    t(`units.${listing.area_unit}`)
  );

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#16A34A] hover:text-[#15803D] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t('common.back')}</span>
      </button>

      {/* Top Layout: Gallery + Key Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-gray-100 border border-gray-200">
            {selectedImage ? (
              <img
                src={selectedImage}
                alt={listing.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[#16A34A] bg-[#16A34A]/5">
                <Sprout className="w-14 h-14 mb-2" />
                <span className="font-semibold">{listing.intended_usage}</span>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImage(img.public_url)}
                  className={`w-24 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                    selectedImage === img.public_url ? 'border-[#16A34A]' : 'border-gray-200'
                  }`}
                >
                  <img
                    src={img.public_url}
                    alt={img.file_name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {videos.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs space-y-3">
              <h3 className="font-bold text-[#111827]">{t('details.videos')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {videos.map((vid) => (
                  <video
                    key={vid.id}
                    src={vid.public_url}
                    controls
                    className="w-full rounded-lg border border-gray-200 bg-black aspect-video"
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="text-xs font-medium text-[#6B7280] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`px-2.5 py-0.5 rounded-md font-semibold text-white ${
                    isCommercial ? 'bg-[#2563EB]' : 'bg-[#16A34A]'
                  }`}
                >
                  {t(`common.${listing.land_type}`)} · {listing.intended_usage}
                </span>
                {listing.is_demo && (
                  <span className="px-2 py-0.5 rounded-md font-bold bg-[#F59E0B] text-white">
                    {t('common.demoListing', 'Demo Listing')}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Eye className="w-3.5 h-3.5" />
                  {listing.view_count ?? 0}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-md font-bold ${
                    isRented
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-green-50 text-[#15803D] border border-green-200'
                  }`}
                >
                  {isRented
                    ? t('owner.statusRented', 'Rented')
                    : t('owner.statusAvailable', 'Available')}
                </span>
              </div>
            </div>

            {listing.is_demo && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {t(
                  'details.demoNotice',
                  'This is a Demo Listing for testing search, rent requests, and digital agreement drafting.'
                )}
              </div>
            )}

            <h1 className="text-2xl font-bold text-[#111827]">{listing.title}</h1>

            <p className="flex items-start gap-2 text-sm text-[#6B7280]">
              <MapPin className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
              <span>
                {listing.full_address || listing.city_village}, {listing.district_name},{' '}
                {listing.state_name}
              </span>
            </p>

            <div className="pt-3 border-t border-gray-100 flex items-baseline justify-between gap-4">
              <div>
                <span className="text-3xl font-extrabold text-[#16A34A] tabular-nums">
                  {priceDisplay.primary}
                </span>
                <span className="text-sm text-[#6B7280] ml-1">{priceDisplay.primarySuffix}</span>
                {priceDisplay.secondary && (
                  <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                    {priceDisplay.secondary}
                  </p>
                )}
              </div>
              <div className="text-right">
                <span className="text-base font-bold text-[#111827] tabular-nums">
                  {areaDisplay.primary}
                </span>
                {areaDisplay.secondary && (
                  <p className="text-xs text-[#6B7280] tabular-nums">{areaDisplay.secondary}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm pt-2">
              <div className="p-3 rounded-lg bg-[#F8F9FA] border border-gray-100">
                <span className="block text-xs text-[#6B7280]">{t('owner.rentalDuration')}</span>
                <span className="font-semibold text-[#111827]">{listing.rental_duration}</span>
              </div>
              <div className="p-3 rounded-lg bg-[#F8F9FA] border border-gray-100">
                <span className="block text-xs text-[#6B7280]">{t('common.soilType')}</span>
                <span className="font-semibold text-[#111827]">
                  {listing.soil_type || 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#F8F9FA] border border-gray-100 flex items-center gap-2">
                <Droplets className="w-4 h-4 text-[#2563EB] shrink-0" />
                <div>
                  <span className="block text-xs text-[#6B7280]">{t('common.water')}</span>
                  <span className="font-semibold text-[#111827]">
                    {listing.water_availability
                      ? listing.water_source || t('common.available')
                      : t('common.notAvailable')}
                  </span>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8F9FA] border border-gray-100 flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <div>
                  <span className="block text-xs text-[#6B7280]">{t('common.electricity')}</span>
                  <span className="font-semibold text-[#111827]">
                    {listing.electricity_availability
                      ? t('common.available')
                      : t('common.notAvailable')}
                  </span>
                </div>
              </div>
              <div className="col-span-2 p-3 rounded-lg bg-[#F8F9FA] border border-gray-100 flex items-center justify-between text-xs sm:text-sm">
                <span className="text-[#6B7280]">{t('common.borewell', 'Borewell')}</span>
                <span className="font-semibold text-[#111827]">
                  {hasBorewellFlag ? t('common.available') : t('common.notAvailable')}
                </span>
              </div>
            </div>

            {reqFeedback && (
              <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-[#15803D] text-sm">
                {reqFeedback}
              </div>
            )}

            {listing.owner_id !== userId &&
              (isRented ? (
                <div className="w-full py-3 px-4 rounded-xl bg-blue-50 border border-blue-200 text-[#2563EB] font-semibold text-sm text-center">
                  {t('details.currentlyRented', 'This land is currently rented')}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (!userId) {
                      onRequireAuth();
                      return;
                    }
                    setShowRequestForm((v) => !v);
                  }}
                  className="w-full py-3 px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{t('details.sendRequest')}</span>
                </button>
              ))}

            {showRequestForm && (
              <form
                onSubmit={handleRentalSubmit}
                className="pt-4 border-t border-gray-200 space-y-3"
              >
                <div className="p-3 rounded-lg bg-[#F8F9FA] border border-gray-200 text-xs space-y-1">
                  <p>
                    <span className="text-[#6B7280]">{t('details.landTitleLabel', 'Land Title')}: </span>
                    <strong className="text-[#111827]">{listing.title}</strong>
                  </p>
                  <p>
                    <span className="text-[#6B7280]">{t('agreements.ownerName')}: </span>
                    <strong className="text-[#111827]">{listing.owner_name}</strong>
                  </p>
                  <p>
                    <span className="text-[#6B7280]">{t('agreements.seekerName')}: </span>
                    <strong className="text-[#111827]">{profile?.full_name || 'You'}</strong>
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                      {t('details.proposedPrice', 'Proposed Rental Price (₹)')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={proposedPrice}
                      onChange={(e) => setProposedPrice(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                      {t('details.proposedDuration')}
                    </label>
                    <input
                      type="text"
                      required
                      value={proposedDuration}
                      onChange={(e) => setProposedDuration(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                    {t('details.intendedPurpose')}
                  </label>
                  <input
                    type="text"
                    required
                    value={intendedPurpose}
                    onChange={(e) => setIntendedPurpose(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                    {t('details.proposedStartDate')}
                  </label>
                  <input
                    type="date"
                    required
                    value={proposedStartDate}
                    onChange={(e) => setProposedStartDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                    {t('details.messageToOwner')}
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3 rounded-lg border border-gray-300 text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={submittingReq}
                    className="flex-1 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {submittingReq ? t('common.loading') : t('details.submitRequest')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRequestForm(false)}
                    className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-medium cursor-pointer"
                  >
                    {t('common.cancel')}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Owner Info */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-[#111827]">{t('details.ownerInfo')}</h2>
            <div className="space-y-2 text-sm text-[#4B5563]">
              <p className="flex items-center gap-2">
                {listing.owner?.avatar_url ? (
                  <img
                    src={listing.owner.avatar_url}
                    alt={listing.owner_name}
                    className="w-6 h-6 rounded-full object-cover border border-gray-200"
                  />
                ) : (
                  <User className="w-4 h-4 text-[#16A34A]" />
                )}
                <span className="font-medium text-[#111827]">{listing.owner_name}</span>
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#16A34A] shrink-0" />
                  {userId && listing.contact_number && listing.contact_number !== 'Sign in to view' ? (
                    <a
                      href={`tel:${listing.contact_number.replace(/[^\d+]/g, '')}`}
                      className="font-medium text-[#111827] hover:text-[#16A34A] hover:underline"
                    >
                      {listing.contact_number}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={onRequireAuth}
                      className="text-[#16A34A] font-medium hover:underline cursor-pointer"
                    >
                      {t('details.signInToViewContact', 'Sign in to view mobile number')}
                    </button>
                  )}
                </p>
                {userId && listing.contact_number && listing.contact_number !== 'Sign in to view' && (
                  <a
                    href={`tel:${listing.contact_number.replace(/[^\d+]/g, '')}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16A34A]/10 hover:bg-[#16A34A] text-[#15803D] hover:text-white text-xs font-semibold transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{t('details.callOwner', 'Call Owner')}</span>
                  </a>
                )}
              </div>
              {listing.email && (
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#16A34A]" />
                  <span>{listing.email}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Description, Facilities & Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-xl font-bold text-[#111827]">{t('details.overview')}</h2>
          <p className="text-[#4B5563] whitespace-pre-line leading-relaxed">{listing.description}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100 text-sm">
            <div>
              <span className="font-semibold text-[#111827]">{t('common.roadAccess')}: </span>
              <span className="text-[#6B7280]">{listing.road_accessibility || 'N/A'}</span>
            </div>
            <div>
              <span className="font-semibold text-[#111827]">
                {t('owner.additionalFacilities')}:{' '}
              </span>
              <span className="text-[#6B7280]">{listing.additional_facilities || 'None'}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-xl font-bold text-[#111827] flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#16A34A]" />
            <span>{t('details.locationDetails', 'Location Details')}</span>
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="p-3 rounded-lg bg-[#F8F9FA] border border-gray-100">
              <dt className="text-xs text-[#6B7280]">{t('hero.stateLabel')}</dt>
              <dd className="font-semibold text-[#111827]">{listing.state_name}</dd>
            </div>
            <div className="p-3 rounded-lg bg-[#F8F9FA] border border-gray-100">
              <dt className="text-xs text-[#6B7280]">{t('hero.districtLabel')}</dt>
              <dd className="font-semibold text-[#111827]">{listing.district_name}</dd>
            </div>
            <div className="p-3 rounded-lg bg-[#F8F9FA] border border-gray-100">
              <dt className="text-xs text-[#6B7280]">{t('seeker.cityVillage')}</dt>
              <dd className="font-semibold text-[#111827]">{listing.city_village}</dd>
            </div>
            <div className="p-3 rounded-lg bg-[#F8F9FA] border border-gray-100">
              <dt className="text-xs text-[#6B7280]">{t('owner.fullAddress')}</dt>
              <dd className="font-semibold text-[#111827]">
                {listing.full_address || `${listing.city_village}, ${listing.district_name}, ${listing.state_name}`}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Ratings & Feedback */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-[#111827]">{t('details.reviewsTitle')}</h2>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#111827] tabular-nums">
            <Star className="w-5 h-5 fill-[#F59E0B] text-[#F59E0B]" />
            <span>
              {listing.review_count > 0
                ? `${Number(listing.average_rating).toFixed(1)} (${listing.review_count})`
                : t('common.noRating')}
            </span>
          </div>
        </div>

        {completedRentals.length > 0 && (
          <form
            onSubmit={handleReviewSubmit}
            className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3"
          >
            <h3 className="font-bold text-[#111827] text-sm">{t('details.submitReview')}</h3>
            {reviewMsg && <p className="text-sm text-[#15803D] font-medium">{reviewMsg}</p>}
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= rating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              required
              rows={2}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder={t('details.reviewsTitle')}
              className="w-full p-2.5 rounded-lg border border-gray-300 text-sm bg-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={landExperience}
                onChange={(e) => setLandExperience(e.target.value)}
                placeholder={t('details.landExperience')}
                className="h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white"
              />
              <input
                type="text"
                value={facilityFeedback}
                onChange={(e) => setFacilityFeedback(e.target.value)}
                placeholder={t('details.facilityFeedback')}
                className="h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
            >
              {t('common.submit')}
            </button>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-sm text-[#6B7280]">{t('common.noRating')}</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {reviews.map((rev) => (
              <div key={rev.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#111827]">
                    {rev.reviewer?.full_name || 'Renter'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#F59E0B] font-semibold tabular-nums">
                    <Star className="w-4 h-4 fill-[#F59E0B]" />
                    {rev.rating}/5
                  </span>
                </div>
                <p className="text-sm text-[#4B5563]">{rev.feedback}</p>
                {(rev.land_experience || rev.facility_feedback) && (
                  <p className="text-xs text-[#6B7280]">
                    {[rev.land_experience, rev.facility_feedback].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
