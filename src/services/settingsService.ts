import { isLanguage, type Language } from '@/i18n/languages';
import type { SettingsRepository } from '@/repositories/settingsRepository';
import type { DayKey } from '@/utils/date';
import { newId } from '@/utils/id';
import { DEFAULT_RYAL_RATE, isRyalRate, type RyalSettings } from '@/utils/money';

export interface Profile {
  ownerName: string;
  businessName: string;
  businessPhone: string;
  businessAddress: string;
}

export interface AppSettings {
  /** `null` until a language has been chosen. */
  language: Language | null;
  profile: Profile;
  ryal: RyalSettings;
}

const profileKeys = ['ownerName', 'businessName', 'businessPhone', 'businessAddress'] as const;

export function createSettingsService(settings: SettingsRepository) {
  return {
    async load(): Promise<AppSettings> {
      const [language, ownerName, businessName, businessPhone, businessAddress] = await Promise.all(
        [settings.get('language'), ...profileKeys.map((key) => settings.get(key))],
      );
      const rate = Number(await settings.get('ryalRate'));
      return {
        ryal: {
          shown: (await settings.get('ryalShown')) !== 'no',
          rate: isRyalRate(rate) ? rate : DEFAULT_RYAL_RATE,
        },
        language: isLanguage(language) ? language : null,
        profile: {
          ownerName: ownerName ?? '',
          businessName: businessName ?? '',
          businessPhone: businessPhone ?? '',
          businessAddress: businessAddress ?? '',
        },
      };
    },
    saveLanguage: (language: Language) => settings.set('language', language),
    async saveProfile(profile: Profile): Promise<void> {
      for (const key of profileKeys) await settings.set(key, profile[key].trim());
    },
    /** Only changes how amounts are shown and typed: saved amounts stay in MAD. */
    async saveRyal({ shown, rate }: RyalSettings): Promise<void> {
      await settings.set('ryalShown', shown ? 'yes' : 'no');
      await settings.set('ryalRate', String(rate));
    },
    /** Identifies this installation, so an old lock is not applied to a new one. */
    async installId(): Promise<string> {
      const existing = await settings.get('installId');
      if (existing) return existing;
      const id = newId();
      await settings.set('installId', id);
      return id;
    },
    lastBackupOn: (): Promise<DayKey | null> => settings.get('lastBackupOn'),
    saveLastBackupOn: (day: DayKey) => settings.set('lastBackupOn', day),
  };
}

export type SettingsService = ReturnType<typeof createSettingsService>;
