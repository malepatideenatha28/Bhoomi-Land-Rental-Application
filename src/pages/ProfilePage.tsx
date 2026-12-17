import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useDistrictsForState, useIndianStates } from '../hooks/useIndianLocations';
import { LANGUAGE_OPTIONS } from '../i18n';
import { apiRequest } from '../services/api';
import type { SupportedLanguage, UserProfile } from '../types';

interface ProfilePageProps {
  onNavigateAuth: () => void;
  onNavigateAdmin: () => void;
}

export function ProfilePage({ onNavigateAuth, onNavigateAdmin }: ProfilePageProps) {
  const { t } = useTranslation();
  const { userId, profile, language, changeLanguage, refreshProfile } = useAuth();
  const states = useIndianStates();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [prefLang, setPrefLang] = useState<SupportedLanguage>(
    profile?.preferred_language || language
  );
  const [stateId, setStateId] = useState(profile?.state_id || '');
  const [districtId, setDistrictId] = useState(profile?.district_id || '');
  const { districts } = useDistrictsForState(stateId);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setPrefLang(profile.preferred_language || language);
      setStateId(profile.state_id || '');
      setDistrictId(profile.district_id || '');
    }
  }, [profile, language]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await apiRequest<{ profile: UserProfile }>('/api/auth/me', {
        method: 'PUT',
        body: JSON.stringify({
          full_name: fullName,
          phone,
          preferred_language: prefLang,
          state_id: stateId || null,
          district_id: districtId || null,
        }),
      });
      await changeLanguage(prefLang);
      await refreshProfile();
      setMessage('Profile saved successfully.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">{t('profile.title')}</h1>
        <p className="text-sm text-[#6B7280] mt-1">{t('profile.subtitle')}</p>
      </div>

      {/* Instant Language Selector Card */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-bold text-[#111827]">{t('profile.onboardingTitle')}</h2>
        <p className="text-sm text-[#6B7280]">{t('profile.onboardingDesc')}</p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {LANGUAGE_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => {
                setPrefLang(opt.code);
                changeLanguage(opt.code);
              }}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                language === opt.code
                  ? 'border-[#16A34A] bg-[#16A34A]/10 text-[#15803D] font-semibold'
                  : 'border-gray-200 hover:border-gray-300 bg-white'
              }`}
            >
              <span className="block text-sm font-bold">{opt.nativeName}</span>
              <span className="block text-xs text-[#6B7280]">{opt.englishName}</span>
            </button>
          ))}
        </div>
      </div>

      {!userId ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center shadow-xs space-y-4">
          <p className="text-[#111827] font-medium">{t('common.signInRequired')}</p>
          <button
            type="button"
            onClick={onNavigateAuth}
            className="px-6 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
          >
            {t('nav.signIn')}
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4"
        >
          {message && (
            <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-[#15803D] text-sm">
              {message}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                {t('auth.fullName')}
              </label>
              <input
                type="text"
                required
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
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                {t('auth.email')}
              </label>
              <input
                type="email"
                disabled
                value={profile?.email || ''}
                className="w-full h-11 px-3 rounded-lg border border-gray-200 bg-gray-50 text-sm text-[#6B7280]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                {t('profile.accountType', 'Account Access')}
              </label>
              {profile?.role === 'admin' ? (
                <div className="h-11 px-3 rounded-lg border border-green-200 bg-green-50 flex items-center justify-between text-sm font-semibold text-[#15803D]">
                  <span>Administrator</span>
                  <button
                    type="button"
                    onClick={onNavigateAdmin}
                    className="text-xs underline cursor-pointer"
                  >
                    Open Console
                  </button>
                </div>
              ) : (
                <div className="h-11 px-3 rounded-lg border border-gray-200 bg-gray-50 flex items-center text-sm font-medium text-[#111827]">
                  {t('profile.unifiedAccountLabel', 'Landowner & Land Seeker (Full Access)')}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                {t('hero.stateLabel')}
              </label>
              <select
                value={stateId}
                onChange={(e) => {
                  setStateId(e.target.value);
                  setDistrictId('');
                }}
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
                {t('hero.districtLabel')}
              </label>
              <select
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
                disabled={!stateId}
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
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? t('common.loading') : t('profile.saveProfile')}
            </button>

            <button
              type="button"
              onClick={onNavigateAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-[#111827] cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#F59E0B]" />
              <span>{t('nav.admin')}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
