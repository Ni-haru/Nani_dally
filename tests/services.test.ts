import type { RuleError } from '@/utils/ruleError';

import { client, creation, expense, material, order, purchase, setUp } from './helpers';

const today = '2026-02-20';
const february = { from: '2026-02-01', to: '2026-02-28' };
const refusedBecause = (rule: RuleError['rule']) => expect.objectContaining({ rule });

describe('settings', () => {
  it('start with sensible values, then remember every change', async () => {
    const { services } = await setUp();
    expect(await services.settings.load()).toEqual({
      language: null,
      profile: { ownerName: '', businessName: '', businessPhone: '', businessAddress: '' },
      ryal: { shown: true, rate: 20 },
    });

    await services.settings.saveLanguage('fr');
    await services.settings.saveLanguage('ary');
    await services.settings.saveProfile({
      ownerName: '  فاطمة ',
      businessName: 'Dar',
      businessPhone: '0600000000',
      businessAddress: '',
    });
    await services.settings.saveRyal({ shown: false, rate: 25 });
    expect(await services.settings.load()).toEqual({
      language: 'ary',
      profile: {
        ownerName: 'فاطمة',
        businessName: 'Dar',
        businessPhone: '0600000000',
        businessAddress: '',
      },
      ryal: { shown: false, rate: 25 },
    });
  });

  it('a new ryal rate does not touch saved amounts', async () => {
    const { db, services } = await setUp();
    await services.expenses.create(expense({ amountMinor: 1234 }));
    await services.settings.saveRyal({ shown: true, rate: 50 });
    expect(await db.getAll('SELECT amount_minor FROM expenses')).toEqual([{ amount_minor: 1234 }]);
  });
});

describe('dashboard', () => {
  it('shows zeros for an empty notebook', async () => {
    const { services } = await setUp();
    expect(await services.dashboard.getSummary(new Date(2026, 1, 15))).toEqual({
      personal: { todayMinor: 0, monthMinor: 0 },
      business: { todayMinor: 0, monthMinor: 0 },
      activeOrders: 0,
      readyOrders: 0,
    });
  });

  it('adds up today and this month, with personal and tailoring apart', async () => {
    const { services } = await setUp();
    const add = async (amountMinor: number, spentOn: string, type?: 'business') =>
      services.expenses.create(expense({ amountMinor, spentOn, ...(type && { type }) }));
    await add(1050, '2026-02-15');
    await add(2025, '2026-02-15');
    await add(100, '2026-02-01');
    await add(200, '2026-02-28');
    await add(9999, '2026-01-31');
    await add(9999, '2026-03-01');
    await services.expenses.remove(await add(9999, '2026-02-15'));
    await add(700, '2026-02-15', 'business');

    const summary = await services.dashboard.getSummary(new Date(2026, 1, 15, 23, 59));
    expect(summary.personal).toEqual({ todayMinor: 3075, monthMinor: 3375 });
    expect(summary.business).toEqual({ todayMinor: 700, monthMinor: 700 });
  });

  it('counts orders by status', async () => {
    const { services } = await setUp();
    const clientId = await services.clients.create(client());
    for (const status of [
      'pending', 'in_progress', 'in_progress', 'ready', 'delivered', 'cancelled',
    ] as const) {
      await services.orders.create(order(clientId, { status }), null, today);
    }
    const summary = await services.dashboard.getSummary(new Date(2026, 0, 1));
    expect(summary.activeOrders).toBe(3);
    expect(summary.readyOrders).toBe(1);
  });
});

describe('expenses', () => {
  it('are filtered by area, date, category and text', async () => {
    const { services } = await setUp();
    await services.expenses.create(expense({ categoryId: 'personal-groceries' }));
    await services.expenses.create(expense({ description: 'Bus 100%', notes: 'Rabat' }));
    await services.expenses.create(expense({ description: 'Thread', type: 'business' }));
    const names = async (filter: object) =>
      (await services.expenses.list({ ...february, ...filter })).map((item) => item.description);

    expect((await names({ type: 'personal' })).sort()).toEqual(['Bread', 'Bus 100%']);
    expect(await names({ type: 'business' })).toEqual(['Thread']);
    expect(await names({ categoryId: 'personal-groceries' })).toEqual(['Bread']);
    expect(await names({ search: '0%' })).toEqual(['Bus 100%']);
    expect(await names({ search: 'rabat' })).toEqual(['Bus 100%']);
    expect(await names({ from: '2026-03-01', to: '2026-03-31' })).toEqual([]);
  });

  it('each area has its own categories', async () => {
    const { services } = await setUp();
    const keys = async (scope: 'personal' | 'business') =>
      (await services.categories.list(scope)).map((item) => item.translationKey);
    expect(await keys('personal')).toContain('groceries');
    expect(await keys('personal')).not.toContain('fabric');
    expect(await keys('business')).toContain('fabric');
    expect(await keys('business')).not.toContain('groceries');
  });
});

describe('measurements', () => {
  it('a new session keeps the old one, and correcting one leaves the other', async () => {
    const { services } = await setUp();
    const clientId = await services.clients.create(client());
    const session = (measuredOn: string, value: number) => ({
      clientId,
      measuredOn,
      notes: null,
      measurements: [
        { standardType: 'waist' as const, customTypeId: null, value, unit: 'cm', notes: null },
      ],
    });
    await services.measurements.create(session('2026-01-01', 70));
    const second = await services.measurements.create(session('2026-02-01', 74));
    await services.measurements.update(second, session('2026-02-01', 75));

    const history = await services.measurements.listForClient(clientId);
    expect(history.map((item) => [item.measuredOn, item.measurements[0].value])).toEqual([
      ['2026-02-01', 75],
      ['2026-01-01', 70],
    ]);
  });
});

describe('materials', () => {
  it('a purchase adds stock and exactly one tailoring expense', async () => {
    const { services } = await setUp();
    const id = await services.materials.create(material(), purchase());
    await services.materials.addPurchase(id, purchase({ quantity: 5, totalMinor: 40000 }));
    const silk = await services.materials.get(id);
    expect(silk).toMatchObject({ quantity: 15, averageCostMinor: 6000 });

    const expenses = await services.expenses.list(february);
    expect(expenses.map((item) => [item.type, item.categoryKey, item.amountMinor])).toEqual(
      expect.arrayContaining([
        ['business', 'fabric', 50000],
        ['business', 'fabric', 40000],
      ]),
    );
    expect(expenses).toHaveLength(2);
    await expect(services.expenses.remove(expenses[0].id)).rejects.toEqual(
      refusedBecause('purchaseExpense'),
    );
  });

  it('can be bought without adding an expense she already wrote down', async () => {
    const { services } = await setUp();
    await services.materials.create(material(), purchase({ addToExpenses: false }));
    expect(await services.expenses.list(february)).toEqual([]);
  });

  it('removing a purchase takes back its stock and expense', async () => {
    const { services } = await setUp();
    const id = await services.materials.create(material({ quantity: 2 }), purchase());
    const [bought] = await services.materials.listPurchases(id);
    await services.materials.removePurchase(bought.id);
    expect((await services.materials.get(id))?.quantity).toBe(2);
    expect(await services.expenses.list(february)).toEqual([]);
  });

  it('are used by creations, given back, and never counted as a second expense', async () => {
    const { services } = await setUp();
    const id = await services.materials.create(material(), purchase());
    const stock = async () => (await services.materials.get(id))?.quantity;
    const uses = (quantity: number) =>
      creation({
        materials: [
          { materialId: id, name: 'Silk', quantity, unit: 'meter', costMinor: quantity * 5000 },
        ],
      });

    const caftan = await services.creations.create(uses(3.5));
    expect(await stock()).toBe(6.5);
    expect(await services.materials.listUses(id)).toHaveLength(1);
    await services.creations.update(caftan, uses(4));
    expect(await stock()).toBe(6);
    expect((await services.expenses.list(february)).map((item) => item.amountMinor)).toEqual([
      50000,
    ]);
    await services.creations.remove(caftan);
    expect(await stock()).toBe(10);
  });

  it('saves nothing at all when a part fails', async () => {
    const { db, services } = await setUp();
    await expect(
      services.materials.create(material(), purchase({ totalMinor: 1.5 })),
    ).rejects.toThrow();
    expect(await db.getAll('SELECT * FROM materials')).toEqual([]);
    expect(await db.getAll('SELECT * FROM expenses')).toEqual([]);
  });
});

describe('orders', () => {
  it('follow deposits and payments until nothing is left', async () => {
    const { services } = await setUp();
    const clientId = await services.clients.create(client());
    const pay = (amountMinor: number) => ({ amountMinor, paidOn: today, notes: null });
    const id = await services.orders.create(order(clientId), pay(30000), today);
    expect(await services.orders.get(id)).toMatchObject({
      agreedPriceMinor: 80000,
      paidMinor: 30000,
      payments: [{ kind: 'deposit', amountMinor: 30000 }],
    });

    await expect(services.orders.addPayment(id, pay(50001))).rejects.toEqual(
      refusedBecause('paymentTooLarge'),
    );
    await services.orders.addPayment(id, pay(50000));
    expect((await services.orders.get(id))?.paidMinor).toBe(80000);

    await expect(
      services.orders.update(id, order(clientId, { agreedPriceMinor: 79999 }), today),
    ).rejects.toEqual(refusedBecause('priceBelowPaid'));
    await expect(services.orders.remove(id)).rejects.toEqual(refusedBecause('orderHasPayments'));
    await expect(services.clients.remove(clientId)).rejects.toEqual(
      refusedBecause('clientHasOrders'),
    );
  });

  it('get different references', async () => {
    const { services } = await setUp();
    const clientId = await services.clients.create(client());
    for (let count = 0; count < 3; count += 1) {
      await services.orders.create(order(clientId), null, today);
    }
    const references = (await services.orders.list()).map(({ reference }) => reference);
    expect(new Set(references).size).toBe(3);
  });

  it('delivering sells the creation, and taking that back returns it', async () => {
    const { services } = await setUp();
    const clientId = await services.clients.create(client());
    const creationId = await services.creations.create(creation());
    const id = await services.orders.create(order(clientId, { creationId }), null, today);
    await services.orders.setStatus(id, 'delivered', today);
    expect(await services.creations.get(creationId)).toMatchObject({
      status: 'sold',
      soldOn: today,
    });
    // Saving the order again later keeps the real day.
    await services.orders.setStatus(id, 'delivered', '2026-03-05');
    expect((await services.orders.get(id))?.deliveredOn).toBe(today);

    await services.orders.setStatus(id, 'ready', today);
    expect(await services.creations.get(creationId)).toMatchObject({
      status: 'available',
      soldOn: null,
    });
    await expect(services.creations.remove(creationId)).rejects.toEqual(
      refusedBecause('creationHasOrder'),
    );
  });
});

describe('reports', () => {
  it('counts each sale, cost and expense once', async () => {
    const { services } = await setUp();
    const silk = await services.materials.create(material(), purchase()); // 500 MAD, tailoring
    await services.expenses.create(expense({ amountMinor: 12000 })); // 120 MAD, personal
    const made = (soldOn: string | null) =>
      creation({
        materials: [
          { materialId: silk, name: 'Silk', quantity: 3, unit: 'meter', costMinor: 15000 },
        ],
        extras: [{ label: 'Lace', costMinor: 5000 }],
        laborMinor: 20000,
        sellingPriceMinor: 90000,
        discountMinor: 5000,
        deliveryMinor: 3000,
        status: soldOn ? 'sold' : 'available',
        soldOn,
      });

    const clientId = await services.clients.create(client());
    const ordered = await services.creations.create(made(null));
    // Agreed 800, cost 400, 300 paid.
    const delivered = await services.orders.create(
      order(clientId, { creationId: ordered }),
      { amountMinor: 30000, paidOn: '2026-02-02', notes: null },
      today,
    );
    await services.orders.setStatus(delivered, 'delivered', today);
    // Sold directly for 850, cost 400.
    await services.creations.create(made('2026-02-18'));
    // No creation, so its cost is unknown: 100, not paid.
    await services.orders.create(
      order(clientId, { agreedPriceMinor: 10000, status: 'delivered' }), null, today,
    );
    // Cancelled orders count for nothing.
    await services.orders.create(order(clientId, { status: 'cancelled' }), null, today);
    await services.orders.create(order(clientId, { agreedPriceMinor: 7000 }), null, today);

    expect(await services.reports.getReport(february)).toMatchObject({
      expensesMinor: 62000,
      expensesByType: { personal: 12000, business: 50000 },
      salesMinor: 80000 + 85000 + 10000,
      receivedMinor: 30000 + 85000,
      outstandingMinor: 50000 + 10000 + 7000,
      productionMinor: 40000 + 40000,
      profitMinor: 80000 + 85000 - 80000,
      salesWithoutCost: 1,
      completedOrders: 2,
      activeOrders: 1,
    });
    expect(
      await services.reports.getReport({ from: '2026-03-01', to: '2026-03-31' }),
    ).toMatchObject({ expensesMinor: 0, salesMinor: 0, receivedMinor: 0, profitMinor: 0 });
  });
});
