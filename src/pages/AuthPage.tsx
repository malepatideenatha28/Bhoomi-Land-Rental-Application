import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, MailCheck, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BhoomiLogo } from '../components/BhoomiLogo';
import { useAuth } from '../contexts/AuthContext';
import { LANGUAGE_OPTIONS } from '../i18n';
import { apiRequest } from '../services/api';
import {
  diagnoseAuthError,
  ensureSupabaseClient,
  isNetworkFetchError,
} from '../services/supabaseClient';
import type { SupportedLanguage } from '../types';

interface AuthPageProps {
  onSuccess: () => void;
}

interface BackendAuthResponse {
  user?: { id?: string; identities?: Array<unknown> } | null;
  session?: { access_token: string; refresh_token: string } | null;
  needsEmailVerification?: boolean;
  error?: string;
}

export function AuthPage({ onSuccess }: AuthPageProps) {
  const { t } = useTranslation();
  const {
    userId,
    language,
    changeLanguage,
    refreshProfile,
    systemStatus,
    isPasswordRecovery,
    authUrlError,
    authCallbackStatus,
    authCallbackMessage,
    clearPasswordRecovery,
    clearAuthUrlError,
    clearAuthCallbackStatus,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'recovery'>(
    isPasswordRecovery ? 'recovery' : 'login'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>(language);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [showResendOption, setShowResendOption] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const getCallbackUrl = () => `${window.location.origin}/auth/callback`;

  useEffect(() => {
    if (isPasswordRecovery) {
      setMode('recovery');
    }
  }, [isPasswordRecovery]);

  useEffect(() => {
    if (authUrlError) {
      setError(authUrlError);
      setShowResendOption(true);
      clearAuthUrlError();
    }
  }, [authUrlError, clearAuthUrlError]);

  const switchMode = (nextMode: 'login' | 'register' | 'forgot' | 'recovery') => {
    setError('');
    setInfo('');
    setShowResendOption(false);
    setMode(nextMode);
  };

  const handleResendVerification = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError(t('auth.enterEmailToResend', 'Please enter your registered email address first.'));
      return;
    }

    setResending(true);
    setError('');
    setInfo('');
    const callbackUrl = getCallbackUrl();

    try {
      const client = await ensureSupabaseClient();
      if (client) {
        try {
          const { error: resendErr } = await client.auth.resend({
            type: 'signup',
            email: trimmedEmail,
            options: {
              emailRedirectTo: callbackUrl,
            },
          });
          if (resendErr) throw resendErr;
          setInfo(
            t(
              'auth.verificationResent',
              'A new confirmation email has been sent. Please check your inbox and spam folder.'
            )
          );
          return;
        } catch (err) {
          if (!isNetworkFetchError(err)) throw err;
        }
      }

      await apiRequest('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({
          email: trimmedEmail,
          email_redirect_to: callbackUrl,
        }),
      });
      setInfo(
        t(
          'auth.verificationResent',
          'A new confirmation email has been sent. Please check your inbox and spam folder.'
        )
      );
    } catch (err) {
      const resolved = await diagnoseAuthError(err);
      setError(resolved);
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    clearAuthCallbackStatus();

    const client = await ensureSupabaseClient();
    if (!client) {
      setError(
        'Supabase client is not configured yet. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
      );
      return;
    }

    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    const callbackUrl = getCallbackUrl();

    if (mode === 'register') {
      if (trimmedName.length < 2) {
        setError('Full name must be at least 2 characters.');
        return;
      }
      if (trimmedPhone.length < 7) {
        setError('Please enter a valid phone number (at least 7 digits).');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }

    if (mode === 'recovery') {
      if (password.length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        let session = null;
        try {
          const { data, error: signInErr } = await client.auth.signInWithPassword({
            email: trimmedEmail,
            password,
          });
          if (signInErr) throw signInErr;
          session = data.session;
        } catch (err) {
          if (!isNetworkFetchError(err)) throw err;
          const fallback = await apiRequest<BackendAuthResponse>('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email: trimmedEmail, password }),
          });
          if (fallback.session) {
            await client.auth.setSession({
              access_token: fallback.session.access_token,
              refresh_token: fallback.session.refresh_token,
            });
            session = fallback.session;
          }
        }

        if (session) {
          await refreshProfile();
          setInfo('Signed in successfully.');
          onSuccess();
        }
      } else if (mode === 'register') {
        let signupSession: { access_token: string; refresh_token: string } | null = null;
        let signupUser: { id?: string; identities?: Array<unknown> } | null = null;

        try {
          const { data, error: signUpErr } = await client.auth.signUp({
            email: trimmedEmail,
            password,
            options: {
              emailRedirectTo: callbackUrl,
              data: {
                full_name: trimmedName,
                phone: trimmedPhone,
                preferred_language: preferredLanguage,
              },
            },
          });
          if (signUpErr) throw signUpErr;
          signupUser = data.user;
          signupSession = data.session;
        } catch (err) {
          if (!isNetworkFetchError(err)) throw err;
          const fallback = await apiRequest<BackendAuthResponse>('/api/auth/signup', {
            method: 'POST',
            body: JSON.stringify({
              email: trimmedEmail,
              password,
              full_name: trimmedName,
              phone: trimmedPhone,
              preferred_language: preferredLanguage,
              email_redirect_to: callbackUrl,
            }),
          });
          signupUser = fallback.user || null;
          signupSession = fallback.session || null;
          if (signupSession) {
            await client.auth.setSession({
              access_token: signupSession.access_token,
              refresh_token: signupSession.refresh_token,
            });
          }
        }

        if (
          signupUser &&
          Array.isArray(signupUser.identities) &&
          signupUser.identities.length === 0
        ) {
          setError(
            'An account with this email address already exists. Please sign in or use Forgot Password.'
          );
          return;
        }

        await changeLanguage(preferredLanguage);

        if (signupSession) {
          try {
            await apiRequest('/api/auth/me', {
              method: 'PUT',
              body: JSON.stringify({
                full_name: trimmedName,
                phone: trimmedPhone,
                preferred_language: preferredLanguage,
              }),
            });
          } catch {
            // Trigger or /api/auth/me GET fallback handles profile persistence
          }
          await refreshProfile();
          setInfo('Account created successfully! Redirecting...');
          onSuccess();
        } else {
          setShowResendOption(true);
          setInfo(t('auth.verificationSent'));
          setMode('login');
        }
      } else if (mode === 'forgot') {
        try {
          const { error: resetErr } = await client.auth.resetPasswordForEmail(trimmedEmail, {
            redirectTo: callbackUrl,
          });
          if (resetErr) throw resetErr;
        } catch (err) {
          if (!isNetworkFetchError(err)) throw err;
          await apiRequest('/api/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({
              email: trimmedEmail,
              redirect_to: callbackUrl,
            }),
          });
        }
        setInfo(t('auth.resetEmailSent'));
      } else {
        const { error: updateErr } = await client.auth.updateUser({ password });
        if (updateErr) throw updateErr;
        clearPasswordRecovery();
        await refreshProfile();
        setInfo('Password updated successfully.');
        onSuccess();
      }
    } catch (err) {
      const resolvedMessage = await diagnoseAuthError(err);
      if (/email not confirmed|confirm your email|verification/i.test(resolvedMessage)) {
        setShowResendOption(true);
      }
      setError(resolvedMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-4">
          <BhoomiLogo variant="header" />
          <h1 className="text-2xl font-bold text-[#111827]">
            {mode === 'login'
              ? t('auth.loginTitle')
              : mode === 'register'
              ? t('auth.registerTitle')
              : mode === 'recovery'
              ? t('auth.resetTitle')
              : t('auth.forgotTitle')}
          </h1>
          {!systemStatus.supabaseConfigured && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
              {t('home.setupNoticeDesc')}
            </p>
          )}
        </div>

        {/* Callback Verification States */}
        {authCallbackStatus === 'verifying' && (
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-sm flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-[#2563EB] shrink-0" />
            <span>{t('auth.verifyingEmail', 'Verifying your email confirmation link...')}</span>
          </div>
        )}

        {authCallbackStatus === 'verified' && (
          <div
            role="status"
            className="p-4 rounded-xl bg-green-50 border border-green-300 text-[#15803D] space-y-2"
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
              <span>{t('auth.emailVerifiedTitle', 'Email Verified Successfully')}</span>
            </div>
            <p className="text-xs text-green-800">
              {authCallbackMessage ||
                t(
                  'auth.emailVerifiedDesc',
                  'Your email has been confirmed. You can now continue to your Bhoomi dashboard or sign in.'
                )}
            </p>
            {userId && (
              <button
                type="button"
                onClick={() => {
                  clearAuthCallbackStatus();
                  onSuccess();
                }}
                className="mt-1 px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
              >
                {t('auth.continueToDashboard', 'Continue to Bhoomi')}
              </button>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm space-y-2"
          >
            <p>{error}</p>
            {showResendOption && (
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-300 text-red-800 hover:bg-red-100 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {resending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>{t('auth.resendVerificationBtn', 'Resend Verification Email')}</span>
              </button>
            )}
          </div>
        )}

        {info && (
          <div
            role="status"
            className="p-3 rounded-lg bg-green-50 border border-green-200 text-[#15803D] text-sm space-y-2"
          >
            <div className="flex items-start gap-2">
              <MailCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#16A34A]" />
              <span>{info}</span>
            </div>
            {showResendOption && (
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-green-300 text-[#15803D] hover:bg-green-100 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {resending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>{t('auth.resendVerificationBtn', 'Resend Verification Email')}</span>
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                  {t('auth.fullName')}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                  {t('auth.phone')}
                </label>
                <input
                  type="tel"
                  required
                  minLength={7}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                  {t('auth.preferredLanguage')}
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm bg-white"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeName} ({opt.englishName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-xs text-[#15803D]">
                {t(
                  'auth.unifiedAccountHint',
                  'One Bhoomi account lets you both list your own land and search or request land to rent — no separate account needed.'
                )}
              </div>
            </>
          )}

          {mode !== 'recovery' && (
            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                {t('auth.email')}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                {t('auth.password')}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
              />
            </div>
          )}

          {mode === 'recovery' && (
            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                Confirm {t('auth.password')}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {loading
                ? t('common.loading')
                : mode === 'login'
                ? t('auth.signInBtn')
                : mode === 'register'
                ? t('auth.registerBtn')
                : mode === 'recovery'
                ? t('auth.updatePasswordBtn')
                : t('auth.sendResetBtn')}
            </span>
          </button>
        </form>

        <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-sm">
          {mode === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="text-[#16A34A] font-semibold hover:underline cursor-pointer"
              >
                {t('auth.switchToRegister')}
              </button>
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="text-[#6B7280] hover:underline cursor-pointer"
              >
                {t('auth.forgotLink')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="text-[#16A34A] font-semibold hover:underline cursor-pointer"
            >
              {t('auth.switchToLogin')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
