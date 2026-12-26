import { translations } from '@/i18n';
import type { Language } from '@/i18n/languages';

/**
 * Money is always a whole number of centimes (12.50 MAD is 1250), because
 * decimal numbers lose centimes when they are added up.
 */
export type MinorUnits = number;

const NBSP = '\u00A0';

export function formatMoney(amount: MinorUnits, language: Language): string {
  if (!Number.isInteger(amount)) {
    throw new RangeError(`Money must be a whole number of centimes, got ${amount}`);
  }
  const absolute = Math.abs(amount);
  const units = String(Math.floor(absolute / 100));
  const cents = absolute % 100;
  const thousands = language === 'en' ? ',' : NBSP;
  const decimal = language === 'en' ? '.' : ',';
  const grouped = units.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  const decimals = cents === 0 ? '' : decimal + String(cents).padStart(2, '0');
  const sign = amount < 0 ? '-' : '';
  return `${sign}${grouped}${decimals}${NBSP}${translations[language].common.currency}`;
}

/**
 * The Moroccan ryal is a way of counting, not a currency of its own: many
 * people say 200 ryal for 10 MAD. Amounts are always saved in MAD, and ryal is
 * only used to type and show them. A new rate therefore never changes what was
 * saved.
 */
export interface RyalSettings {
  shown: boolean;
  /** How many Moroccan ryal make 1 MAD. */
  rate: number;
}

export const DEFAULT_RYAL_RATE = 20;

export const isRyalRate = (rate: number) => Number.isInteger(rate) && rate >= 1 && rate <= 1000;

export const toRyal = (amount: MinorUnits, rate: number) => Math.round((amount * rate) / 100);

export const fromRyal = (ryal: number, rate: number): MinorUnits => Math.round((ryal * 100) / rate);

export function formatRyal(amount: MinorUnits, rate: number, language: Language): string {
  const ryal = toRyal(amount, rate);
  const grouped = String(Math.abs(ryal)).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    language === 'en' ? ',' : NBSP,
  );
  return `${ryal < 0 ? '-' : ''}${grouped}${NBSP}${translations[language].common.ryal}`;
}
