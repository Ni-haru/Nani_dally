import type { DayKey } from '@/utils/date';
import type { MinorUnits } from '@/utils/money';

export type ExpenseType = 'personal' | 'business';
export type CategoryScope = ExpenseType | 'material';

export interface Category {
  id: string;
  scope: CategoryScope;
  /** Built-in categories are translated from this key. */
  translationKey: string | null;
  /** Categories she added herself. */
  name: string | null;
}

export interface ExpenseDraft {
  description: string;
  amountMinor: MinorUnits;
  spentOn: DayKey;
  spentTime: string;
  type: ExpenseType;
  categoryId: string | null;
  receiptPath: string | null;
  notes: string | null;
}

export interface Expense extends ExpenseDraft {
  id: string;
  /** Set when the expense was created by buying a material. */
  materialId: string | null;
  categoryKey: string | null;
  categoryName: string | null;
}

export interface ExpenseFilter {
  from: DayKey;
  to: DayKey;
  type?: ExpenseType;
  categoryId?: string | null;
  search?: string;
}
