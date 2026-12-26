import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import type { ExpenseType } from '@/features/expenses/types';
import { remainingBalance } from '@/features/orders/balance';
import { useFormat } from '@/hooks/useFormat';
import { useLanguage } from '@/hooks/useLanguage';
import { shareFile } from '@/storage/sharing';
import type { DayRange } from '@/utils/date';

import { toCsv } from './csv';

/** Tables for Excel or an accountant. Personal and business go in separate files. */
export function useExport() {
  const { t } = useTranslation();
  const format = useFormat();
  const { language } = useLanguage();
  const { services } = useApp();

  const share = async (name: string, rows: Parameters<typeof toCsv>[0]) => {
    const fileName = `${name}.csv`;
    const uri = await services.exportText(fileName, toCsv(rows, language));
    await shareFile(uri, 'text/csv', fileName);
  };
  const withCurrency = (label: string) => `${label} (${t('common.currency')})`;

  return {
    async exportExpenses(type: ExpenseType, { from, to }: DayRange): Promise<void> {
      const expenses = await services.expenses.list({ from, to, type });
      await share(`${type === 'personal' ? 'personal' : 'tailoring'}-expenses-${from}-${to}`, [
        [
          t('common.date'),
          t('expenses.description'),
          t('expenses.category'),
          withCurrency(t('expenses.amount')),
          t('common.notes'),
        ],
        ...expenses.map((expense) => [
          expense.spentOn,
          expense.description,
          format.category(expense.categoryKey, expense.categoryName),
          { minor: expense.amountMinor },
          expense.notes,
        ]),
      ]);
    },

    async exportOrders({ from, to }: DayRange): Promise<void> {
      const orders = (await services.orders.list()).filter(
        ({ orderedOn }) => orderedOn >= from && orderedOn <= to,
      );
      await share(`orders-${from}-${to}`, [
        [
          t('orders.orderedOn'),
          t('orders.reference'),
          t('orders.client'),
          t('orders.creation'),
          withCurrency(t('orders.agreedPrice')),
          withCurrency(t('payments.received')),
          withCurrency(t('orders.remaining')),
          t('orders.status'),
        ],
        ...orders.map((order) => [
          order.orderedOn,
          order.reference,
          order.clientName,
          order.creationName ?? order.description,
          { minor: order.agreedPriceMinor },
          { minor: order.paidMinor },
          { minor: order.status === 'cancelled' ? 0 : remainingBalance(order) },
          t(`status.${order.status}`),
        ]),
      ]);
    },
  };
}
