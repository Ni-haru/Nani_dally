import { formatFullDate, fromDayKey, monthBounds, monthGrid, toDayKey } from '@/utils/date';
import { formatMoney } from '@/utils/money';

const plain = (text: string) => text.replace(/\u00A0/g, ' ');

describe('money', () => {
  it.each([
    [0, '0 DH'],
    [1250, '12,50 DH'],
    [5, '0,05 DH'],
    [123456700, '1 234 567 DH'],
    [-1050, '-10,50 DH'],
  ])('%i centimes in French is %s', (amount, expected) => {
    expect(plain(formatMoney(amount, 'fr'))).toBe(expected);
  });

  it('uses the currency name of each language', () => {
    expect(plain(formatMoney(123450, 'en'))).toBe('1,234.50 MAD');
    expect(plain(formatMoney(40000, 'ary'))).toBe('400 درهم');
  });

  it('refuses fractions of a centime', () => {
    expect(() => formatMoney(10.5, 'fr')).toThrow(RangeError);
  });
});

describe('dates', () => {
  it('keeps late-evening purchases on the same day', () => {
    expect(toDayKey(new Date(2026, 0, 31, 23, 59))).toBe('2026-01-31');
    expect(toDayKey(fromDayKey('2026-03-29'))).toBe('2026-03-29');
  });

  it('finds the first and last day of the month', () => {
    expect(monthBounds(new Date(2028, 1, 10))).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(monthBounds(new Date(2026, 11, 31))).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('writes the date in each language', () => {
    const date = new Date(2026, 7, 2);
    expect(formatFullDate(date, 'en')).toBe('Sunday, August 2, 2026');
    expect(formatFullDate(date, 'fr')).toBe('dimanche 2 août 2026');
    expect(formatFullDate(date, 'ar')).toBe('الأحد 2 غشت 2026');
    expect(formatFullDate(date, 'ary')).toBe('الحد 2 غشت 2026');
  });

  it('lays out the calendar from Monday', () => {
    const grid = monthGrid(2026, 7);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    expect(grid[0].filter(Boolean)).toHaveLength(2);
    expect(grid.flat().filter(Boolean)).toHaveLength(31);
  });
});
