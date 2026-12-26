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
