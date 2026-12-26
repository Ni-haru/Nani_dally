import type { Database } from '@/database/types';
import type { DayRange } from '@/utils/date';
import type { MinorUnits } from '@/utils/money';

const PRODUCTION_COST = `(k.labor_minor
  + (SELECT COALESCE(SUM(cost_minor), 0) FROM creation_materials m WHERE m.creation_id = k.id)
  + (SELECT COALESCE(SUM(cost_minor), 0) FROM creation_expenses x WHERE x.creation_id = k.id))`;

/** Sold without an order, for example to a neighbour who saw it finished. */
const DIRECT_SALE = `k.deleted_at IS NULL AND k.status = 'sold'
  AND k.selling_price_minor IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM order_items i JOIN orders o ON o.id = i.order_id
    WHERE i.creation_id = k.id AND o.deleted_at IS NULL AND o.status <> 'cancelled')`;

export interface Sale {
  priceMinor: MinorUnits;
  /** `null` when the order has no creation, so its cost was never written down. */
  costMinor: MinorUnits | null;
}

export function createReportRepository(db: Database) {
  const total = async (sql: string, params: string[] = []): Promise<MinorUnits> =>
    (await db.getFirst<{ total: number }>(sql, params))?.total ?? 0;

  return {
    deliveredOrders: ({ from, to }: DayRange) =>
      db.getAll<Sale>(
        `SELECT o.agreed_price_minor AS priceMinor,
           CASE WHEN k.id IS NULL THEN NULL ELSE ${PRODUCTION_COST} END AS costMinor
         FROM orders o
         LEFT JOIN order_items i ON i.order_id = o.id
         LEFT JOIN creations k ON k.id = i.creation_id
         WHERE o.deleted_at IS NULL AND o.status = 'delivered' AND o.delivered_on BETWEEN ? AND ?`,
        [from, to],
      ),

    directSales: ({ from, to }: DayRange) =>
      db.getAll<Sale>(
        `SELECT MAX(0, k.selling_price_minor - k.discount_minor) AS priceMinor,
           ${PRODUCTION_COST} AS costMinor
         FROM creations k WHERE ${DIRECT_SALE} AND k.sold_on BETWEEN ? AND ?`,
        [from, to],
      ),

    paymentsReceived: ({ from, to }: DayRange) =>
      total(
        `SELECT COALESCE(SUM(p.amount_minor), 0) AS total
         FROM payments p JOIN orders o ON o.id = p.order_id
         WHERE p.deleted_at IS NULL AND o.deleted_at IS NULL AND p.paid_on BETWEEN ? AND ?`,
        [from, to],
      ),

    /** What clients still owe today, whatever the period. */
    outstanding: () =>
      total(
        `SELECT COALESCE(SUM(MAX(0, o.agreed_price_minor -
           (SELECT COALESCE(SUM(amount_minor), 0) FROM payments p
            WHERE p.order_id = o.id AND p.deleted_at IS NULL))), 0) AS total
         FROM orders o WHERE o.deleted_at IS NULL AND o.status <> 'cancelled'`,
      ),
  };
}

export type ReportRepository = ReturnType<typeof createReportRepository>;
