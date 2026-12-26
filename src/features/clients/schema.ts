import { z } from 'zod';

import { optionalText, photoName, requiredText } from '@/utils/validation';

export const clientSchema = z.object({
  fullName: requiredText,
  phone: optionalText,
  photoPath: photoName,
  notes: optionalText,
});
