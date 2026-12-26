import type { DayKey } from '@/utils/date';
import type { MinorUnits } from '@/utils/money';

export const creationStatuses = ['in_progress', 'available', 'sold'] as const;
export type CreationStatus = (typeof creationStatuses)[number];

export interface UsedMaterial {
  /** `null` for something typed by hand that is not in the materials list. */
  materialId: string | null;
  name: string;
  quantity: number;
  unit: string;
  costMinor: MinorUnits;
}

export interface ExtraCost {
  label: string;
  costMinor: MinorUnits;
}

export interface PriceInput {
  materials: UsedMaterial[];
  extras: ExtraCost[];
  laborMinor: MinorUnits;
  sellingPriceMinor: MinorUnits | null;
  discountMinor: MinorUnits;
  deliveryMinor: MinorUnits;
}

export interface CreationDraft extends PriceInput {
  name: string;
  description: string | null;
  createdOn: DayKey;
  status: CreationStatus;
  soldOn: DayKey | null;
  notes: string | null;
  photos: string[];
}

export interface Creation extends CreationDraft {
  id: string;
}

/** What the gallery shows. Contains no costs. */
export interface CreationSummary {
  id: string;
  name: string;
  description: string | null;
  status: CreationStatus;
  photo: string | null;
  /** Price after the discount. */
  priceMinor: MinorUnits | null;
}
