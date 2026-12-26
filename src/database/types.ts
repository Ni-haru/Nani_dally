export type SqlValue = string | number | null;

/**
 * The few operations repositories need. Repositories depend on this instead of
 * expo-sqlite, so tests can run the same SQL on a real SQLite engine in Node,
 * and a synced database could replace it later.
 */
export interface Database {
  /** Runs one or more statements without parameters. */
  exec(sql: string): Promise<void>;
  /** Runs a single write. */
  run(sql: string, params?: SqlValue[]): Promise<void>;
  getFirst<Row>(sql: string, params?: SqlValue[]): Promise<Row | null>;
  getAll<Row>(sql: string, params?: SqlValue[]): Promise<Row[]>;
  /** Everything inside is saved together, or not at all. */
  transaction(task: () => Promise<void>): Promise<void>;
}

export interface Migration {
  version: number;
  name: string;
  sql: string;
}
