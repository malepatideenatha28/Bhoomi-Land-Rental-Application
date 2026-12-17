import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  Clock,
  FileCheck2,
  FilePlus2,
  Globe,
  Home,
  Inbox,
  ListChecks,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { LANGUAGE_OPTIONS } from '../i18n';
import { apiRequest } from '../services/api';
import type { AppNotification, SupportedLanguage } from '../types';
import { BhoomiLogo } from './BhoomiLogo';

export type AppRoute =
  | '/'
  | '/search'
  | '/add-listing'
  | `/add-listing/${string}`
  | '/my-listings'
  | '/rent-requests'
  | '/history'
  | '/agreements'
  | '/profile'
  | '/auth'
  | '/auth/callback'
  | '/admin'
  | `/land/${string}`;

interface HeaderProps {
  currentRoute: string;
  onNavigate: (route: AppRoute) => void;
}

export function Header({ currentRoute, onNavigate }: HeaderProps) {
  const { t } = useTranslation();
  const { profile, userId, language, changeLanguage, signOut } = useAuth();

  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const fetchNotifications = useCallback(async () => {
    if (!userId) {
      setNotifications([]);
      return;
    }
    setLoadingNotifs(true);
    try {
      const res = await apiRequest<{ notifications: AppNotification[] }>(
        '/api/history/notifications'
      );
      setNotifications(res.notifications || []);
    } catch {
      // ignore background poll failures
    } finally {
      setLoadingNotifs(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAsRead = async (id: string) => {
    try {
      await apiRequest(`/api/history/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, is_read: true } : item))
      );
    } catch {
      // ignore errors
    }
  };

  const role = profile?.role;

  const navItems: Array<{
    route: AppRoute;
    matchPrefix?: string;
    label: string;
    icon: React.ReactNode;
  }> = [
    { route: '/', label: t('nav.home'), icon: <Home className="w-4 h-4 shrink-0" /> },
    { route: '/search', label: t('nav.search'), icon: <Search className="w-4 h-4 shrink-0" /> },
    {
      route: '/add-listing',
      matchPrefix: '/add-listing',
      label: t('nav.addLandListing'),
      icon: <FilePlus2 className="w-4 h-4 shrink-0" />,
    },
    {
      route: '/my-listings',
      label: t('nav.myListings'),
      icon: <ListChecks className="w-4 h-4 shrink-0" />,
    },
    {
      route: '/rent-requests',
      label: t('nav.rentRequest'),
      icon: <Inbox className="w-4 h-4 shrink-0" />,
    },
    { route: '/history', label: t('nav.history'), icon: <Clock className="w-4 h-4 shrink-0" /> },
    {
      route: '/agreements',
      label: t('nav.agreements'),
      icon: <FileCheck2 className="w-4 h-4 shrink-0" />,
    },
  ];

  const isRouteActive = (item: { route: AppRoute; matchPrefix?: string }) => {
    if (item.matchPrefix) return currentRoute.startsWith(item.matchPrefix);
    return currentRoute === item.route;
  };

  const handleNav = (route: AppRoute) => {
    setMobileMenuOpen(false);
    setLangMenuOpen(false);
    setNotifOpen(false);
    setUserMenuOpen(false);
    onNavigate(route);
  };

  const userInitials = (profile?.full_name || 'User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <header
      ref={dropdownRef}
      className="sticky top-0 z-40 bg-white text-[#111827] border-b border-gray-200 shadow-xs"
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Permanent Top-Left Bhoomi Logo */}
        <BhoomiLogo variant="header" onClick={() => handleNav('/')} />

        {/* Desktop Navigation */}
        <nav className="hidden xl:flex items-center gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const active = isRouteActive(item);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#16A34A]/10 text-[#16A34A] font-semibold'
                    : 'text-[#4B5563] hover:text-[#111827] hover:bg-gray-100'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}

          {role === 'admin' && (
            <button
              type="button"
              onClick={() => handleNav('/admin')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                currentRoute === '/admin'
                  ? 'bg-[#16A34A]/10 text-[#16A34A] font-semibold'
                  : 'text-[#F59E0B] hover:bg-amber-50'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t('nav.admin')}</span>
            </button>
          )}
        </nav>

        {/* Right Controls: Notification Bell, Globe Language Selector, Profile/Logout */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Notification Bell */}
          <div className="relative">
            <button
              type="button"
              aria-label={t('nav.notifications')}
              onClick={() => {
                setLangMenuOpen(false);
                setUserMenuOpen(false);
                setNotifOpen((prev) => {
                  const next = !prev;
                  if (next && userId) fetchNotifications();
                  return next;
                });
              }}
              className="relative p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-[#4B5563] hover:text-[#111827] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F59E0B] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                  <span className="text-sm font-bold text-[#111827]">
                    {t('nav.notifications')}
                  </span>
                  {unreadCount > 0 && (
                    <span className="text-xs font-semibold text-[#16A34A]">
                      {unreadCount} unread
                    </span>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                  {!userId ? (
                    <div className="p-4 text-center space-y-2">
                      <p className="text-xs text-[#6B7280]">{t('common.signInRequired')}</p>
                      <button
                        type="button"
                        onClick={() => handleNav('/auth')}
                        className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold cursor-pointer"
                      >
                        {t('nav.signIn')}
                      </button>
                    </div>
                  ) : loadingNotifs ? (
                    <p className="p-4 text-xs text-[#6B7280] text-center">
                      {t('common.loading')}
                    </p>
                  ) : notifications.length === 0 ? (
                    <p className="p-6 text-xs text-[#6B7280] text-center">
                      {t('nav.noNotifications')}
                    </p>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <div
                        key={n.id}
                        className={`p-3.5 text-left transition-colors ${
                          n.is_read ? 'bg-white' : 'bg-[#16A34A]/5'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-[#111827]">{n.title}</p>
                          {!n.is_read && (
                            <button
                              type="button"
                              onClick={() => markAsRead(n.id)}
                              title="Mark as read"
                              className="p-1 rounded hover:bg-[#16A34A]/15 text-[#16A34A] shrink-0 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-[#6B7280] mt-1 line-clamp-2">{n.body}</p>
                        <p className="text-[10px] text-gray-400 mt-1">
                          {new Date(n.created_at).toLocaleString()}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Language Selector with Globe Icon */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setUserMenuOpen(false);
                setLangMenuOpen((v) => !v);
              }}
              aria-expanded={langMenuOpen}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs sm:text-sm font-medium text-[#111827] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4 shrink-0 text-[#16A34A]" />
              <span className="font-medium">
                {LANGUAGE_OPTIONS.find((l) => l.code === language)?.nativeName || 'English'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
            </button>

            {langMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white text-[#111827] rounded-xl shadow-lg border border-gray-200 py-1.5 z-50">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      changeLanguage(opt.code as SupportedLanguage);
                      setLangMenuOpen(false);
                    }}
                    className={`w-full px-4 py-2 text-left text-sm flex items-center justify-between hover:bg-[#16A34A]/10 cursor-pointer ${
                      language === opt.code
                        ? 'bg-[#16A34A]/10 font-semibold text-[#16A34A]'
                        : ''
                    }`}
                  >
                    <span>{opt.nativeName}</span>
                    <span className="text-xs text-[#6B7280]">{opt.englishName}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* User Profile Avatar & Name / Sign In */}
          {userId ? (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setLangMenuOpen(false);
                  setNotifOpen(false);
                  setUserMenuOpen((v) => !v);
                }}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition-colors cursor-pointer"
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name}
                    className="w-7 h-7 rounded-full object-cover border border-gray-200"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#16A34A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {userInitials || 'U'}
                  </div>
                )}
                <span className="text-sm font-medium text-[#111827] max-w-[120px] truncate">
                  {profile?.full_name || t('nav.profile')}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-gray-200 rounded-xl shadow-lg py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-xs font-bold text-[#111827] truncate">
                      {profile?.full_name || 'User'}
                    </p>
                    <p className="text-[11px] text-[#6B7280] truncate">{profile?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNav('/profile')}
                    className="w-full px-4 py-2 text-left text-sm text-[#111827] hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                  >
                    <User className="w-4 h-4 text-[#16A34A]" />
                    <span>{t('nav.profile')}</span>
                  </button>
                  {role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => handleNav('/admin')}
                      className="w-full px-4 py-2 text-left text-sm text-[#111827] hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#F59E0B]" />
                      <span>{t('nav.admin')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      handleNav('/');
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t('nav.signOut')}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('/auth')}
              className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>{t('nav.signIn')}</span>
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Menu"
            className="xl:hidden p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-[#111827] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-white border-t border-gray-200 px-4 py-3 space-y-1 shadow-md">
          {navItems.map((item) => {
            const active = isRouteActive(item);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left cursor-pointer ${
                  active
                    ? 'bg-[#16A34A]/10 text-[#16A34A] font-semibold'
                    : 'text-[#374151] hover:bg-gray-100'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}

          {role === 'admin' && (
            <button
              type="button"
              onClick={() => handleNav('/admin')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left cursor-pointer ${
                currentRoute === '/admin'
                  ? 'bg-[#16A34A]/10 text-[#16A34A] font-semibold'
                  : 'text-[#F59E0B] hover:bg-amber-50'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t('nav.admin')}</span>
            </button>
          )}

          <div className="pt-2 mt-2 border-t border-gray-200 space-y-1.5">
            {userId ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('/profile')}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#111827] hover:bg-gray-100 cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#16A34A]" />
                  <span>{profile?.full_name || t('nav.profile')}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    handleNav('/');
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t('nav.signOut')}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('/auth')}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{t('nav.signIn')}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
