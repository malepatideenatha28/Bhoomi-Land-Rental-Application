import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { applyDocumentLanguage } from '../i18n';
import { apiRequest } from '../services/api';
import {
  ensureSupabaseClient,
  getSupabaseClient,
  isFrontendSupabaseConfigured,
} from '../services/supabaseClient';
import type { SupportedLanguage, UserProfile } from '../types';

interface SystemStatus {
  supabaseConfigured: boolean;
  geminiConfigured: boolean;
  adminPasscodeConfigured: boolean;
  demoModeEnabled: boolean;
}

export type AuthCallbackStatus = 'idle' | 'verifying' | 'verified' | 'error';

interface AuthContextValue {
  userId: string | null;
  profile: UserProfile | null;
  loading: boolean;
  systemStatus: SystemStatus;
  language: SupportedLanguage;
  isPasswordRecovery: boolean;
  authUrlError: string;
  authCallbackStatus: AuthCallbackStatus;
  authCallbackMessage: string;
  clearPasswordRecovery: () => void;
  clearAuthUrlError: () => void;
  clearAuthCallbackStatus: () => void;
  changeLanguage: (lang: SupportedLanguage) => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshSystemStatus: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);
  const [authUrlError, setAuthUrlError] = useState<string>('');
  const [authCallbackStatus, setAuthCallbackStatus] = useState<AuthCallbackStatus>('idle');
  const [authCallbackMessage, setAuthCallbackMessage] = useState<string>('');
  const [language, setLanguage] = useState<SupportedLanguage>(
    (i18n.language as SupportedLanguage) || 'en'
  );
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    supabaseConfigured: isFrontendSupabaseConfigured,
    geminiConfigured: true,
    adminPasscodeConfigured: false,
    demoModeEnabled: true,
  });

  const refreshInFlightRef = useRef<Promise<void> | null>(null);

  const applyLanguageLocally = useCallback(
    async (lang: SupportedLanguage) => {
      setLanguage(lang);
      await i18n.changeLanguage(lang);
      applyDocumentLanguage(lang);
    },
    [i18n]
  );

  const refreshSystemStatus = useCallback(async () => {
    try {
      const resp = await fetch('/api/auth/status');
      const s = await resp.json();
      setSystemStatus((prev) => ({
        supabaseConfigured: Boolean(s.supabaseConfigured || prev.supabaseConfigured),
        geminiConfigured: Boolean(s.geminiConfigured),
        adminPasscodeConfigured: Boolean(s.adminPasscodeConfigured),
        demoModeEnabled: s.demoModeEnabled !== undefined ? Boolean(s.demoModeEnabled) : true,
      }));
    } catch {
      // keep existing status
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (refreshInFlightRef.current) {
      return refreshInFlightRef.current;
    }

    const run = (async () => {
      const client = (await ensureSupabaseClient()) || getSupabaseClient();
      if (!client) {
        setProfile(null);
        setUserId(null);
        setLoading(false);
        return;
      }

      const { data: sessionData } = await client.auth.getSession();
      const session = sessionData.session;
      if (!session?.user) {
        setUserId(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUserId(session.user.id);
      try {
        const res = await apiRequest<{ profile: UserProfile }>('/api/auth/me');
        setProfile(res.profile);
        if (res.profile?.preferred_language) {
          await applyLanguageLocally(res.profile.preferred_language);
        }
      } catch {
        try {
          const { data: directProfile } = await client
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle();
          setProfile((directProfile as UserProfile) || null);
        } catch {
          setProfile(null);
        }
      } finally {
        setLoading(false);
      }
    })();

    refreshInFlightRef.current = run;
    try {
      await run;
    } finally {
      refreshInFlightRef.current = null;
    }
  }, [applyLanguageLocally]);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let active = true;

    (async () => {
      const isCallbackPath = window.location.pathname === '/auth/callback';
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const searchParams = new URLSearchParams(window.location.search);

      const errCode = hashParams.get('error') || searchParams.get('error');
      const errDesc =
        hashParams.get('error_description') || searchParams.get('error_description');
      const linkType = hashParams.get('type') || searchParams.get('type');
      const code = searchParams.get('code');
      const tokenHash = searchParams.get('token_hash');
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');

      const hasCallbackParams = Boolean(
        isCallbackPath || errCode || errDesc || code || tokenHash || accessToken || linkType
      );

      if (hasCallbackParams) {
        setAuthCallbackStatus('verifying');
      }

      const client = await ensureSupabaseClient();
      await refreshSystemStatus();

      if (!active) return;

      if (hasCallbackParams) {
        try {
          if (errCode || errDesc) {
            const readableErr = (errDesc || errCode || 'Verification link is invalid or has expired.')
              .replace(/\+/g, ' ');
            setAuthUrlError(readableErr);
            setAuthCallbackStatus('error');
            setAuthCallbackMessage(readableErr);
          } else if (linkType === 'recovery' && !code && !tokenHash && !accessToken) {
            setIsPasswordRecovery(true);
            setAuthCallbackStatus('idle');
          } else if (client && code) {
            const { error: exchangeErr } = await client.auth.exchangeCodeForSession(code);
            if (exchangeErr) {
              setAuthUrlError(exchangeErr.message);
              setAuthCallbackStatus('error');
              setAuthCallbackMessage(exchangeErr.message);
            } else if (linkType === 'recovery') {
              setIsPasswordRecovery(true);
              setAuthCallbackStatus('idle');
            } else {
              setAuthCallbackStatus('verified');
              setAuthCallbackMessage('Email Verified Successfully! Your account is now confirmed.');
            }
          } else if (client && tokenHash && linkType) {
            const otpType =
              linkType === 'recovery'
                ? 'recovery'
                : linkType === 'email_change'
                ? 'email_change'
                : linkType === 'magiclink'
                ? 'magiclink'
                : 'email';
            const { error: otpErr } = await client.auth.verifyOtp({
              token_hash: tokenHash,
              type: otpType,
            });
            if (otpErr) {
              setAuthUrlError(otpErr.message);
              setAuthCallbackStatus('error');
              setAuthCallbackMessage(otpErr.message);
            } else if (linkType === 'recovery') {
              setIsPasswordRecovery(true);
              setAuthCallbackStatus('idle');
            } else {
              setAuthCallbackStatus('verified');
              setAuthCallbackMessage('Email Verified Successfully! Your account is now confirmed.');
            }
          } else if (client && accessToken && refreshToken) {
            const { error: sessErr } = await client.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (sessErr) {
              setAuthUrlError(sessErr.message);
              setAuthCallbackStatus('error');
              setAuthCallbackMessage(sessErr.message);
            } else if (linkType === 'recovery') {
              setIsPasswordRecovery(true);
              setAuthCallbackStatus('idle');
            } else {
              setAuthCallbackStatus('verified');
              setAuthCallbackMessage('Email Verified Successfully! Your account is now confirmed.');
            }
          } else if (isCallbackPath && client) {
            const { data } = await client.auth.getSession();
            if (data.session) {
              setAuthCallbackStatus('verified');
              setAuthCallbackMessage('Email Verified Successfully! Your account is now confirmed.');
            } else {
              setAuthCallbackStatus('error');
              setAuthCallbackMessage(
                'Verification link is missing, invalid, or expired. Please request a new confirmation email.'
              );
            }
          } else {
            setAuthCallbackStatus('idle');
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to verify email link.';
          setAuthUrlError(msg);
          setAuthCallbackStatus('error');
          setAuthCallbackMessage(msg);
        } finally {
          try {
            window.history.replaceState({}, document.title, '/auth');
          } catch {
            // ignore history restriction
          }
        }
      }

      await refreshProfile();

      if (!client || !active) return;
      const { data: listener } = client.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          setIsPasswordRecovery(true);
        }
        if (!session) {
          setUserId(null);
          setProfile(null);
          setLoading(false);
        } else {
          refreshProfile();
        }
      });
      unsubscribe = () => listener.subscription.unsubscribe();
    })();

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [refreshProfile, refreshSystemStatus]);

  const changeLanguage = useCallback(
    async (lang: SupportedLanguage) => {
      await applyLanguageLocally(lang);
      const client = getSupabaseClient();
      if (profile && client) {
        try {
          const res = await apiRequest<{ profile: UserProfile }>('/api/auth/me', {
            method: 'PUT',
            body: JSON.stringify({
              full_name: profile.full_name || 'User',
              phone: profile.phone || '0000000000',
              preferred_language: lang,
              state_id: profile.state_id,
              district_id: profile.district_id,
            }),
          });
          setProfile(res.profile);
        } catch {
          // Local language preference already applied cleanly
        }
      }
    },
    [applyLanguageLocally, profile]
  );

  const signOut = useCallback(async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setUserId(null);
    setProfile(null);
    setIsPasswordRecovery(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        userId,
        profile,
        loading,
        systemStatus,
        language,
        isPasswordRecovery,
        authUrlError,
        authCallbackStatus,
        authCallbackMessage,
        clearPasswordRecovery: () => setIsPasswordRecovery(false),
        clearAuthUrlError: () => setAuthUrlError(''),
        clearAuthCallbackStatus: () => {
          setAuthCallbackStatus('idle');
          setAuthCallbackMessage('');
        },
        changeLanguage,
        refreshProfile,
        refreshSystemStatus,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
