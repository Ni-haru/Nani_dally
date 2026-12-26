import type { Database } from '@/database/types';
import type { DayKey } from '@/utils/date';
import type { MinorUnits } from '@/utils/money';

export function createExpenseRepository(db: Database) {
  return {
    /** Total spent between two days, both included. */
    async totalBetween(from: DayKey, to: DayKey): Promise<MinorUnits> {
      const row = await db.getFirst<{ total: number }>(
        `SELECT COALESCE(SUM(amount_minor), 0) AS total FROM expenses
         WHERE deleted_at IS NULL AND currency = 'MAD' AND spent_on BETWEEN ? AND ?`,
        [from, to],
      );
      return row?.total ?? 0;
    },
  };
}

export type ExpenseRepository = ReturnType<typeof createExpenseRepository>;
