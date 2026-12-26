import type { MinorUnits } from './money';

/** Accepts what people really type: "12,5", "1 200.50" or "١٢٫٥". */
function normalize(text: string): string {
  return text
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\s\u00A0\u202F]/g, '')
    .replace(/[,٫]/g, '.');
}

/** Typed text to centimes, or `null` when it is not an amount. */
export function parseMoney(text: string): MinorUnits | null {
  const match = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(normalize(text));
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

/** Typed text to a quantity with at most 3 decimals, or `null`. */
export function parseQuantity(text: string): number | null {
  const normalized = normalize(text);
  return /^\d{1,7}(\.\d{0,3})?$/.test(normalized) ? Number(normalized) : null;
}

/** Centimes back to editable text: 1250 becomes "12.50", 1200 becomes "12". */
export function moneyToText(amount: MinorUnits | null): string {
  if (amount === null) return '';
  const cents = amount % 100;
  return `${Math.floor(amount / 100)}${cents ? `.${String(cents).padStart(2, '0')}` : ''}`;
}

/** Keeps sums like 0.1 + 0.2 from showing as 0.30000000000000004. */
export const roundQuantity = (value: number) => Math.round(value * 1000) / 1000;
