import i18next, { type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';

import type { Language } from './languages';
import { ar } from './locales/ar';
import { ary } from './locales/ary';
import { en, type Translation } from './locales/en';
import { fr } from './locales/fr';

export const translations: Record<Language, Translation> = { ary, ar, fr, en };

/** Translations are bundled, so this finishes immediately and works offline. */
export async function initI18n(language: Language): Promise<i18n> {
  if (i18next.isInitialized) {
    await i18next.changeLanguage(language);
    return i18next;
  }
  await i18next.use(initReactI18next).init({
    lng: language,
    fallbackLng: 'en',
    resources: {
      ary: { translation: ary },
      ar: { translation: ar },
      fr: { translation: fr },
      en: { translation: en },
    },
    interpolation: { escapeValue: false },
  });
  return i18next;
}

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: Translation };
  }
}
