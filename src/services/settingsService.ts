import { isLanguage, type Language } from '@/i18n/languages';
import type { SettingsRepository } from '@/repositories/settingsRepository';

export interface AppSettings {
  /** `null` until a language has been chosen. */
  language: Language | null;
  ownerName: string;
}

export function createSettingsService(settings: SettingsRepository) {
  return {
    async load(): Promise<AppSettings> {
      const [language, ownerName] = await Promise.all([
        settings.get('language'),
        settings.get('ownerName'),
      ]);
      return { language: isLanguage(language) ? language : null, ownerName: ownerName ?? '' };
    },
    saveLanguage: (language: Language) => settings.set('language', language),
    saveOwnerName: (name: string) => settings.set('ownerName', name.trim()),
  };
}

export type SettingsService = ReturnType<typeof createSettingsService>;
