import type { ExpenseDraft } from '@/features/expenses/types';
import type { ExpenseRepository } from '@/repositories/expenseRepository';
import { RuleError } from '@/utils/ruleError';

export function createExpenseService(expenses: ExpenseRepository) {
  /** An expense made by a material purchase is changed from the material. */
  const assertEditable = async (id: string) => {
    if ((await expenses.get(id))?.materialId) throw new RuleError('purchaseExpense');
  };
  return {
    list: expenses.list,
    get: expenses.get,
    create: (draft: ExpenseDraft) => expenses.create(draft),
    async update(id: string, draft: ExpenseDraft): Promise<void> {
      await assertEditable(id);
      await expenses.update(id, draft);
    },
    async remove(id: string): Promise<void> {
      await assertEditable(id);
      await expenses.remove(id);
    },
  };
}
