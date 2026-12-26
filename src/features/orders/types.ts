import type { DayKey } from '@/utils/date';
import type { MinorUnits } from '@/utils/money';

export const orderStatuses = ['pending', 'in_progress', 'ready', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export interface OrderDraft {
  clientId: string;
  creationId: string | null;
  description: string | null;
  photos: string[];
  measurementSessionId: string | null;
  agreedPriceMinor: MinorUnits;
  orderedOn: DayKey;
  dueOn: DayKey | null;
  status: OrderStatus;
  notes: string | null;
}

export interface OrderSummary {
  id: string;
  reference: string;
  clientId: string;
  clientName: string;
  creationId: string | null;
  creationName: string | null;
  description: string | null;
  agreedPriceMinor: MinorUnits;
  paidMinor: MinorUnits;
  orderedOn: DayKey;
  dueOn: DayKey | null;
  status: OrderStatus;
}

export interface PaymentDraft {
  amountMinor: MinorUnits;
  paidOn: DayKey;
  notes: string | null;
}

export interface Payment extends PaymentDraft {
  id: string;
  kind: 'deposit' | 'payment';
}

export interface Order extends OrderDraft, OrderSummary {
  deliveredOn: DayKey | null;
  payments: Payment[];
}
