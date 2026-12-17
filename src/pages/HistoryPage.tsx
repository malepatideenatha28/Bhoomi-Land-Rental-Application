import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  MessageSquare,
  Mic,
  Search,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../services/api';
import { formatAgreementStatus } from '../utils/listingFormat';
import type { AIConversation } from '../types';
import type { SeekerFilterState } from './SeekerPage';

interface HistoryPayload {
  aiConversations: AIConversation[];
  voiceInteractions: Array<{
    id: string;
    conversation_id: string;
    voice_transcript: string;
    created_at: string;
  }>;
  searchHistory: Array<{
    id: string;
    query_text: string;
    filters_json: Record<string, unknown>;
    result_count: number;
    created_at: string;
  }>;
  recentlyViewed: Array<{
    id: string;
    entity_id: string;
    details_json: { title?: string; location?: string; rental_price?: number };
    created_at: string;
  }>;
  rentalRequests: Array<{
    id: string;
    listing_id: string;
    intended_purpose: string;
    proposed_duration: string;
    proposed_price?: number | null;
    status: string;
    owner_response_note?: string | null;
    created_at: string;
    listing?: { title?: string; district_name?: string; state_name?: string; is_demo?: boolean };
  }>;
  agreements: Array<{
    id: string;
    agreement_code: string;
    status: string;
    rental_amount: number;
    land_title?: string | null;
    updated_at: string;
    listing?: { title?: string; is_demo?: boolean };
  }>;
  activityLogs: Array<{
    id: string;
    action_type: string;
    entity_type: string;
    entity_id?: string | null;
    details_json?: Record<string, unknown> | null;
    created_at: string;
  }>;
}

interface HistoryPageProps {
  onRequireAuth: () => void;
  onReopenAIConversation: (conversationId: string) => void;
  onViewLand: (listingId: string) => void;
  onReopenSearch?: (filters: Partial<SeekerFilterState>) => void;
}

type HistoryTab = 'all' | 'ai' | 'voice' | 'search' | 'viewed' | 'requests' | 'agreements';

export function HistoryPage({
  onRequireAuth,
  onReopenAIConversation,
  onViewLand,
  onReopenSearch,
}: HistoryPageProps) {
  const { t } = useTranslation();
  const { userId } = useAuth();

  const [tab, setTab] = useState<HistoryTab>('all');
  const [query, setQuery] = useState('');
  const [data, setData] = useState<HistoryPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);

  const loadHistory = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await apiRequest<HistoryPayload>('/api/history');
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const q = query.trim().toLowerCase();

  const unifiedTimeline = useMemo(() => {
    if (!data) return [];
    const items: Array<{
      uid: string;
      category: 'ai' | 'voice' | 'search' | 'viewed' | 'requests' | 'agreements' | 'activity';
      title: string;
      subtitle: string;
      timestamp: string;
      rawId: string;
      listingId?: string;
      convId?: string;
      filtersJson?: Record<string, unknown>;
      deletableType?: 'ai' | 'voice' | 'search' | 'activity';
    }> = [];

    for (const c of data.aiConversations) {
      items.push({
        uid: `ai-${c.id}`,
        category: 'ai',
        title: c.title,
        subtitle: `${t('history.aiChats')} · ${c.language.toUpperCase()}`,
        timestamp: c.updated_at,
        rawId: c.id,
        convId: c.id,
        deletableType: 'ai',
      });
    }
    for (const v of data.voiceInteractions) {
      items.push({
        uid: `voice-${v.id}`,
        category: 'voice',
        title: `"${v.voice_transcript}"`,
        subtitle: t('history.voiceLogs'),
        timestamp: v.created_at,
        rawId: v.id,
        convId: v.conversation_id,
        deletableType: 'voice',
      });
    }
    for (const s of data.searchHistory) {
      items.push({
        uid: `search-${s.id}`,
        category: 'search',
        title: s.query_text || 'Filtered Land Search',
        subtitle: `${t('history.searches')} · ${s.result_count} results`,
        timestamp: s.created_at,
        rawId: s.id,
        filtersJson: s.filters_json,
        deletableType: 'search',
      });
    }
    for (const v of data.recentlyViewed) {
      items.push({
        uid: `viewed-${v.id}`,
        category: 'viewed',
        title: v.details_json?.title || 'Land Listing',
        subtitle: `${t('history.viewedLands')}${
          v.details_json?.location ? ` · ${v.details_json.location}` : ''
        }`,
        timestamp: v.created_at,
        rawId: v.id,
        listingId: v.entity_id,
      });
    }
    for (const r of data.rentalRequests) {
      items.push({
        uid: `req-${r.id}`,
        category: 'requests',
        title: `${r.listing?.title || 'Land'} (${r.intended_purpose})`,
        subtitle: `${t('history.requests')} · ${r.status} · ${r.proposed_duration}${
          r.owner_response_note ? ` · ${t('requests.ownerResponseLabel', 'Response')}: ${r.owner_response_note}` : ''
        }`,
        timestamp: r.created_at,
        rawId: r.id,
        listingId: r.listing_id,
      });
    }
    for (const a of data.agreements) {
      items.push({
        uid: `agr-${a.id}`,
        category: 'agreements',
        title: `${a.agreement_code} — ${a.listing?.title || a.land_title || t('agreements.customAgreement', 'Custom Land Agreement')}`,
        subtitle: `${t('history.agreements')} · ${formatAgreementStatus(a.status)} · ₹${Number(
          a.rental_amount
        ).toLocaleString('en-IN')}`,
        timestamp: a.updated_at,
        rawId: a.id,
      });
    }
    for (const act of data.activityLogs) {
      if (['land_viewed', 'land_search'].includes(act.action_type)) continue;
      const details = act.details_json || {};
      const label =
        (typeof details.summary === 'string' && details.summary) ||
        (typeof details.title === 'string' && details.title) ||
        (typeof details.agreement_code === 'string' && details.agreement_code) ||
        act.action_type.replace(/_/g, ' ');
      items.push({
        uid: `act-${act.id}`,
        category: 'activity',
        title: label,
        subtitle: `${act.entity_type} · ${act.action_type.replace(/_/g, ' ')}`,
        timestamp: act.created_at,
        rawId: act.id,
        deletableType: 'activity',
      });
    }

    return items
      .filter(
        (it) =>
          !q ||
          it.title.toLowerCase().includes(q) ||
          it.subtitle.toLowerCase().includes(q)
      )
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [data, q, t]);

  if (!userId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-xs space-y-4">
          <h1 className="text-2xl font-bold text-[#111827]">{t('history.title')}</h1>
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

  const handleDelete = async (type: 'ai' | 'voice' | 'search' | 'activity', id: string) => {
    await apiRequest(`/api/history/${type}/${id}`, { method: 'DELETE' });
    await loadHistory();
  };

  const handleClearTab = async () => {
    const clearKey =
      tab === 'all'
        ? 'all'
        : tab === 'ai' || tab === 'voice' || tab === 'search' || tab === 'viewed'
        ? tab
        : null;
    if (!clearKey) return;
    setClearing(true);
    try {
      await apiRequest(`/api/history/clear/${clearKey}`, { method: 'DELETE' });
      await loadHistory();
    } finally {
      setClearing(false);
    }
  };

  const triggerReopenSearch = (filtersJson: Record<string, unknown>) => {
    if (!onReopenSearch) return;
    const mapped: Partial<SeekerFilterState> = {
      q: typeof filtersJson.q === 'string' ? filtersJson.q : '',
      stateId: typeof filtersJson.stateId === 'string' ? filtersJson.stateId : '',
      districtId: typeof filtersJson.districtId === 'string' ? filtersJson.districtId : '',
      city: typeof filtersJson.city === 'string' ? filtersJson.city : '',
      landType: typeof filtersJson.landType === 'string' ? filtersJson.landType : '',
      purpose: typeof filtersJson.purpose === 'string' ? filtersJson.purpose : '',
      minBudget: filtersJson.minBudget ? String(filtersJson.minBudget) : '',
      maxBudget: filtersJson.maxBudget ? String(filtersJson.maxBudget) : '',
      minArea: filtersJson.minArea ? String(filtersJson.minArea) : '',
      maxArea: filtersJson.maxArea ? String(filtersJson.maxArea) : '',
      duration: typeof filtersJson.duration === 'string' ? filtersJson.duration : '',
      soilType: typeof filtersJson.soilType === 'string' ? filtersJson.soilType : '',
      waterSource: typeof filtersJson.waterSource === 'string' ? filtersJson.waterSource : '',
      roadAccess: typeof filtersJson.roadAccess === 'string' ? filtersJson.roadAccess : '',
      waterAvailable: filtersJson.waterAvailable === true || filtersJson.waterAvailable === 'true',
      borewellAvailable:
        filtersJson.borewellAvailable === true || filtersJson.borewellAvailable === 'true',
      subtype: typeof filtersJson.subtype === 'string' ? filtersJson.subtype : '',
      electricityAvailable:
        filtersJson.electricityAvailable === true || filtersJson.electricityAvailable === 'true',
      roadAvailable: filtersJson.roadAvailable === true || filtersJson.roadAvailable === 'true',
      minRating: filtersJson.minRating ? String(filtersJson.minRating) : '',
      sort: typeof filtersJson.sort === 'string' ? filtersJson.sort : 'recent',
    };
    onReopenSearch(mapped);
  };

  const canClearCurrentTab = ['all', 'ai', 'voice', 'search', 'viewed'].includes(tab);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">{t('history.title')}</h1>
          <p className="text-sm text-[#6B7280] mt-1">{t('history.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('history.searchPlaceholder')}
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-gray-300 bg-white text-sm"
            />
          </div>
          {canClearCurrentTab && (
            <button
              type="button"
              disabled={clearing}
              onClick={handleClearTab}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('history.clearHistory', 'Clear History')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: t('history.allActivity', 'All Activity'), icon: <Activity className="w-4 h-4" /> },
          { key: 'ai', label: t('history.aiChats'), icon: <MessageSquare className="w-4 h-4" /> },
          { key: 'voice', label: t('history.voiceLogs'), icon: <Mic className="w-4 h-4" /> },
          { key: 'search', label: t('history.searches'), icon: <Search className="w-4 h-4" /> },
          { key: 'viewed', label: t('history.viewedLands'), icon: <Compass className="w-4 h-4" /> },
          { key: 'requests', label: t('history.requests'), icon: <Clock className="w-4 h-4" /> },
          { key: 'agreements', label: t('history.agreements'), icon: <FileText className="w-4 h-4" /> },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as HistoryTab)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium cursor-pointer ${
              tab === item.key
                ? 'bg-[#16A34A] text-white'
                : 'bg-white border border-gray-200 text-[#4B5563] hover:bg-gray-50'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs">
        {loading || !data ? (
          <p className="text-sm text-[#6B7280]">{t('common.loading')}</p>
        ) : (
          <>
            {tab === 'all' && (
              <div className="divide-y divide-gray-100">
                {unifiedTimeline.map((item) => (
                  <div
                    key={item.uid}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#111827] truncate">{item.title}</p>
                      <p className="text-xs text-[#6B7280] tabular-nums mt-0.5">
                        {item.subtitle} · {new Date(item.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.convId && (
                        <button
                          type="button"
                          onClick={() => onReopenAIConversation(item.convId!)}
                          className="px-3 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                        >
                          {t('history.reopenChat')}
                        </button>
                      )}
                      {item.filtersJson && onReopenSearch && (
                        <button
                          type="button"
                          onClick={() => triggerReopenSearch(item.filtersJson!)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#16A34A]/10 text-[#15803D] text-xs font-semibold cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{t('history.reopenSearch', 'Reopen Search')}</span>
                        </button>
                      )}
                      {item.listingId && (
                        <button
                          type="button"
                          onClick={() => onViewLand(item.listingId!)}
                          className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold cursor-pointer"
                        >
                          {t('home.viewDetails')}
                        </button>
                      )}
                      {item.deletableType && (
                        <button
                          type="button"
                          onClick={() => handleDelete(item.deletableType!, item.rawId)}
                          className="p-1.5 rounded-lg border border-gray-200 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {unifiedTimeline.length === 0 && (
                  <p className="text-sm text-[#6B7280]">{t('history.empty')}</p>
                )}
              </div>
            )}

            {tab === 'ai' && (
              <div className="divide-y divide-gray-100">
                {data.aiConversations
                  .filter((c) => !q || c.title.toLowerCase().includes(q))
                  .map((conv) => (
                    <div
                      key={conv.id}
                      className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-[#111827]">{conv.title}</p>
                        <p className="text-xs text-[#6B7280] tabular-nums">
                          {new Date(conv.updated_at).toLocaleString()} · {conv.language.toUpperCase()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onReopenAIConversation(conv.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                        >
                          {t('history.reopenChat')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete('ai', conv.id)}
                          className="p-1.5 rounded-lg border border-gray-200 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                {data.aiConversations.length === 0 && (
                  <p className="text-sm text-[#6B7280]">{t('history.empty')}</p>
                )}
              </div>
            )}

            {tab === 'voice' && (
              <div className="divide-y divide-gray-100">
                {data.voiceInteractions
                  .filter((v) => !q || v.voice_transcript.toLowerCase().includes(q))
                  .map((v) => (
                    <div key={v.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#111827]">"{v.voice_transcript}"</p>
                        <p className="text-xs text-[#6B7280] tabular-nums">
                          {new Date(v.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onReopenAIConversation(v.conversation_id)}
                          className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold cursor-pointer"
                        >
                          {t('history.reopenChat')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete('voice', v.id)}
                          className="p-1.5 rounded-lg border border-gray-200 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                {data.voiceInteractions.length === 0 && (
                  <p className="text-sm text-[#6B7280]">{t('history.empty')}</p>
                )}
              </div>
            )}

            {tab === 'search' && (
              <div className="divide-y divide-gray-100">
                {data.searchHistory
                  .filter((s) => !q || (s.query_text || '').toLowerCase().includes(q))
                  .map((s) => (
                    <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-sm text-[#111827]">{s.query_text}</p>
                        <p className="text-xs text-[#6B7280] tabular-nums">
                          Results: {s.result_count} · {new Date(s.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {onReopenSearch && (
                          <button
                            type="button"
                            onClick={() => triggerReopenSearch(s.filters_json || {})}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>{t('history.reopenSearch', 'Reopen Search')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete('search', s.id)}
                          className="p-1.5 rounded-lg border border-gray-200 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                {data.searchHistory.length === 0 && (
                  <p className="text-sm text-[#6B7280]">{t('history.empty')}</p>
                )}
              </div>
            )}

            {tab === 'viewed' && (
              <div className="divide-y divide-gray-100">
                {data.recentlyViewed
                  .filter(
                    (item) =>
                      !q ||
                      (item.details_json?.title || '').toLowerCase().includes(q) ||
                      (item.details_json?.location || '').toLowerCase().includes(q)
                  )
                  .map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm text-[#111827]">
                          {item.details_json?.title || 'Land Listing'}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          {item.details_json?.location} ·{' '}
                          {new Date(item.created_at).toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onViewLand(item.entity_id)}
                        className="px-3.5 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold cursor-pointer"
                      >
                        {t('home.viewDetails')}
                      </button>
                    </div>
                  ))}
                {data.recentlyViewed.length === 0 && (
                  <p className="text-sm text-[#6B7280]">{t('history.empty')}</p>
                )}
              </div>
            )}

            {tab === 'requests' && (
              <div className="divide-y divide-gray-100">
                {data.rentalRequests
                  .filter(
                    (r) =>
                      !q ||
                      (r.listing?.title || '').toLowerCase().includes(q) ||
                      r.intended_purpose.toLowerCase().includes(q) ||
                      (r.owner_response_note || '').toLowerCase().includes(q)
                  )
                  .map((r) => (
                    <div key={r.id} className="py-3 flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="font-semibold text-sm text-[#111827]">
                          {r.listing?.title || 'Land'} ({r.intended_purpose})
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          Status: {r.status} · {r.proposed_duration}
                          {r.proposed_price
                            ? ` · ₹${Number(r.proposed_price).toLocaleString('en-IN')}`
                            : ''}{' '}
                          · {new Date(r.created_at).toLocaleString()}
                        </p>
                        {r.owner_response_note && (
                          <p className="text-xs text-[#15803D] bg-green-50 border border-green-200 rounded-md px-2.5 py-1 inline-block">
                            <strong>{t('requests.ownerResponseLabel', 'Owner Response')}:</strong>{' '}
                            {r.owner_response_note}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onViewLand(r.listing_id)}
                        className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold cursor-pointer"
                      >
                        {t('home.viewDetails')}
                      </button>
                    </div>
                  ))}
                {data.rentalRequests.length === 0 && (
                  <p className="text-sm text-[#6B7280]">{t('history.empty')}</p>
                )}
              </div>
            )}

            {tab === 'agreements' && (
              <div className="divide-y divide-gray-100">
                {data.agreements
                  .filter(
                    (a) =>
                      !q ||
                      a.agreement_code.toLowerCase().includes(q) ||
                      (a.listing?.title || '').toLowerCase().includes(q) ||
                      (a.land_title || '').toLowerCase().includes(q)
                  )
                  .map((a) => (
                    <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm text-[#111827]">
                          {a.agreement_code} — {a.listing?.title || a.land_title || t('agreements.customAgreement', 'Custom Land Agreement')}
                        </p>
                        <p className="text-xs text-[#6B7280] tabular-nums">
                          Status: {formatAgreementStatus(a.status)} · ₹{Number(a.rental_amount).toLocaleString('en-IN')} ·{' '}
                          {new Date(a.updated_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                {data.agreements.length === 0 && (
                  <p className="text-sm text-[#6B7280]">{t('history.empty')}</p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
