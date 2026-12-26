import { useTranslation } from 'react-i18next';

import { directionOf, isLanguage, type Direction, type Language } from '@/i18n/languages';

export interface LanguageInfo {
  language: Language;
  direction: Direction;
  isRTL: boolean;
}

/** The current language and its reading direction. */
export function useLanguage(): LanguageInfo {
  const { i18n } = useTranslation();
  const language: Language = isLanguage(i18n.language) ? i18n.language : 'en';
  const direction = directionOf(language);
  return { language, direction, isRTL: direction === 'rtl' };
}
