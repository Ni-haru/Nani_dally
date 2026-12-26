import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm, type DefaultValues, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { useAction } from './useAction';

/**
 * A form that is checked, saved, and then closed.
 * `save` receives clean values, exactly as the schema describes them.
 */
export function useSaveForm<Input extends FieldValues, Output extends FieldValues>(
  schema: z.ZodType<Output, Input>,
  defaultValues: DefaultValues<Input>,
  save: (values: Output) => Promise<unknown>,
  onSaved?: () => void,
) {
  const { t } = useTranslation();
  const router = useRouter();
  const { run, busy } = useAction();
  const form = useForm<Input, unknown, Output>({ resolver: zodResolver(schema), defaultValues });
  const submit = form.handleSubmit(async (values) => {
    if (await run(() => save(values), t('common.saved'))) (onSaved ?? router.back)();
  });
  return { ...form, busy, submit: () => void submit() };
}
