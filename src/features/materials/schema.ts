import { z } from 'zod';

import {
  day,
  numberOrZero,
  optionalText,
  photoName,
  positiveNumber,
  requiredNumber,
  requiredText,
} from '@/utils/validation';

export const materialSchema = z.object({
  name: requiredText,
  categoryId: z.string().nullable(),
  photoPath: photoName,
  unit: requiredText,
  quantity: numberOrZero,
  notes: optionalText,
});

export const purchaseSchema = z.object({
  quantity: positiveNumber,
  totalMinor: requiredNumber,
  supplier: optionalText,
  purchasedOn: day,
  notes: optionalText,
  addToExpenses: z.boolean(),
});
