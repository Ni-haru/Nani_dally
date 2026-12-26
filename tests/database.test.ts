import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { migrate } from '@/database/migrate';
import { migrations } from '@/database/migrations';
import type { Migration } from '@/database/types';

import { openTestDatabase } from './testDatabase';

const now = '2026-01-01T00:00:00.000Z';

describe('migrations', () => {
  it('are numbered 1, 2, 3… without gaps', () => {
    expect(migrations.map(({ version }) => version)).toEqual(migrations.map((_, i) => i + 1));
  });

  it('create every table on a new phone', async () => {
    const db = openTestDatabase();
    await migrate(db, migrations);
    const tables = await db.getAll<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table'",
    );
    expect(tables.map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        'settings', 'clients', 'measurement_sessions', 'measurements', 'custom_measurement_types',
        'expenses', 'categories', 'materials', 'material_purchases', 'creations',
        'creation_materials', 'orders', 'order_items', 'payments',
      ]),
    );
  });

  it('keep existing data when the app is closed, updated and reopened', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'nina_dally-'));
    const path = join(folder, 'test.db');
    try {
      const before = openTestDatabase(path);
      await migrate(before, migrations);
      await before.run('INSERT INTO settings VALUES (?, ?, ?)', ['language', 'ary', now]);
      before.close();

      const update: Migration = {
        version: migrations.length + 1,
        name: 'test-update',
        sql: 'ALTER TABLE clients ADD COLUMN address TEXT',
      };
      const after = openTestDatabase(path);
      await migrate(after, [...migrations, update]);
      expect(await after.getFirst('SELECT value FROM settings')).toEqual({ value: 'ary' });
      expect(await after.getAll('SELECT address FROM clients')).toEqual([]);
      after.close();
    } finally {
      rmSync(folder, { recursive: true });
    }
  });

  it('undo a migration that fails halfway', async () => {
    const db = openTestDatabase();
    await migrate(db, migrations);
    const broken: Migration = {
      version: migrations.length + 1,
      name: 'broken',
      sql: 'CREATE TABLE half_done (id TEXT); INSERT INTO missing_table VALUES (1);',
    };
    await expect(migrate(db, [...migrations, broken])).rejects.toThrow();
    expect(await db.getFirst('PRAGMA user_version')).toEqual({ user_version: migrations.length });
    expect(
      await db.getFirst("SELECT name FROM sqlite_master WHERE name = 'half_done'"),
    ).toBeNull();
  });

  it('refuse to open a database made by a newer app', async () => {
    const db = openTestDatabase();
    await db.exec('PRAGMA user_version = 999');
    await expect(migrate(db, migrations)).rejects.toThrow('newer');
  });
});

describe('schema rules', () => {
  it('does not delete a client who has an order', async () => {
    const db = openTestDatabase();
    await migrate(db, migrations);
    await db.run(
      'INSERT INTO clients (id, full_name, created_at, updated_at) VALUES (?, ?, ?, ?)',
      ['c1', 'Khadija', now, now],
    );
    await db.run(
      `INSERT INTO orders (id, reference, client_id, agreed_price_minor, ordered_on, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['o1', 'A-1', 'c1', 40000, '2026-01-01', now, now],
    );
    await expect(db.run("DELETE FROM clients WHERE id = 'c1'")).rejects.toThrow('FOREIGN KEY');
  });

  it('rejects money that is not a whole number of centimes', async () => {
    const db = openTestDatabase();
    await migrate(db, migrations);
    await expect(
      db.run(
        `INSERT INTO expenses (id, description, amount_minor, spent_on, spent_time, expense_type, created_at, updated_at)
         VALUES ('e1', 'Thread', 10.5, '2026-01-01', '10:00', 'business', ?, ?)`,
        [now, now],
      ),
    ).rejects.toThrow('CHECK');
  });
});
