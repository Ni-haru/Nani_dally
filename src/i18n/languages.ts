export const languages = ['ary', 'ar', 'fr', 'en'] as const;

export type Language = (typeof languages)[number];
export type Direction = 'ltr' | 'rtl';

/** Each language is written in its own script, so it can always be recognised. */
export const languageNames: Record<Language, string> = {
  ary: 'الدارجة المغربية',
  ar: 'العربية الفصحى',
  fr: 'Français',
  en: 'English',
};

export function isLanguage(value: unknown): value is Language {
  return languages.some((language) => language === value);
}

export function directionOf(language: Language): Direction {
  return language === 'ar' || language === 'ary' ? 'rtl' : 'ltr';
}

/** First-launch guess, before a language has been chosen in Settings. */
export function languageFromDevice(
  locale: { languageCode: string | null; regionCode: string | null } | undefined,
): Language {
  if (locale?.languageCode === 'ar' && locale.regionCode === 'MA') return 'ary';
  return isLanguage(locale?.languageCode) ? locale.languageCode : 'en';
}
