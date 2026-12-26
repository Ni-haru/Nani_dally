import type { ExpenseType } from '@/features/expenses/types';
import type { ExpenseRepository } from '@/repositories/expenseRepository';
import type { OrderRepository } from '@/repositories/orderRepository';
import { monthBounds, toDayKey } from '@/utils/date';
import type { MinorUnits } from '@/utils/money';

export interface SpendingSummary {
  todayMinor: MinorUnits;
  monthMinor: MinorUnits;
}

export interface DashboardSummary {
  /** Household spending and tailoring spending are never added together here. */
  personal: SpendingSummary;
  business: SpendingSummary;
  activeOrders: number;
  readyOrders: number;
}

export function createDashboardService(expenses: ExpenseRepository, orders: OrderRepository) {
  return {
    async getSummary(now: Date): Promise<DashboardSummary> {
      const today = toDayKey(now);
      const month = monthBounds(now);
      const spending = async (type: ExpenseType): Promise<SpendingSummary> => ({
        todayMinor: await expenses.totalBetween(type, today, today),
        monthMinor: await expenses.totalBetween(type, month.from, month.to),
      });
      return {
        personal: await spending('personal'),
        business: await spending('business'),
        activeOrders: await orders.countByStatus(['pending', 'in_progress']),
        readyOrders: await orders.countByStatus(['ready']),
      };
    },
  };
}
