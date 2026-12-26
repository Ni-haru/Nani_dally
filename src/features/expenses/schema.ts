import { z } from 'zod';

import { day, optionalText, photoName, positiveNumber, requiredText } from '@/utils/validation';

export const expenseSchema = z.object({
  description: requiredText,
  amountMinor: positiveNumber,
  spentOn: day,
  spentTime: z.string(),
  type: z.enum(['personal', 'business']),
  categoryId: z.string().nullable(),
  receiptPath: photoName,
  notes: optionalText,
});
