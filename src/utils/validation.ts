import { z } from 'zod';

/** What can be wrong with a field. Each one has a translated sentence. */
export type FormErrorKey =
  | 'required'
  | 'number'
  | 'positive'
  | 'tooLong'
  | 'discount'
  | 'oneMeasurement'
  | 'design'
  | 'rate';

const key = (value: FormErrorKey) => value;

export const requiredText = z
  .string()
  .trim()
  .min(1, key('required'))
  .max(120, key('tooLong'));

/** An empty box is saved as nothing at all, not as empty text. */
export const optionalText = z
  .string()
  .trim()
  .max(2000, key('tooLong'))
  .transform((text) => text || null);

/** `null` is an empty field and `NaN` is unreadable text. */
export const optionalNumber = z.number({ error: key('number') }).nullable();

export const requiredNumber = optionalNumber.transform((value, context) => {
  if (value !== null) return value;
  context.addIssue({ code: 'custom', message: key('required') });
  return z.NEVER;
});

export const positiveNumber = requiredNumber.refine((value) => value > 0, key('positive'));

/** Empty counts as zero, for costs that are often not there. */
export const numberOrZero = optionalNumber.transform((value) => value ?? 0);

export const photoName = z.string().nullable();
export const day = z.string();
