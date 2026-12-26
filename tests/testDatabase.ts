import { DatabaseSync } from 'node:sqlite';

import type { Database } from '@/database/types';

/** Runs the app's SQL on a real SQLite engine, in memory or in a file. */
export function openTestDatabase(path = ':memory:'): Database & { close: () => void } {
  const db = new DatabaseSync(path);
  return {
    exec: async (sql) => db.exec(sql),
    run: async (sql, params = []) => {
      db.prepare(sql).run(...params);
    },
    getFirst: async <Row>(sql: string, params: (string | number | null)[] = []) =>
      (db.prepare(sql).get(...params) as Row | undefined) ?? null,
    getAll: async <Row>(sql: string, params: (string | number | null)[] = []) =>
      db.prepare(sql).all(...params) as Row[],
    transaction: async (task) => {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => db.close(),
  };
}
