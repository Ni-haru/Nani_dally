import type { DayKey } from '@/utils/date';
import type { MinorUnits } from '@/utils/money';

export const standardUnits = ['meter', 'centimeter', 'piece', 'roll', 'pack'] as const;

export interface MaterialDraft {
  name: string;
  categoryId: string | null;
  photoPath: string | null;
  /** One of `standardUnits`, or a unit she typed. */
  unit: string;
  quantity: number;
  notes: string | null;
}

export interface Material extends MaterialDraft {
  id: string;
  categoryKey: string | null;
  categoryName: string | null;
  /** Average price of one unit over all purchases, before rounding. */
  averageCostMinor: number | null;
}

export interface PurchaseDraft {
  quantity: number;
  totalMinor: MinorUnits;
  supplier: string | null;
  purchasedOn: DayKey;
  notes: string | null;
  /** Off when she already wrote this purchase down in her expenses. */
  addToExpenses: boolean;
}

export interface Purchase extends Omit<PurchaseDraft, 'addToExpenses'> {
  id: string;
}

export interface MaterialUse {
  creationId: string;
  creationName: string;
  quantity: number;
  usedOn: DayKey;
}
