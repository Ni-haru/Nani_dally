import { openDatabaseAsync } from 'expo-sqlite';

import type { Database } from './types';

const DATABASE_NAME = 'atelier.db';

export async function openDatabase(): Promise<Database> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  return {
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params = []) => {
      await db.runAsync(sql, params);
    },
    getFirst: (sql, params = []) => db.getFirstAsync(sql, params),
    getAll: (sql, params = []) => db.getAllAsync(sql, params),
    transaction: (task) => db.withTransactionAsync(task),
  };
}
