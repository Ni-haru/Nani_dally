import { buildCatalogHtml } from '@/features/catalog/catalogHtml';
import { compareSessions } from '@/features/clients/compare';
import { calculatePrice, costOfUse, priceWithMargin } from '@/features/creations/pricing';
import { emptyPrice, priceSchema } from '@/features/creations/schema';
import { isFullyPaid, isLate, remainingBalance } from '@/features/orders/balance';
import { orderSchema } from '@/features/orders/schema';
import { toCsv } from '@/features/reports/csv';
import { periodRange } from '@/utils/date';
import { formatRyal, fromRyal, isRyalRate, toRyal } from '@/utils/money';
import { moneyToText, parseMoney, parseQuantity } from '@/utils/numbers';

describe('price calculator', () => {
  const input = {
    materials: [
      { materialId: 'a', name: 'Silk', quantity: 3, unit: 'meter', costMinor: 15000 },
      { materialId: null, name: 'Thread', quantity: 1, unit: 'piece', costMinor: 500 },
    ],
    extras: [{ label: 'Bus', costMinor: 1000 }],
    laborMinor: 20000,
    sellingPriceMinor: 60000,
    discountMinor: 5000,
    deliveryMinor: 3000,
  };

  it('adds up the cost, and keeps delivery out of the profit', () => {
    expect(calculatePrice(input)).toEqual({
      materialsMinor: 15500,
      extrasMinor: 1000,
      productionMinor: 36500,
      finalPriceMinor: 55000,
      clientPaysMinor: 58000,
      profitMinor: 18500,
    });
  });

  it('shows a loss, and no profit without a selling price', () => {
    expect(calculatePrice({ ...input, sellingPriceMinor: 30000 }).profitMinor).toBe(-11500);
    expect(calculatePrice({ ...input, sellingPriceMinor: null }).profitMinor).toBeNull();
  });

  it('works out a price from a margin and a cost from a quantity', () => {
    expect(priceWithMargin(36500, 50)).toBe(54750);
    expect(priceWithMargin(333, 10)).toBe(366);
    expect(costOfUse(2.5, 3333.3333)).toBe(8333);
    expect(costOfUse(2.5, null)).toBe(0);
  });

  it('accepts an empty calculator and refuses impossible values', () => {
    expect(priceSchema.safeParse(emptyPrice).success).toBe(true);
    const problem = (changes: object) =>
      priceSchema.safeParse({ ...emptyPrice, ...changes }).error?.issues[0].message;
    expect(problem({ laborMinor: NaN })).toBe('number');
    expect(problem({ sellingPriceMinor: 100, discountMinor: 101 })).toBe('discount');
    expect(problem({ extras: [{ label: ' ', costMinor: 5 }] })).toBe('required');
  });
});

describe('orders', () => {
  it('know what is left to pay', () => {
    expect(remainingBalance({ agreedPriceMinor: 80000, paidMinor: 30000 })).toBe(50000);
    expect(isFullyPaid({ agreedPriceMinor: 80000, paidMinor: 80000 })).toBe(true);
  });

  it('are late only after their day, and never once delivered', () => {
    const order = { dueOn: '2026-02-10', status: 'pending' as const };
    expect(isLate(order, '2026-02-10')).toBe(false);
    expect(isLate(order, '2026-02-11')).toBe(true);
    expect(isLate({ ...order, status: 'delivered' }, '2026-02-11')).toBe(false);
  });

  it('need a client, a price and a design', () => {
    const form = {
      clientId: null, creationId: null, description: '', photos: [], measurementSessionId: null,
      agreedPriceMinor: null, depositMinor: null, orderedOn: '2026-02-10', dueOn: null,
      status: 'pending', notes: '',
    };
    const problem = (changes: object) => {
      const issue = orderSchema.safeParse({ ...form, ...changes }).error?.issues[0];
      return issue && [issue.path[0], issue.message];
    };
    expect(problem({})).toEqual(['agreedPriceMinor', 'required']);
    expect(problem({ agreedPriceMinor: 5 })).toEqual(['clientId', 'required']);
    expect(problem({ agreedPriceMinor: 5, clientId: 'c' })).toEqual(['description', 'design']);
    expect(problem({ agreedPriceMinor: 5, clientId: 'c', creationId: 'k' })).toBeUndefined();
  });
});

describe('Moroccan ryal', () => {
  it('is 20 to the dirham by default and follows the chosen rate', () => {
    expect(toRyal(1000, 20)).toBe(200);
    expect(fromRyal(200, 20)).toBe(1000);
    expect(fromRyal(1, 20)).toBe(5);
    expect(toRyal(1000, 25)).toBe(250);
    expect([0, 1.5, NaN, 1001].map(isRyalRate)).toEqual([false, false, false, false]);
  });

  it('is always called Moroccan', () => {
    expect(formatRyal(12000, 20, 'en')).toBe('2,400\u00A0Moroccan ryal');
    expect(formatRyal(12000, 20, 'fr')).toBe('2\u00A0400\u00A0ryal marocain');
    expect(formatRyal(12000, 20, 'ary')).toContain('ريال مغربي');
  });
});

describe('typed numbers', () => {
  it('are read the way people write them', () => {
    expect(['12', '12,5', '1 200.50', '١٢٫٥', '0'].map(parseMoney)).toEqual([
      1200, 1250, 120050, 1250, 0,
    ]);
    expect(['', 'abc', '-5', '1.234', '1,2,3'].map(parseMoney)).toEqual([
      null, null, null, null, null,
    ]);
    expect(parseQuantity('2,125')).toBe(2.125);
    expect([1250, 1200, 5, null].map(moneyToText)).toEqual(['12.50', '12', '0.05', '']);
  });
});

it('weeks start on Monday, also across a new year', () => {
  expect(periodRange('week', new Date(2027, 0, 3))).toEqual({
    from: '2026-12-28',
    to: '2027-01-03',
  });
  expect(periodRange('month', new Date(2028, 1, 10)).to).toBe('2028-02-29');
});

it('compares only measurements taken both times', () => {
  const measured = (...values: [string, number][]) => ({
    measurements: values.map(([standardType, value]) => ({
      standardType: standardType as 'waist', customTypeId: null, customName: null,
      value, unit: 'cm', notes: null,
    })),
  });
  expect(
    compareSessions(measured(['waist', 70.1], ['bust', 90]), measured(['waist', 72.3], ['hips', 100]))
      .map(({ key, change }) => [key, change]),
  ).toEqual([['waist', 2.2], ['bust', null], ['hips', null]]);
});

describe('client pages', () => {
  const page = (changes: object = {}) =>
    buildCatalogHtml({
      isRTL: true, language: 'ar', fontFaces: '', title: 'دار <فاطمة>', contact: ['0600'],
      items: [{ name: 'قفطان', description: 'حرير\nأزرق', price: '850', photosBase64: ['AAAA'] }],
      ...changes,
    });

  it('read right to left and cannot be broken by special characters', () => {
    expect(page()).toContain('dir="rtl"');
    expect(page()).toContain('دار &lt;فاطمة&gt;');
    expect(page()).toContain('حرير<br>أزرق');
  });

  it('leave the price out when asked, and ignore private fields', () => {
    const html = page({
      items: [
        {
          name: 'Caftan', description: null, price: null, photosBase64: [],
          laborMinor: 777123, profitMinor: 888123, notes: 'secret-note',
        },
      ],
    });
    expect(html).not.toContain('class="price"');
    expect(html).not.toMatch(/777123|888123|secret-note/);
  });
});

describe('tables for Excel', () => {
  it('use the separators of the language', () => {
    expect(toCsv([['a', { minor: 1250 }]], 'en')).toBe('\uFEFFa,12.50\r\n');
    expect(toCsv([['أ', { minor: 1250 }, null]], 'ar')).toBe('\uFEFFأ;12,50;\r\n');
  });

  it('protect quotes, line breaks and formulas', () => {
    expect(toCsv([['say "hi"', 'a\nb', '=1+1']], 'en')).toBe(
      '\uFEFF"say ""hi""","a\nb",\'=1+1\r\n',
    );
  });
});
