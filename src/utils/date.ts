import { translations } from '@/i18n';
import type { Language } from '@/i18n/languages';

/**
 * A calendar day as `YYYY-MM-DD` in the phone's own time zone. Days are stored
 * this way so that a purchase made at 23:30 never moves to another day.
 */
export type DayKey = string;

const pad = (value: number) => String(value).padStart(2, '0');

export function toDayKey(date: Date): DayKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromDayKey(key: DayKey): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** First and last day of the month that contains `date`. */
export function monthBounds(date: Date): { from: DayKey; to: DayKey } {
  return {
    from: toDayKey(new Date(date.getFullYear(), date.getMonth(), 1)),
    to: toDayKey(new Date(date.getFullYear(), date.getMonth() + 1, 0)),
  };
}

/** Month and day names come from our translations: phones have no Darija. */
export function formatFullDate(date: Date, language: Language): string {
  const { months, weekdays, full } = translations[language].dates;
  return full
    .replace('{{weekday}}', weekdays[date.getDay()])
    .replace('{{day}}', String(date.getDate()))
    .replace('{{month}}', months[date.getMonth()])
    .replace('{{year}}', String(date.getFullYear()));
}

/** Calendar rows starting on Monday. `null` fills the days outside the month. */
export function monthGrid(year: number, month: number): (Date | null)[][] {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leading = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells: (Date | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, row) => cells.slice(row * 7, row * 7 + 7));
}

export interface DayRange {
  from: DayKey;
  to: DayKey;
}

export type PeriodKind = 'day' | 'week' | 'month' | 'custom';

/** The day, week (from Monday) or month around `date`. */
export function periodRange(kind: Exclude<PeriodKind, 'custom'>, date: Date): DayRange {
  if (kind === 'month') return monthBounds(date);
  if (kind === 'day') return { from: toDayKey(date), to: toDayKey(date) };
  const monday = date.getDate() - ((date.getDay() + 6) % 7);
  return {
    from: toDayKey(new Date(date.getFullYear(), date.getMonth(), monday)),
    to: toDayKey(new Date(date.getFullYear(), date.getMonth(), monday + 6)),
  };
}

export const toTimeKey = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** "26 décembre", with the year only when it is not the current one. */
export function formatShortDate(key: DayKey, language: Language, now = new Date()): string {
  const date = fromDayKey(key);
  const month = translations[language].dates.months[date.getMonth()];
  const day = language === 'en' ? `${month} ${date.getDate()}` : `${date.getDate()} ${month}`;
  return date.getFullYear() === now.getFullYear() ? day : `${day} ${date.getFullYear()}`;
}
