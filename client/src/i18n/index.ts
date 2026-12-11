import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './locales/ar.json';
import en from './locales/en.json';

export const supportedLanguages = ['ar', 'en'] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

const storageKey = 'bright-effect.language';
const defaultLanguage: SupportedLanguage = import.meta.env.VITE_DEFAULT_LOCALE ?? 'ar';

function readStoredLanguage(): SupportedLanguage {
  const stored = window.localStorage.getItem(storageKey);
  return supportedLanguages.includes(stored as SupportedLanguage)
    ? (stored as SupportedLanguage)
    : defaultLanguage;
}

void i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: readStoredLanguage(),
  fallbackLng: defaultLanguage,
  supportedLngs: [...supportedLanguages],
  interpolation: { escapeValue: false },
  returnNull: false,
});

i18n.on('languageChanged', (language) => {
  window.localStorage.setItem(storageKey, language);
});

export default i18n;
