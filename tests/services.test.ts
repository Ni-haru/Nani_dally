import { migrate } from '@/database/migrate';
import { migrations } from '@/database/migrations';
import type { Database } from '@/database/types';
import { createServices } from '@/services';

import { openTestDatabase } from './testDatabase';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));

const now = '2026-01-01T00:00:00.000Z';

async function setUp() {
  const db = openTestDatabase();
  await migrate(db, migrations);
  return { db, services: createServices(db) };
}

const addExpense = (db: Database, id: string, amount: number, day: string, deletedAt: string | null = null) =>
  db.run(
    `INSERT INTO expenses (id, description, amount_minor, spent_on, spent_time, expense_type, created_at, updated_at, deleted_at)
     VALUES (?, 'Test', ?, ?, '10:00', 'personal', ?, ?, ?)`,
    [id, amount, day, now, now, deletedAt],
  );

describe('settings', () => {
  it('start empty, then remember the language and name', async () => {
    const { services } = await setUp();
    expect(await services.settings.load()).toEqual({ language: null, ownerName: '' });

    await services.settings.saveLanguage('fr');
    await services.settings.saveLanguage('ary');
    await services.settings.saveOwnerName('  فاطمة ');
    expect(await services.settings.load()).toEqual({ language: 'ary', ownerName: 'فاطمة' });
  });
});

describe('dashboard', () => {
  it('shows zeros for an empty notebook', async () => {
    const { services } = await setUp();
    expect(await services.dashboard.getSummary(new Date(2026, 1, 15))).toEqual({
      todayExpenses: 0,
      monthExpenses: 0,
      activeOrders: 0,
      readyOrders: 0,
    });
  });

  it('adds up today and this month, ignoring other months and deleted expenses', async () => {
    const { db, services } = await setUp();
    await addExpense(db, 'today-1', 1050, '2026-02-15');
    await addExpense(db, 'today-2', 2025, '2026-02-15');
    await addExpense(db, 'first-day', 100, '2026-02-01');
    await addExpense(db, 'last-day', 200, '2026-02-28');
    await addExpense(db, 'previous', 9999, '2026-01-31');
    await addExpense(db, 'next', 9999, '2026-03-01');
    await addExpense(db, 'deleted', 9999, '2026-02-15', now);

    const summary = await services.dashboard.getSummary(new Date(2026, 1, 15, 23, 59));
    expect(summary.todayExpenses).toBe(3075);
    expect(summary.monthExpenses).toBe(3375);
  });

  it('counts orders by status', async () => {
    const { db, services } = await setUp();
    await db.run(
      "INSERT INTO clients (id, full_name, created_at, updated_at) VALUES ('c1', 'Khadija', ?, ?)",
      [now, now],
    );
    const statuses = ['pending', 'in_progress', 'in_progress', 'ready', 'delivered', 'cancelled'];
    for (const [index, status] of statuses.entries()) {
      await db.run(
        `INSERT INTO orders (id, reference, client_id, agreed_price_minor, ordered_on, status, created_at, updated_at)
         VALUES (?, ?, 'c1', 1000, '2026-01-01', ?, ?, ?)`,
        [`o${index}`, `A-${index}`, status, now, now],
      );
    }
    const summary = await services.dashboard.getSummary(new Date(2026, 0, 1));
    expect(summary.activeOrders).toBe(3);
    expect(summary.readyOrders).toBe(1);
  });
});
