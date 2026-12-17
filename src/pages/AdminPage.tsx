import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Database,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  Plus,
  Settings,
  ShieldAlert,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../services/api';
import { formatAgreementStatus } from '../utils/listingFormat';

interface AdminAnalytics {
  metrics: {
    totalUsers: number;
    genuineUsers?: number;
    totalOwners: number;
    totalSeekers: number;
    activeOwners?: number;
    activeSeekers?: number;
    totalListings: number;
    genuineListings?: number;
    demoListings?: number;
    demoAgriculturalCount?: number;
    demoCommercialCount?: number;
    genuineAgriculturalCount?: number;
    genuineCommercialCount?: number;
    targetDemoCount?: number;
    activeListings: number;
    genuineActiveListings?: number;
    demoActiveListings?: number;
    totalRentalRequests: number;
    genuineRentalRequests?: number;
    demoRentalRequests?: number;
    acceptedRentalRequests: number;
    acceptedGenuineRequests?: number;
    generatedAgreements: number;
    genuineAgreements?: number;
    demoAgreements?: number;
    agreementStatusBreakdown?: {
      draft: number;
      created: number;
      standaloneAgreements: number;
    };
    estimatedRentalValue: number;
    demoModeEnabled?: boolean;
    userActivityStats?: {
      totalSearches: number;
      totalLandViews: number;
      totalActivityLogs: number;
      agreementDownloads: number;
    };
    aiInteractionStats?: {
      totalConversations: number;
      totalMessages: number;
      voiceMessages: number;
    };
  };
  charts: {
    userGrowth: Array<{ month: string; count: number }>;
    listingGrowth: Array<{ month: string; count: number }>;
    landTypeDistribution: Array<{ name: string; value: number }>;
    rentalStatusDistribution: Array<{ name: string; value: number }>;
  };
}

interface DemoStatusResponse {
  demoModeEnabled: boolean;
  demoListingCount: number;
  demoAgriculturalCount?: number;
  demoCommercialCount?: number;
  targetDemoCount?: number;
  genuineListingCount: number;
  demoListings: Array<Record<string, unknown>>;
}

const CHART_COLORS = ['#16A34A', '#2563EB', '#F59E0B', '#15803D', '#6B7280'];

interface AdminPageProps {
  onRequireAuth: () => void;
  onLoggedOut: () => void;
}

export function AdminPage({ onRequireAuth, onLoggedOut }: AdminPageProps) {
  const { t } = useTranslation();
  const { userId, profile, refreshProfile, refreshSystemStatus, signOut } = useAuth();

  const [section, setSection] = useState<
    | 'dashboard'
    | 'users'
    | 'listings'
    | 'rentals'
    | 'agreements'
    | 'reviews'
    | 'demo'
    | 'reports'
    | 'settings'
  >('dashboard');

  const [passcode, setPasscode] = useState('');
  const [claimError, setClaimError] = useState('');

  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [demoStatus, setDemoStatus] = useState<DemoStatusResponse | null>(null);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoNotice, setDemoNotice] = useState('');

  const [users, setUsers] = useState<Array<Record<string, unknown>>>([]);
  const [listings, setListings] = useState<Array<Record<string, unknown>>>([]);
  const [rentals, setRentals] = useState<Array<Record<string, unknown>>>([]);
  const [agreements, setAgreements] = useState<Array<Record<string, unknown>>>([]);
  const [reviews, setReviews] = useState<Array<Record<string, unknown>>>([]);
  const [listingSearch, setListingSearch] = useState('');
  const [listingCategoryFilter, setListingCategoryFilter] = useState<'all' | 'agricultural' | 'commercial'>('all');
  const [listingSourceFilter, setListingSourceFilter] = useState<'all' | 'genuine' | 'demo'>('all');
  const [demoSearch, setDemoSearch] = useState('');
  const [demoCategoryFilter, setDemoCategoryFilter] = useState<'all' | 'agricultural' | 'commercial'>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadSectionData = useCallback(async () => {
    if (profile?.role !== 'admin') return;
    setLoading(true);
    setError('');
    try {
      if (section === 'dashboard' || section === 'reports') {
        const [res, dRes] = await Promise.all([
          apiRequest<AdminAnalytics>('/api/admin/analytics'),
          apiRequest<DemoStatusResponse>('/api/admin/demo/status'),
        ]);
        setAnalytics(res);
        setDemoStatus(dRes);
      } else if (section === 'demo' || section === 'settings') {
        const dRes = await apiRequest<DemoStatusResponse>('/api/admin/demo/status');
        setDemoStatus(dRes);
      } else if (section === 'users') {
        const res = await apiRequest<{ users: Array<Record<string, unknown>> }>('/api/admin/users');
        setUsers(res.users || []);
      } else if (section === 'listings') {
        const res = await apiRequest<{ listings: Array<Record<string, unknown>> }>(
          '/api/admin/listings'
        );
        setListings(res.listings || []);
      } else if (section === 'rentals') {
        const res = await apiRequest<{ rentals: Array<Record<string, unknown>> }>(
          '/api/admin/rentals'
        );
        setRentals(res.rentals || []);
      } else if (section === 'agreements') {
        const res = await apiRequest<{ agreements: Array<Record<string, unknown>> }>(
          '/api/admin/agreements'
        );
        setAgreements(res.agreements || []);
      } else if (section === 'reviews') {
        const res = await apiRequest<{ reviews: Array<Record<string, unknown>> }>(
          '/api/admin/reviews'
        );
        setReviews(res.reviews || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [profile?.role, section]);

  useEffect(() => {
    loadSectionData();
  }, [loadSectionData]);

  if (!userId) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14 text-center">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-xs space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#F59E0B] mx-auto" />
          <h1 className="text-xl font-bold text-[#111827]">{t('admin.accessDenied')}</h1>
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

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError('');
    try {
      await apiRequest('/api/auth/admin-claim', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      await refreshProfile();
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Admin verification failed.');
    }
  };

  if (profile?.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-xs space-y-5">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-8 h-8 text-[#F59E0B] shrink-0" />
            <div>
              <h1 className="text-xl font-bold text-[#111827]">{t('admin.claimTitle')}</h1>
              <p className="text-sm text-[#6B7280]">{t('admin.claimDesc')}</p>
            </div>
          </div>

          {claimError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
              {claimError}
            </div>
          )}

          <form onSubmit={handleClaimAdmin} className="space-y-3">
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Admin Passcode (server-configured)"
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
            >
              {t('admin.claimBtn')}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const handleToggleDemoMode = async (enabled: boolean) => {
    setDemoBusy(true);
    setDemoNotice('');
    setError('');
    try {
      await apiRequest('/api/admin/demo/toggle', {
        method: 'POST',
        body: JSON.stringify({ enabled }),
      });
      await refreshSystemStatus();
      await loadSectionData();
      setDemoNotice(
        enabled
          ? 'Demo Mode enabled: Demo Listings are now visible alongside genuine listings.'
          : 'Demo Mode disabled: Only genuine landowner listings are visible publicly.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to toggle Demo Mode.');
    } finally {
      setDemoBusy(false);
    }
  };

  const handleGenerateDemoListings = async () => {
    setDemoBusy(true);
    setDemoNotice('');
    setError('');
    try {
      const res = await apiRequest<{ generatedCount: number }>('/api/admin/demo/generate', {
        method: 'POST',
      });
      await loadSectionData();
      setDemoNotice(`Successfully synced ${res.generatedCount} Demo Listings without modifying genuine data.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate demo listings.');
    } finally {
      setDemoBusy(false);
    }
  };

  const handleRemoveDemoListings = async () => {
    setDemoBusy(true);
    setDemoNotice('');
    setError('');
    try {
      const res = await apiRequest<{ removedCount: number }>('/api/admin/demo', {
        method: 'DELETE',
      });
      await loadSectionData();
      setDemoNotice(`Removed ${res.removedCount} Demo Listings. Genuine users and listings are untouched.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove demo listings.');
    } finally {
      setDemoBusy(false);
    }
  };

  const handleExportCSV = () => {
    if (!analytics) return;
    const flatEntries: Array<[string, string | number]> = [];
    for (const [k, v] of Object.entries(analytics.metrics)) {
      if (typeof v === 'object' && v !== null) {
        for (const [subK, subV] of Object.entries(v)) {
          flatEntries.push([`${k}.${subK}`, String(subV)]);
        }
      } else {
        flatEntries.push([k, String(v)]);
      }
    }
    const rows = flatEntries.map(([k, v]) => `${k},${v}`);
    const csv = ['Metric,Value', ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bhoomi-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const navItems: Array<{ key: typeof section; label: string; icon: React.ReactNode }> = [
    { key: 'dashboard', label: t('admin.dashboard'), icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'demo', label: t('admin.demoManagement', 'Demo Data'), icon: <Database className="w-4 h-4" /> },
    { key: 'users', label: t('admin.users'), icon: <Users className="w-4 h-4" /> },
    { key: 'listings', label: t('admin.listings'), icon: <MapPin className="w-4 h-4" /> },
    { key: 'rentals', label: t('admin.rentals'), icon: <FileText className="w-4 h-4" /> },
    { key: 'agreements', label: t('admin.agreements'), icon: <FileText className="w-4 h-4" /> },
    { key: 'reviews', label: t('admin.reviews'), icon: <Star className="w-4 h-4" /> },
    { key: 'reports', label: t('admin.reports'), icon: <Download className="w-4 h-4" /> },
    { key: 'settings', label: t('admin.settings'), icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white border border-gray-200 rounded-2xl p-4 shadow-xs space-y-1 h-fit">
          <h1 className="px-3 py-2 text-base font-bold text-[#111827]">{t('admin.title')}</h1>
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSection(item.key)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                section === item.key
                  ? 'bg-[#16A34A] text-white'
                  : 'text-[#4B5563] hover:bg-gray-100'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={async () => {
              await signOut();
              onLoggedOut();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('nav.signOut')}</span>
          </button>
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-9 space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
              {error}
            </div>
          )}
          {demoNotice && (
            <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 text-[#15803D] text-sm">
              {demoNotice}
            </div>
          )}

          {loading && <p className="text-sm text-[#6B7280]">{t('common.loading')}</p>}

          {section === 'dashboard' && analytics && (
            <div className="space-y-6">
              {/* Separated Genuine vs Demo Metrics */}
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#6B7280] mb-3">
                  {t('admin.genuineMetricsTitle', 'Genuine Platform Metrics (Real Registered Users & Owners)')}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                  {[
                    { label: t('admin.totalUsers'), value: analytics.metrics.genuineUsers ?? analytics.metrics.totalUsers },
                    { label: 'Active Owners', value: analytics.metrics.activeOwners ?? analytics.metrics.totalOwners },
                    { label: 'Active Seekers', value: analytics.metrics.activeSeekers ?? analytics.metrics.totalSeekers },
                    { label: t('admin.genuineListings', 'Genuine Listings'), value: analytics.metrics.genuineListings ?? analytics.metrics.totalListings },
                    { label: t('admin.genuineRentals', 'Genuine Rent Requests'), value: analytics.metrics.genuineRentalRequests ?? analytics.metrics.totalRentalRequests },
                    { label: t('admin.genuineAgreements', 'Genuine Agreements'), value: analytics.metrics.genuineAgreements ?? analytics.metrics.generatedAgreements },
                    { label: t('admin.estimatedValue'), value: `₹${analytics.metrics.estimatedRentalValue.toLocaleString('en-IN')}` },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs space-y-1"
                    >
                      <span className="block text-xs text-[#6B7280] font-medium">{m.label}</span>
                      <span className="block text-2xl font-extrabold text-[#111827] tabular-nums">
                        {m.value}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-[#6B7280] mt-2">
                  Genuine Breakdown: Agricultural <strong>{analytics.metrics.genuineAgriculturalCount ?? 0}</strong> · Commercial{' '}
                  <strong>{analytics.metrics.genuineCommercialCount ?? 0}</strong>
                  {analytics.metrics.agreementStatusBreakdown && (
                    <>
                      {' '}· Agreements: Draft <strong>{analytics.metrics.agreementStatusBreakdown.draft}</strong>, Created{' '}
                      <strong>{analytics.metrics.agreementStatusBreakdown.created}</strong> (Standalone:{' '}
                      <strong>{analytics.metrics.agreementStatusBreakdown.standaloneAgreements}</strong>)
                    </>
                  )}
                </p>
              </div>

              {/* Demo & Activity / AI Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-900">
                      {t('admin.demoStats', 'Demo Dataset Metrics')}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-950">
                      {analytics.metrics.demoModeEnabled ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <p className="text-xs text-amber-900">
                    Demo Listings: <strong>{analytics.metrics.demoListings ?? 0}</strong> /{' '}
                    <strong>{analytics.metrics.targetDemoCount ?? 100}</strong> · Active:{' '}
                    <strong>{analytics.metrics.demoActiveListings ?? 0}</strong>
                  </p>
                  <p className="text-xs text-amber-900">
                    Agricultural: <strong>{analytics.metrics.demoAgriculturalCount ?? 0}</strong> · Commercial:{' '}
                    <strong>{analytics.metrics.demoCommercialCount ?? 0}</strong>
                  </p>
                  <p className="text-xs text-amber-900">
                    Demo Requests: <strong>{analytics.metrics.demoRentalRequests ?? 0}</strong> · Agreements:{' '}
                    <strong>{analytics.metrics.demoAgreements ?? 0}</strong>
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-2">
                  <span className="text-xs font-bold text-[#6B7280]">
                    {t('admin.userActivityStats', 'User Activity Stats')}
                  </span>
                  <p className="text-xs text-[#111827]">
                    Saved Searches: <strong>{analytics.metrics.userActivityStats?.totalSearches ?? 0}</strong>
                  </p>
                  <p className="text-xs text-[#111827]">
                    Land Views: <strong>{analytics.metrics.userActivityStats?.totalLandViews ?? 0}</strong> · PDF Downloads:{' '}
                    <strong>{analytics.metrics.userActivityStats?.agreementDownloads ?? 0}</strong>
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-2">
                  <span className="text-xs font-bold text-[#6B7280]">
                    {t('admin.aiInteractionStats', 'Bhoomi AI Guru Stats')}
                  </span>
                  <p className="text-xs text-[#111827]">
                    Conversations: <strong>{analytics.metrics.aiInteractionStats?.totalConversations ?? 0}</strong>
                  </p>
                  <p className="text-xs text-[#111827]">
                    Total Messages: <strong>{analytics.metrics.aiInteractionStats?.totalMessages ?? 0}</strong> · Voice:{' '}
                    <strong>{analytics.metrics.aiInteractionStats?.voiceMessages ?? 0}</strong>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs">
                  <h3 className="font-bold text-[#111827] mb-3">User Registration Growth</h3>
                  {analytics.charts.userGrowth.length === 0 ? (
                    <p className="text-sm text-[#6B7280] py-10 text-center">
                      {t('admin.noChartData')}
                    </p>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.charts.userGrowth}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="month" fontSize={12} />
                          <YAxis allowDecimals={false} fontSize={12} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#16A34A" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs">
                  <h3 className="font-bold text-[#111827] mb-3">Genuine Land Listing Growth</h3>
                  {analytics.charts.listingGrowth.length === 0 ? (
                    <p className="text-sm text-[#6B7280] py-10 text-center">
                      {t('admin.noChartData')}
                    </p>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.charts.listingGrowth}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="month" fontSize={12} />
                          <YAxis allowDecimals={false} fontSize={12} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs">
                  <h3 className="font-bold text-[#111827] mb-3">Agricultural vs Commercial</h3>
                  {analytics.metrics.totalListings === 0 ? (
                    <p className="text-sm text-[#6B7280] py-10 text-center">
                      {t('admin.noChartData')}
                    </p>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={analytics.charts.landTypeDistribution}
                            dataKey="value"
                            nameKey="name"
                            outerRadius={80}
                            label
                          >
                            {analytics.charts.landTypeDistribution.map((_entry, idx) => (
                              <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs">
                  <h3 className="font-bold text-[#111827] mb-3">
                    Rental Requests by Status
                  </h3>
                  {analytics.metrics.totalRentalRequests === 0 ? (
                    <p className="text-sm text-[#6B7280] py-10 text-center">
                      {t('admin.noChartData')}
                    </p>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.charts.rentalStatusDistribution}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" fontSize={12} />
                          <YAxis allowDecimals={false} fontSize={12} />
                          <Tooltip />
                          <Bar dataKey="value" fill="#2563EB" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {section === 'demo' && (
            <div className="space-y-5">
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#111827]">
                      {t('admin.demoManagement', 'Demo Data Management')}
                    </h2>
                    <p className="text-sm text-[#6B7280] mt-1">
                      Control the 100 sample demo listings (50 Agricultural + 50 Commercial) independently from genuine landowner listings and users.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={demoBusy}
                    onClick={() => handleToggleDemoMode(!(demoStatus?.demoModeEnabled ?? true))}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                      demoStatus?.demoModeEnabled
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-gray-200 text-[#111827]'
                    }`}
                  >
                    Demo Mode: {demoStatus?.demoModeEnabled ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    disabled={demoBusy}
                    onClick={handleGenerateDemoListings}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('admin.generateDemoBtn', 'Generate / Sync 100 Demo Listings')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={demoBusy}
                    onClick={handleRemoveDemoListings}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-sm font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{t('admin.removeDemoBtn', 'Remove Demo Listings')}</span>
                  </button>
                </div>

                {demoStatus && (
                  <p className="text-xs text-[#6B7280]">
                    Active Demo Listings: <strong>{demoStatus.demoListingCount}</strong> /{' '}
                    <strong>{demoStatus.targetDemoCount ?? 100}</strong> (Agricultural:{' '}
                    <strong>{demoStatus.demoAgriculturalCount ?? 0}</strong> · Commercial:{' '}
                    <strong>{demoStatus.demoCommercialCount ?? 0}</strong>) · Genuine Landowner Listings:{' '}
                    <strong>{demoStatus.genuineListingCount}</strong> (protected)
                  </p>
                )}
              </div>

              {(() => {
                const q = demoSearch.trim().toLowerCase();
                const filteredDemos = (demoStatus?.demoListings || []).filter((item) => {
                  if (demoCategoryFilter !== 'all' && item.land_type !== demoCategoryFilter) return false;
                  if (!q) return true;
                  return [item.title, item.owner_name, item.district_name, item.state_name, item.intended_usage]
                    .filter(Boolean)
                    .some((v) => String(v).toLowerCase().includes(q));
                });
                return (
                  <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-bold text-[#111827]">
                        Demo Listings ({filteredDemos.length} / {demoStatus?.demoListings.length || 0})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={demoSearch}
                          onChange={(e) => setDemoSearch(e.target.value)}
                          placeholder="Search title, state, district..."
                          className="h-9 px-3 rounded-lg border border-gray-300 text-xs"
                        />
                        <select
                          value={demoCategoryFilter}
                          onChange={(e) =>
                            setDemoCategoryFilter(e.target.value as 'all' | 'agricultural' | 'commercial')
                          }
                          className="h-9 px-2.5 rounded-lg border border-gray-300 text-xs bg-white"
                        >
                          <option value="all">All Categories</option>
                          <option value="agricultural">Agricultural</option>
                          <option value="commercial">Commercial</option>
                        </select>
                      </div>
                    </div>
                    <div className="divide-y divide-gray-100 max-h-[420px] overflow-y-auto">
                      {filteredDemos.map((item) => (
                        <div key={String(item.id)} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-[#111827]">{String(item.title)}</p>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  item.land_type === 'commercial'
                                    ? 'bg-blue-50 text-[#2563EB]'
                                    : 'bg-green-50 text-[#15803D]'
                                }`}
                              >
                                {String(item.land_type)}
                              </span>
                            </div>
                            <p className="text-xs text-[#6B7280]">
                              {String(item.owner_name)} · {String(item.district_name)}, {String(item.state_name)} ·{' '}
                              {String(item.intended_usage)}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-[#16A34A] tabular-nums">
                            ₹{Number(item.rental_price || 0).toLocaleString('en-IN')} / {String(item.payment_frequency)}
                          </span>
                        </div>
                      ))}
                      {filteredDemos.length === 0 && (
                        <p className="text-sm text-[#6B7280] py-4">
                          {demoStatus && demoStatus.demoListings.length > 0
                            ? 'No demo listings match your filter.'
                            : 'No demo listings present in database. Click "Generate / Sync 100 Demo Listings" above.'}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {section === 'users' && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
              <h2 className="text-xl font-bold text-[#111827]">{t('admin.users')}</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-gray-200 text-xs text-[#6B7280]">
                    <tr>
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Email</th>
                      <th className="py-2 pr-4">Account Type</th>
                      <th className="py-2 pr-4">Active</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {users.map((u) => (
                      <tr key={String(u.id)}>
                        <td className="py-2.5 pr-4 font-medium">{String(u.full_name || '—')}</td>
                        <td className="py-2.5 pr-4">{String(u.email)}</td>
                        <td className="py-2.5 pr-4">
                          {u.role === 'admin' ? 'Administrator' : 'Member (Owner & Seeker)'}
                        </td>
                        <td className="py-2.5 pr-4">{u.is_active ? 'Yes' : 'Suspended'}</td>
                        <td className="py-2.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiRequest(`/api/admin/users/${u.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ is_active: !u.is_active }),
                              });
                              loadSectionData();
                            }}
                            className="px-3 py-1 rounded border border-gray-300 text-xs font-semibold cursor-pointer"
                          >
                            {u.is_active ? 'Suspend' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {users.length === 0 && (
                  <p className="text-sm text-[#6B7280] py-4">{t('admin.noChartData')}</p>
                )}
              </div>
            </div>
          )}

          {section === 'listings' && (() => {
            const q = listingSearch.trim().toLowerCase();
            const filteredListings = listings.filter((l) => {
              if (listingCategoryFilter !== 'all' && l.land_type !== listingCategoryFilter) return false;
              if (listingSourceFilter === 'demo' && !l.is_demo) return false;
              if (listingSourceFilter === 'genuine' && Boolean(l.is_demo)) return false;
              if (!q) return true;
              return [l.title, l.owner_name, l.district_name, l.state_name, l.intended_usage]
                .filter(Boolean)
                .some((v) => String(v).toLowerCase().includes(q));
            });
            return (
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-bold text-[#111827]">
                    {t('admin.listings')} ({filteredListings.length} / {listings.length})
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={listingSearch}
                      onChange={(e) => setListingSearch(e.target.value)}
                      placeholder="Search listings..."
                      className="h-9 px-3 rounded-lg border border-gray-300 text-xs"
                    />
                    <select
                      value={listingCategoryFilter}
                      onChange={(e) =>
                        setListingCategoryFilter(e.target.value as 'all' | 'agricultural' | 'commercial')
                      }
                      className="h-9 px-2.5 rounded-lg border border-gray-300 text-xs bg-white"
                    >
                      <option value="all">All Categories</option>
                      <option value="agricultural">Agricultural</option>
                      <option value="commercial">Commercial</option>
                    </select>
                    <select
                      value={listingSourceFilter}
                      onChange={(e) =>
                        setListingSourceFilter(e.target.value as 'all' | 'genuine' | 'demo')
                      }
                      className="h-9 px-2.5 rounded-lg border border-gray-300 text-xs bg-white"
                    >
                      <option value="all">All Sources</option>
                      <option value="genuine">Genuine Only</option>
                      <option value="demo">Demo Only</option>
                    </select>
                  </div>
                </div>
                <div className="divide-y divide-gray-100 max-h-[540px] overflow-y-auto">
                  {filteredListings.map((l) => (
                    <div key={String(l.id)} className="py-3 flex flex-wrap justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-sm text-[#111827]">{String(l.title)}</p>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              l.land_type === 'commercial'
                                ? 'bg-blue-50 text-[#2563EB]'
                                : 'bg-green-50 text-[#15803D]'
                            }`}
                          >
                            {String(l.land_type)}
                          </span>
                          {Boolean(l.is_demo) && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                              Demo Listing
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6B7280]">
                          {String(l.district_name)}, {String(l.state_name)} · Status:{' '}
                          {String(l.status)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/api/admin/listings/${l.id}/status`, {
                              method: 'PATCH',
                              body: JSON.stringify({
                                status: l.status === 'published' ? 'unpublished' : 'published',
                              }),
                            });
                            loadSectionData();
                          }}
                          className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold cursor-pointer"
                        >
                          {l.status === 'published' ? t('owner.unpublish') : t('owner.publish')}
                        </button>
                      </div>
                    </div>
                  ))}
                  {filteredListings.length === 0 && (
                    <p className="text-sm text-[#6B7280] py-4">{t('admin.noChartData')}</p>
                  )}
                </div>
              </div>
            );
          })()}

          {section === 'rentals' && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-3">
              <h2 className="text-xl font-bold text-[#111827]">{t('admin.rentals')}</h2>
              {rentals.map((r) => (
                <div key={String(r.id)} className="py-3 border-b border-gray-100 text-sm space-y-1">
                  <p className="font-semibold text-[#111827]">
                    {String((r.listing as Record<string, unknown>)?.title || 'Land')} —{' '}
                    {String(r.status)}
                    {Boolean(r.is_demo) && (
                      <span className="ml-2 px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                        Demo
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    Purpose: {String(r.intended_purpose)} · Duration: {String(r.proposed_duration)}
                  </p>
                  {typeof r.owner_response_note === 'string' && r.owner_response_note.trim() && (
                    <p className="text-xs text-[#15803D] bg-green-50 border border-green-100 rounded-lg px-2.5 py-1.5">
                      Owner Response: {r.owner_response_note}
                    </p>
                  )}
                </div>
              ))}
              {rentals.length === 0 && (
                <p className="text-sm text-[#6B7280]">{t('admin.noChartData')}</p>
              )}
            </div>
          )}

          {section === 'agreements' && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-[#111827]">
                  {t('admin.agreements')} ({agreements.length})
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Created: <strong>{agreements.filter((a) => formatAgreementStatus(String(a.status || '')) === 'Created').length}</strong> · Draft:{' '}
                  <strong>{agreements.filter((a) => formatAgreementStatus(String(a.status || '')) === 'Draft').length}</strong> · Standalone:{' '}
                  <strong>{agreements.filter((a) => !a.request_id).length}</strong>
                </p>
              </div>
              {agreements.map((a) => {
                const statusLabel = formatAgreementStatus(String(a.status || ''));
                return (
                <div key={String(a.id)} className="py-3 border-b border-gray-100 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-[#111827]">
                      {String(a.agreement_code)}
                    </p>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        statusLabel === 'Created'
                          ? 'bg-green-50 text-[#15803D]'
                          : 'bg-gray-100 text-[#4B5563]'
                      }`}
                    >
                      {statusLabel}
                    </span>
                    {!a.request_id && (
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2563EB] text-[10px] font-bold">
                        Standalone
                      </span>
                    )}
                    {Boolean(a.is_demo) && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                        Demo
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6B7280] tabular-nums">
                    {String((a.listing as Record<string, unknown>)?.title || a.land_title || a.intended_usage || 'Custom Land Agreement')} ·
                    Amount: ₹{Number(a.rental_amount || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                );
              })}
              {agreements.length === 0 && (
                <p className="text-sm text-[#6B7280]">{t('admin.noChartData')}</p>
              )}
            </div>
          )}

          {section === 'reviews' && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-3">
              <h2 className="text-xl font-bold text-[#111827]">{t('admin.reviews')}</h2>
              {reviews.map((rev) => (
                <div
                  key={String(rev.id)}
                  className="py-3 border-b border-gray-100 flex justify-between items-center gap-3"
                >
                  <div>
                    <p className="font-semibold text-sm text-[#111827]">
                      Rating: {String(rev.rating)}/5 — {String(rev.feedback)}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      Status: {rev.is_hidden ? 'Hidden' : 'Visible'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/reviews/${rev.id}/moderate`, {
                        method: 'PATCH',
                        body: JSON.stringify({
                          is_hidden: !rev.is_hidden,
                          reason: 'Moderated by admin',
                        }),
                      });
                      loadSectionData();
                    }}
                    className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold cursor-pointer"
                  >
                    {rev.is_hidden ? 'Restore' : 'Hide'}
                  </button>
                </div>
              ))}
              {reviews.length === 0 && (
                <p className="text-sm text-[#6B7280]">{t('admin.noChartData')}</p>
              )}
            </div>
          )}

          {section === 'reports' && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
              <h2 className="text-xl font-bold text-[#111827]">{t('admin.reports')}</h2>
              <p className="text-sm text-[#6B7280]">
                Download live database metrics from Supabase PostgreSQL as CSV.
              </p>
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{t('admin.exportCsv')}</span>
              </button>
            </div>
          )}

          {section === 'settings' && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4 text-sm text-[#4B5563]">
              <h2 className="text-xl font-bold text-[#111827]">{t('admin.settings')}</h2>
              <p>Signed in Administrator: {profile.email}</p>
              <p>Role-Based Access Control and Row Level Security are active.</p>
              <div className="pt-3 border-t border-gray-200 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={demoBusy}
                  onClick={() => handleToggleDemoMode(!(demoStatus?.demoModeEnabled ?? true))}
                  className="px-4 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold cursor-pointer"
                >
                  {demoStatus?.demoModeEnabled ? 'Disable Demo Mode' : 'Enable Demo Mode'}
                </button>
                <button
                  type="button"
                  disabled={demoBusy}
                  onClick={handleGenerateDemoListings}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-[#111827] text-xs font-semibold cursor-pointer"
                >
                  Generate / Sync 100 Demo Listings
                </button>
                <button
                  type="button"
                  disabled={demoBusy}
                  onClick={handleRemoveDemoListings}
                  className="px-4 py-2 rounded-lg border border-red-300 text-red-600 text-xs font-semibold cursor-pointer"
                >
                  Remove Demo Listings
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
