import type { ExpenseRepository } from '@/repositories/expenseRepository';
import type { OrderRepository } from '@/repositories/orderRepository';
import { monthBounds, toDayKey } from '@/utils/date';
import type { MinorUnits } from '@/utils/money';

export interface DashboardSummary {
  todayExpenses: MinorUnits;
  monthExpenses: MinorUnits;
  activeOrders: number;
  readyOrders: number;
}

export function createDashboardService(expenses: ExpenseRepository, orders: OrderRepository) {
  return {
    async getSummary(now: Date): Promise<DashboardSummary> {
      const today = toDayKey(now);
      const month = monthBounds(now);
      const [todayExpenses, monthExpenses, activeOrders, readyOrders] = await Promise.all([
        expenses.totalBetween(today, today),
        expenses.totalBetween(month.from, month.to),
        orders.countByStatus(['pending', 'in_progress']),
        orders.countByStatus(['ready']),
      ]);
      return { todayExpenses, monthExpenses, activeOrders, readyOrders };
    },
  };
}

export type DashboardService = ReturnType<typeof createDashboardService>;
