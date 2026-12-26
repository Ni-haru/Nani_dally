import type { Database, SqlValue } from './types';

type Row = Record<string, SqlValue>;

/** `amountMinor` in the app is `amount_minor` in the database. */
const columnOf = (key: string) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

const timestamp = () => new Date().toISOString();

/** Column names come from our own code, never from what someone typed. */
export async function insertRecord(db: Database, table: string, row: Row): Promise<void> {
  const now = timestamp();
  const full: Row = { ...row, createdAt: now, updatedAt: now };
  const columns = Object.keys(full).map(columnOf);
  await db.run(
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    Object.values(full),
  );
}

export async function updateRecord(
  db: Database,
  table: string,
  id: string,
  row: Row,
): Promise<void> {
  const full: Row = { ...row, updatedAt: timestamp() };
  const assignments = Object.keys(full).map((column) => `${columnOf(column)} = ?`);
  await db.run(`UPDATE ${table} SET ${assignments.join(', ')} WHERE id = ?`, [
    ...Object.values(full),
    id,
  ]);
}

/** Hides a record but keeps it, so older records that point to it still work. */
export const softDelete = (db: Database, table: string, id: string) =>
  updateRecord(db, table, id, { deletedAt: timestamp() });

/** Turns typed text into a safe "contains" search. Use with `ESCAPE '\\'`. */
export const containing = (text: string) => `%${text.trim().replace(/[\\%_]/g, '\\$&')}%`;
