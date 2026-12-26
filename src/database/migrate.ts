import type { Database, Migration } from './types';

/**
 * Brings the database to the newest version, one step at a time.
 *
 * `PRAGMA user_version` records the last migration that ran. Each migration and
 * its version number are saved in one transaction, so if the phone dies halfway
 * the database stays at the previous version with all its data.
 */
export async function migrate(db: Database, migrations: readonly Migration[]): Promise<void> {
  await db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirst<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  const latest = migrations.at(-1)?.version ?? 0;

  if (current > latest) {
    throw new Error(`Database version ${current} is newer than this app supports (${latest})`);
  }

  for (const migration of migrations) {
    if (migration.version <= current) continue;
    await db.transaction(async () => {
      await db.exec(migration.sql);
      await db.exec(`PRAGMA user_version = ${migration.version}`);
    });
  }
}
