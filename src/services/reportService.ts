import type { ExpenseType } from '@/features/expenses/types';
import type { CategoryTotal, ExpenseRepository } from '@/repositories/expenseRepository';
import type { OrderRepository } from '@/repositories/orderRepository';
import type { ReportRepository, Sale } from '@/repositories/reportRepository';
import type { DayRange } from '@/utils/date';
import type { MinorUnits } from '@/utils/money';

export interface Report {
  expensesMinor: MinorUnits;
  expensesByType: Record<ExpenseType, MinorUnits>;
  expensesByCategory: CategoryTotal[];
  /** Delivered orders and pieces sold directly, whether or not they are paid. */
  salesMinor: MinorUnits;
  /** Cash that really came in. */
  receivedMinor: MinorUnits;
  /** Still owed by clients today, not only in this period. */
  outstandingMinor: MinorUnits;
  /** Production cost of the sales whose cost is known. */
  productionMinor: MinorUnits;
  /** Profit on those same sales only. */
  profitMinor: MinorUnits;
  /** Sales left out of the profit, because no cost was written down. */
  salesWithoutCost: number;
  completedOrders: number;
  activeOrders: number;
}

const sum = <Item>(items: Item[], value: (item: Item) => number) =>
  items.reduce((total, item) => total + value(item), 0);

type SaleWithCost = Sale & { costMinor: MinorUnits };

export function createReportService(
  reports: ReportRepository,
  expenses: ExpenseRepository,
  orders: OrderRepository,
) {
  return {
    async getReport(range: DayRange): Promise<Report> {
      const [byCategory, delivered, direct, payments, outstandingMinor, activeOrders] =
        await Promise.all([
          expenses.totalsByCategory(range.from, range.to),
          reports.deliveredOrders(range),
          reports.directSales(range),
          reports.paymentsReceived(range),
          reports.outstanding(),
          orders.countByStatus(['pending', 'in_progress', 'ready']),
        ]);
      const sales = [...delivered, ...direct];
      const costed = sales.filter((sale): sale is SaleWithCost => sale.costMinor !== null);
      const ofType = (type: ExpenseType) =>
        sum(
          byCategory.filter((row) => row.type === type),
          (row) => row.totalMinor,
        );
      const productionMinor = sum(costed, (sale) => sale.costMinor);
      return {
        expensesMinor: sum(byCategory, (row) => row.totalMinor),
        expensesByType: { personal: ofType('personal'), business: ofType('business') },
        expensesByCategory: byCategory,
        salesMinor: sum(sales, (sale) => sale.priceMinor),
        receivedMinor: payments + sum(direct, (sale) => sale.priceMinor),
        outstandingMinor,
        productionMinor,
        profitMinor: sum(costed, (sale) => sale.priceMinor) - productionMinor,
        salesWithoutCost: sales.length - costed.length,
        completedOrders: delivered.length,
        activeOrders,
      };
    },
  };
}
