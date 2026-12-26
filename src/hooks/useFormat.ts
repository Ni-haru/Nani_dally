import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { standardMeasurements, type Measurement } from '@/features/clients/types';
import { categoryKeys } from '@/features/expenses/categories';
import type { Category } from '@/features/expenses/types';
import { standardUnits } from '@/features/materials/types';
import { formatFullDate, formatShortDate, fromDayKey, type DayKey } from '@/utils/date';
import { formatMoney, formatRyal, type MinorUnits } from '@/utils/money';

import { useLanguage } from './useLanguage';

/** Turns stored values into words, in her language. */
export function useFormat() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { ryal } = useApp();

  const category = (key: string | null, name: string | null): string => {
    const known = categoryKeys.find((item) => item === key);
    return known ? t(`categories.${known}`) : (name ?? t('categories.none'));
  };
  const unit = (value: string): string => {
    const known = standardUnits.find((item) => item === value);
    if (known) return t(`units.${known}`);
    return value === 'cm' ? t('measurements.cm') : value;
  };

  return {
    money: (amount: MinorUnits) => formatMoney(amount, language),
    /** The same amount in Moroccan ryal, or `null` when she turned that off. */
    ryal: (amount: MinorUnits) => (ryal.shown ? formatRyal(amount, ryal.rate, language) : null),
    date: (day: DayKey) => formatShortDate(day, language),
    fullDate: (day: DayKey) => formatFullDate(fromDayKey(day), language),
    category,
    categoryOptions: (list: Category[]) =>
      list.map(({ id, translationKey, name }) => ({ id, title: category(translationKey, name) })),
    unit,
    quantity: (amount: number, unitName: string) => `${amount} ${unit(unitName)}`,
    measurement(item: Pick<Measurement, 'standardType' | 'customName'>): string {
      const known = standardMeasurements.find((type) => type === item.standardType);
      return known ? t(`measurements.${known}`) : (item.customName ?? '');
    },
    /** Household spending and tailoring spending, which are kept apart everywhere. */
    areas: [
      { value: 'personal' as const, label: t('expenses.personal') },
      { value: 'business' as const, label: t('expenses.business') },
    ],
  };
}
