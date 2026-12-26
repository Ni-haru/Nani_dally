import type { Database } from '@/database/types';

export type SettingKey =
  | 'language'
  | 'ownerName'
  | 'businessName'
  | 'businessPhone'
  | 'businessAddress'
  | 'ryalShown'
  | 'ryalRate'
  | 'installId'
  | 'lastBackupOn';

export function createSettingsRepository(db: Database) {
  return {
    async get(key: SettingKey): Promise<string | null> {
      const row = await db.getFirst<{ value: string }>(
        'SELECT value FROM settings WHERE key = ?',
        [key],
      );
      return row?.value ?? null;
    },

    async set(key: SettingKey, value: string): Promise<void> {
      await db.run(
        `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        [key, value, new Date().toISOString()],
      );
    },
  };
}

export type SettingsRepository = ReturnType<typeof createSettingsRepository>;
