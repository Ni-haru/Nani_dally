import { z } from 'zod';

import { orderStatuses } from '@/features/orders/types';
import {
  day,
  optionalNumber,
  optionalText,
  positiveNumber,
  requiredNumber,
  type FormErrorKey,
} from '@/utils/validation';

export const orderSchema = z
  .object({
    clientId: z.string().nullable(),
    creationId: z.string().nullable(),
    description: optionalText,
    photos: z.array(z.string()),
    measurementSessionId: z.string().nullable(),
    agreedPriceMinor: requiredNumber,
    depositMinor: optionalNumber,
    orderedOn: day,
    dueOn: z.string().nullable(),
    status: z.enum(orderStatuses),
    notes: optionalText,
  })
  .transform((order, context) => {
    if (order.clientId === null) {
      const message: FormErrorKey = 'required';
      context.addIssue({ code: 'custom', path: ['clientId'], message });
      return z.NEVER;
    }
    if (order.creationId === null && order.description === null) {
      const message: FormErrorKey = 'design';
      context.addIssue({ code: 'custom', path: ['description'], message });
      return z.NEVER;
    }
    return { ...order, clientId: order.clientId };
  });

export const paymentSchema = z.object({
  amountMinor: positiveNumber,
  paidOn: day,
  notes: optionalText,
});
