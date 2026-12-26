import { openDatabaseAsync } from 'expo-sqlite';

import type { Database } from './types';

const DATABASE_NAME = 'nina_dally.db';

async function open(name: string): Promise<Database & { close: () => Promise<void> }> {
  const db = await openDatabaseAsync(name);
  // One transaction at a time: SQLite cannot nest them, and a double tap on
  // "Save" would otherwise start a second one inside the first.
  let queue: Promise<void> = Promise.resolve();
  return {
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params = []) => {
      await db.runAsync(sql, params);
    },
    getFirst: (sql, params = []) => db.getFirstAsync(sql, params),
    getAll: (sql, params = []) => db.getAllAsync(sql, params),
    transaction: (task) => {
      const result = queue.then(() => db.withTransactionAsync(task));
      queue = result.catch(() => {});
      return result;
    },
    close: () => db.closeAsync(),
  };
}

export const openDatabase = (): Promise<Database> => open(DATABASE_NAME);

/** An empty database in memory, used to check a backup before restoring it. */
export const openTemporaryDatabase = () => open(':memory:');
