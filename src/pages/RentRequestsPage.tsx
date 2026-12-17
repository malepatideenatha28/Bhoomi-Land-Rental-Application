import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, FileText, Inbox, MapPin, MessageSquareText, Phone, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../services/api';
import type { RentalRequest } from '../types';

interface RentRequestsPageProps {
  onRequireAuth: () => void;
  onViewLand: (id: string) => void;
  onCreateAgreement?: () => void;
}

export function RentRequestsPage({
  onRequireAuth,
  onViewLand,
  onCreateAgreement,
}: RentRequestsPageProps) {
  const { t } = useTranslation();
  const { userId } = useAuth();

  const [tab, setTab] = useState<'incoming' | 'outgoing'>('incoming');
  const [incoming, setIncoming] = useState<RentalRequest[]>([]);
  const [outgoing, setOutgoing] = useState<RentalRequest[]>([]);
  const [responseNotes, setResponseNotes] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const hasAutoSelectedTab = useRef(false);

  const loadRequests = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const [inRes, outRes] = await Promise.all([
        apiRequest<{ requests: RentalRequest[] }>('/api/rentals?scope=incoming'),
        apiRequest<{ requests: RentalRequest[] }>('/api/rentals?scope=outgoing'),
      ]);
      const inList = inRes.requests || [];
      const outList = outRes.requests || [];
      setIncoming(inList);
      setOutgoing(outList);
      if (!hasAutoSelectedTab.current) {
        hasAutoSelectedTab.current = true;
        if (inList.length === 0 && outList.length > 0) {
          setTab('outgoing');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load rental requests.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  if (!userId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 space-y-4 shadow-xs">
          <h1 className="text-2xl font-bold text-[#111827]">{t('requests.title')}</h1>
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

  const handleStatusUpdate = async (
    requestId: string,
    status: 'accepted' | 'rejected' | 'completed' | 'cancelled'
  ) => {
    setError('');
    setUpdatingId(requestId);
    const note = (responseNotes[requestId] || '').trim();
    try {
      await apiRequest(`/api/rentals/${requestId}/status`, {
        method: 'PATCH',
        body: JSON.stringify(note ? { status, note } : { status }),
      });
      setResponseNotes((prev) => {
        const next = { ...prev };
        delete next[requestId];
        return next;
      });
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update rental request.');
    } finally {
      setUpdatingId(null);
    }
  };

  const activeList = tab === 'incoming' ? incoming : outgoing;

  const getStatusBadgeClass = (status: RentalRequest['status']) => {
    if (status === 'accepted' || status === 'completed') {
      return 'bg-green-50 text-[#15803D] border-green-200';
    }
    if (status === 'rejected' || status === 'cancelled') {
      return 'bg-red-50 text-red-700 border-red-200';
    }
    return 'bg-amber-50 text-amber-800 border-amber-200';
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">{t('requests.title')}</h1>
        <p className="text-sm text-[#6B7280] mt-1">{t('requests.subtitle')}</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('incoming')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'incoming'
              ? 'bg-[#16A34A] text-white'
              : 'bg-white border border-gray-200 text-[#4B5563] hover:bg-gray-50'
          }`}
        >
          {t('requests.incomingTab')} ({incoming.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('outgoing')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'outgoing'
              ? 'bg-[#16A34A] text-white'
              : 'bg-white border border-gray-200 text-[#4B5563] hover:bg-gray-50'
          }`}
        >
          {t('requests.outgoingTab')} ({outgoing.length})
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl h-36 animate-pulse" />
          ))}
        </div>
      ) : activeList.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center max-w-lg mx-auto shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center mx-auto">
            <Inbox className="w-6 h-6" />
          </div>
          <p className="text-base font-semibold text-[#111827]">
            {tab === 'incoming' ? t('requests.emptyIncoming') : t('requests.emptyOutgoing')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((req) => {
            const isDemo = Boolean(req.is_demo || req.listing?.is_demo || !req.owner_id);
            const displayPrice = req.proposed_price ?? req.listing?.rental_price;
            const contactPhone =
              tab === 'incoming'
                ? req.seeker?.phone || ''
                : req.owner?.phone || req.listing?.contact_number || '';
            const cleanTel = contactPhone.replace(/[^\d+]/g, '');
            const canTypeResponse =
              (tab === 'incoming' || (tab === 'outgoing' && isDemo)) &&
              (req.status === 'pending' || req.status === 'accepted');
            const isBusy = updatingId === req.id;
            const sortedEvents = [...(req.events || [])].sort(
              (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            );

            return (
              <div
                key={req.id}
                className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-[#111827]">
                        {req.listing?.title || 'Land Listing'}
                      </h2>
                      {isDemo && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold">
                          {t('common.demoListing', 'Demo Listing')}
                        </span>
                      )}
                    </div>
                    {req.listing?.district_name && (
                      <p className="text-xs text-[#6B7280] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#16A34A]" />
                        <span>
                          {req.listing.city_village ? `${req.listing.city_village}, ` : ''}
                          {req.listing.district_name}, {req.listing.state_name}
                        </span>
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7280] mt-1">
                      <span>
                        {tab === 'incoming'
                          ? `${t('agreements.seekerName')}: ${req.seeker?.full_name || 'User'}`
                          : `${t('agreements.ownerName')}: ${req.owner?.full_name || req.listing?.owner_name || 'Landowner'}`}
                      </span>
                      {contactPhone && cleanTel.length >= 7 && (
                        <a
                          href={`tel:${cleanTel}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#16A34A] hover:underline"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{contactPhone}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-md border text-xs font-bold uppercase ${getStatusBadgeClass(
                      req.status
                    )}`}
                  >
                    {t(`requests.status_${req.status}`, req.status)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-[#4B5563]">
                  {displayPrice !== undefined && displayPrice !== null && (
                    <span>
                      {t('details.proposedPrice', 'Proposed Price')}:{' '}
                      <strong className="text-[#16A34A] tabular-nums">
                        ₹{Number(displayPrice).toLocaleString('en-IN')}
                      </strong>
                    </span>
                  )}
                  <span>
                    {t('details.intendedPurpose')}:{' '}
                    <strong className="text-[#111827]">{req.intended_purpose}</strong>
                  </span>
                  <span>
                    {t('details.proposedDuration')}:{' '}
                    <strong className="text-[#111827]">{req.proposed_duration}</strong>
                  </span>
                  <span>
                    {t('details.proposedStartDate')}:{' '}
                    <strong className="text-[#111827] tabular-nums">
                      {req.proposed_start_date}
                    </strong>
                  </span>
                  <span className="text-gray-400 tabular-nums">
                    {new Date(req.updated_at || req.created_at).toLocaleString()}
                  </span>
                </div>

                {req.message && (
                  <p className="text-sm text-[#4B5563] bg-[#F8F9FA] border border-gray-100 rounded-lg p-3">
                    <span className="font-semibold text-[#111827]">
                      {t('requests.seekerMessageLabel', 'Request Message')}:{' '}
                    </span>
                    {req.message}
                  </p>
                )}

                {req.owner_response_note && (
                  <div className="text-sm bg-green-50/70 border border-green-200 rounded-lg p-3 flex items-start gap-2 text-[#15803D]">
                    <MessageSquareText className="w-4 h-4 shrink-0 mt-0.5 text-[#16A34A]" />
                    <div>
                      <span className="font-semibold text-xs uppercase tracking-wide block text-[#15803D]">
                        {t('requests.ownerResponseLabel', 'Owner Response')}
                      </span>
                      <p className="text-sm text-[#111827] mt-0.5 whitespace-pre-line">
                        {req.owner_response_note}
                      </p>
                    </div>
                  </div>
                )}

                {sortedEvents.length > 1 && (
                  <div className="bg-gray-50 border border-gray-100 rounded-lg px-3 py-2 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                      {t('requests.statusHistory', 'Status History')}
                    </p>
                    {sortedEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#4B5563]"
                      >
                        <span>
                          <strong className="capitalize text-[#111827]">{ev.new_status}</strong>
                          {ev.note ? ` — ${ev.note}` : ''}
                        </span>
                        <span className="text-[10px] text-gray-400 tabular-nums">
                          {new Date(ev.created_at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {isDemo && tab === 'outgoing' && req.status === 'pending' && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    {t(
                      'requests.demoWorkflowHint',
                      'Demo Listing: you can type a simulated owner response and test Accept or Reject below, then create a Digital Agreement.'
                    )}
                  </p>
                )}

                {canTypeResponse && (
                  <div className="space-y-1">
                    <label
                      htmlFor={`resp-note-${req.id}`}
                      className="block text-xs font-semibold text-[#4B5563]"
                    >
                      {isDemo && tab === 'outgoing'
                        ? t('requests.demoResponseInputLabel', 'Simulated Owner Response (Optional)')
                        : t('requests.ownerResponseInputLabel', 'Your Response Note (Optional)')}
                    </label>
                    <textarea
                      id={`resp-note-${req.id}`}
                      rows={2}
                      maxLength={500}
                      value={responseNotes[req.id] || ''}
                      onChange={(e) =>
                        setResponseNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder={t(
                        'requests.ownerResponsePlaceholder',
                        'Write a message for the other party before accepting, rejecting, or completing (e.g., visit timing, terms, or reason)...'
                      )}
                      className="w-full p-2.5 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:border-[#16A34A]"
                    />
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => onViewLand(req.listing_id)}
                    className="px-3.5 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-[#111827] hover:bg-gray-50 cursor-pointer"
                  >
                    {t('home.viewDetails')}
                  </button>

                  {onCreateAgreement && (req.status === 'pending' || req.status === 'accepted') && (
                    <button
                      type="button"
                      onClick={onCreateAgreement}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg border border-[#16A34A] text-[#15803D] hover:bg-[#16A34A]/10 text-xs font-semibold cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{t('requests.createAgreement', 'Create Agreement')}</span>
                    </button>
                  )}

                  {tab === 'incoming' && req.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(req.id, 'accepted')}
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t('owner.acceptRequest')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(req.id, 'rejected')}
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{t('owner.rejectRequest')}</span>
                      </button>
                    </>
                  )}

                  {tab === 'incoming' && req.status === 'accepted' && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(req.id, 'completed')}
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t('owner.completeRental')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(req.id, 'cancelled')}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{t('requests.cancelRequest')}</span>
                      </button>
                    </>
                  )}

                  {tab === 'outgoing' && req.status === 'pending' && (
                    <>
                      {isDemo && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusUpdate(req.id, 'accepted')}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t('requests.demoAccept', 'Accept (Demo Test)')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusUpdate(req.id, 'rejected')}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg border border-amber-300 text-amber-800 hover:bg-amber-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{t('requests.demoReject', 'Reject (Demo Test)')}</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(req.id, 'cancelled')}
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{t('requests.cancelRequest')}</span>
                      </button>
                    </>
                  )}

                  {tab === 'outgoing' && isDemo && req.status === 'accepted' && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(req.id, 'completed')}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t('requests.demoComplete', 'Complete (Demo Test)')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(req.id, 'cancelled')}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{t('requests.cancelRequest')}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
