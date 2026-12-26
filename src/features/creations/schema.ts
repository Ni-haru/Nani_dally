import { z } from 'zod';

import {
  day,
  numberOrZero,
  optionalNumber,
  optionalText,
  positiveNumber,
  requiredNumber,
  requiredText,
  type FormErrorKey,
} from '@/utils/validation';

import { creationStatuses, type PriceInput } from './types';

export const priceSchema = z
  .object({
    materials: z.array(
      z.object({
        materialId: z.string().nullable(),
        name: requiredText,
        quantity: positiveNumber,
        unit: z.string(),
        costMinor: requiredNumber,
      }),
    ),
    extras: z.array(z.object({ label: requiredText, costMinor: requiredNumber })),
    laborMinor: numberOrZero,
    sellingPriceMinor: optionalNumber,
    discountMinor: numberOrZero,
    deliveryMinor: numberOrZero,
  })
  .refine((price) => price.discountMinor <= (price.sellingPriceMinor ?? 0), {
    path: ['discountMinor'],
    message: 'discount' satisfies FormErrorKey,
  });

const detailsSchema = z
  .object({
    name: requiredText,
    description: optionalText,
    createdOn: day,
    status: z.enum(creationStatuses),
    soldOn: day,
    notes: optionalText,
    photos: z.array(z.string()),
  })
  .transform((details) => ({
    ...details,
    soldOn: details.status === 'sold' ? details.soldOn : null,
  }));

export const creationSchema = z.intersection(priceSchema, detailsSchema);

export type PriceForm = z.input<typeof priceSchema>;

export const emptyPrice: PriceForm = {
  materials: [],
  extras: [],
  laborMinor: null,
  sellingPriceMinor: null,
  discountMinor: null,
  deliveryMinor: null,
};

/** The form as numbers, while she is still typing: unfinished fields count as 0. */
export function toPriceInput(form: PriceForm): PriceInput {
  const amount = (value: number | null) => (value === null || Number.isNaN(value) ? 0 : value);
  return {
    materials: form.materials.map((item) => ({
      ...item,
      quantity: amount(item.quantity),
      costMinor: amount(item.costMinor),
    })),
    extras: form.extras.map((item) => ({ ...item, costMinor: amount(item.costMinor) })),
    laborMinor: amount(form.laborMinor),
    sellingPriceMinor: form.sellingPriceMinor === null ? null : amount(form.sellingPriceMinor),
    discountMinor: amount(form.discountMinor),
    deliveryMinor: amount(form.deliveryMinor),
  };
}
