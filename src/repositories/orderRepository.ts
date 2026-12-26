import type { Database } from '@/database/types';

export type OrderStatus = 'pending' | 'in_progress' | 'ready' | 'delivered' | 'cancelled';

export function createOrderRepository(db: Database) {
  return {
    async countByStatus(statuses: OrderStatus[]): Promise<number> {
      const placeholders = statuses.map(() => '?').join(', ');
      const row = await db.getFirst<{ total: number }>(
        `SELECT COUNT(*) AS total FROM orders
         WHERE deleted_at IS NULL AND status IN (${placeholders})`,
        statuses,
      );
      return row?.total ?? 0;
    },
  };
}

export type OrderRepository = ReturnType<typeof createOrderRepository>;
