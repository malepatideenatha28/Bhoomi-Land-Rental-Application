import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { SupportedLanguage } from '../types';

import bn from '../locales/bn.json';
import en from '../locales/en.json';
import gu from '../locales/gu.json';
import hi from '../locales/hi.json';
import kn from '../locales/kn.json';
import ml from '../locales/ml.json';
import mr from '../locales/mr.json';
import ta from '../locales/ta.json';
import te from '../locales/te.json';
import ur from '../locales/ur.json';

export const LANGUAGE_OPTIONS: Array<{
  code: SupportedLanguage;
  nativeName: string;
  englishName: string;
  speechLocale: string;
  dir: 'ltr' | 'rtl';
}> = [
  { code: 'en', nativeName: 'English', englishName: 'English', speechLocale: 'en-IN', dir: 'ltr' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', speechLocale: 'te-IN', dir: 'ltr' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', speechLocale: 'hi-IN', dir: 'ltr' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', speechLocale: 'ta-IN', dir: 'ltr' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', speechLocale: 'kn-IN', dir: 'ltr' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', speechLocale: 'ml-IN', dir: 'ltr' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', speechLocale: 'mr-IN', dir: 'ltr' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati', speechLocale: 'gu-IN', dir: 'ltr' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', speechLocale: 'bn-IN', dir: 'ltr' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', speechLocale: 'ur-IN', dir: 'rtl' },
];

const STORAGE_KEY = 'bhoomi_preferred_language';

function getInitialLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as SupportedLanguage | null;
    if (saved && LANGUAGE_OPTIONS.some((l) => l.code === saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function applyDocumentLanguage(lang: SupportedLanguage): void {
  const option = LANGUAGE_OPTIONS.find((l) => l.code === lang) || LANGUAGE_OPTIONS[0];
  document.documentElement.lang = option.code;
  document.documentElement.dir = option.dir;
  try {
    localStorage.setItem(STORAGE_KEY, option.code);
  } catch {
    // ignore storage errors
  }
}

const initialLang = getInitialLanguage();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    te: { translation: te },
    hi: { translation: hi },
    ta: { translation: ta },
    kn: { translation: kn },
    ml: { translation: ml },
    mr: { translation: mr },
    gu: { translation: gu },
    bn: { translation: bn },
    ur: { translation: ur },
  },
  lng: initialLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

if (typeof document !== 'undefined') {
  applyDocumentLanguage(initialLang);
}

export default i18n;
