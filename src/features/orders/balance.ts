import type { DayKey } from '@/utils/date';
import type { MinorUnits } from '@/utils/money';

import type { OrderSummary } from './types';

/** Agreed price - total payments received. */
export const remainingBalance = (
  order: Pick<OrderSummary, 'agreedPriceMinor' | 'paidMinor'>,
): MinorUnits => Math.max(0, order.agreedPriceMinor - order.paidMinor);

export const isFullyPaid = (order: Pick<OrderSummary, 'agreedPriceMinor' | 'paidMinor'>) =>
  remainingBalance(order) === 0;

export const isLate = (order: Pick<OrderSummary, 'dueOn' | 'status'>, today: DayKey) =>
  order.dueOn !== null &&
  order.dueOn < today &&
  order.status !== 'delivered' &&
  order.status !== 'cancelled';
