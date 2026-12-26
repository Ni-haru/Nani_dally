import { containing, insertRecord, softDelete, updateRecord } from '@/database/records';
import type { Database, SqlValue } from '@/database/types';
import type { Expense, ExpenseDraft, ExpenseFilter, ExpenseType } from '@/features/expenses/types';
import type { DayKey } from '@/utils/date';
import { newId } from '@/utils/id';
import type { MinorUnits } from '@/utils/money';

const SELECT = `
SELECT e.id, e.description, e.amount_minor AS amountMinor, e.spent_on AS spentOn,
  e.spent_time AS spentTime, e.expense_type AS type, e.category_id AS categoryId,
  e.receipt_path AS receiptPath, e.notes, p.material_id AS materialId,
  c.translation_key AS categoryKey, c.name AS categoryName
FROM expenses e
LEFT JOIN categories c ON c.id = e.category_id
LEFT JOIN material_purchases p ON p.id = e.material_purchase_id`;

const toRow = ({ type, ...draft }: ExpenseDraft) => ({ ...draft, expenseType: type });

export interface CategoryTotal {
  type: ExpenseType;
  categoryId: string | null;
  categoryKey: string | null;
  categoryName: string | null;
  totalMinor: MinorUnits;
}

export function createExpenseRepository(db: Database) {
  return {
    list({ from, to, type, categoryId, search }: ExpenseFilter): Promise<Expense[]> {
      const where = ['e.deleted_at IS NULL', 'e.spent_on BETWEEN ? AND ?'];
      const params: SqlValue[] = [from, to];
      if (type) {
        where.push('e.expense_type = ?');
        params.push(type);
      }
      if (categoryId) {
        where.push('e.category_id = ?');
        params.push(categoryId);
      }
      if (search?.trim()) {
        where.push("(e.description LIKE ? ESCAPE '\\' OR e.notes LIKE ? ESCAPE '\\')");
        params.push(containing(search), containing(search));
      }
      return db.getAll(
        `${SELECT} WHERE ${where.join(' AND ')}
         ORDER BY e.spent_on DESC, e.spent_time DESC, e.created_at DESC`,
        params,
      );
    },

    get: (id: string) =>
      db.getFirst<Expense>(`${SELECT} WHERE e.id = ? AND e.deleted_at IS NULL`, [id]),

    async create(draft: ExpenseDraft, materialPurchaseId: string | null = null): Promise<string> {
      const id = newId();
      await insertRecord(db, 'expenses', {
        id,
        ...toRow(draft),
        materialPurchaseId,
      });
      return id;
    },

    update: (id: string, draft: ExpenseDraft) => updateRecord(db, 'expenses', id, toRow(draft)),

    remove: (id: string) => softDelete(db, 'expenses', id),

    async removeForPurchase(purchaseId: string): Promise<void> {
      const row = await db.getFirst<{ id: string }>(
        'SELECT id FROM expenses WHERE material_purchase_id = ?',
        [purchaseId],
      );
      if (row) await softDelete(db, 'expenses', row.id);
    },

    /** Total of one kind of expense between two days, both included. */
    async totalBetween(type: ExpenseType, from: DayKey, to: DayKey): Promise<MinorUnits> {
      const row = await db.getFirst<{ total: number }>(
        `SELECT COALESCE(SUM(amount_minor), 0) AS total FROM expenses
         WHERE deleted_at IS NULL AND currency = 'MAD' AND expense_type = ?
           AND spent_on BETWEEN ? AND ?`,
        [type, from, to],
      );
      return row?.total ?? 0;
    },

    totalsByCategory: (from: DayKey, to: DayKey) =>
      db.getAll<CategoryTotal>(
        `SELECT e.expense_type AS type, e.category_id AS categoryId, c.translation_key AS categoryKey, c.name AS categoryName,
           SUM(e.amount_minor) AS totalMinor
         FROM expenses e LEFT JOIN categories c ON c.id = e.category_id
         WHERE e.deleted_at IS NULL AND e.currency = 'MAD' AND e.spent_on BETWEEN ? AND ?
         GROUP BY e.expense_type, e.category_id
         ORDER BY totalMinor DESC`,
        [from, to],
      ),
  };
}

export type ExpenseRepository = ReturnType<typeof createExpenseRepository>;
