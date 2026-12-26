import type { Language } from '@/i18n/languages';
import type { MinorUnits } from '@/utils/money';

type Cell = string | null | { minor: MinorUnits };

/**
 * A table that Excel opens directly. French and Arabic Excel expect semicolons
 * and decimal commas. The first character tells Excel the text is UTF-8, or
 * Arabic would be unreadable.
 */
export function toCsv(rows: Cell[][], language: Language): string {
  const separator = language === 'en' ? ',' : ';';
  const decimal = language === 'en' ? '.' : ',';
  const write = (cell: Cell): string => {
    if (cell === null) return '';
    if (typeof cell === 'object') {
      return (cell.minor / 100).toFixed(2).replace('.', decimal);
    }
    // Text starting with = + - @ would run as a formula when opened.
    const safe = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
    return /["\n\r,;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return `\uFEFF${rows.map((row) => row.map(write).join(separator)).join('\r\n')}\r\n`;
}
