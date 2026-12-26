import type { ComponentType } from 'react';
import {
  useController,
  type Control,
  type FieldPathByValue,
  type FieldValues,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type { FormErrorKey } from '@/utils/validation';

import { Button } from './Button';
import { Chips } from './Chips';
import { DateField } from './DateField';
import { MoneyField } from './MoneyField';
import { PhotoField } from './PhotoField';
import { QuantityField } from './QuantityField';
import { SelectField } from './SelectField';
import { SwitchRow } from './SwitchRow';
import { TextField } from './TextField';
import { TimeField } from './TimeField';

/** Schemas write error keys, such as `required`. This turns them into words. */
export function useErrorText() {
  const { t } = useTranslation();
  return (message: string | undefined) =>
    message ? t(`validation.${message as FormErrorKey}`) : undefined;
}

interface FieldState<Value> {
  value: Value;
  onChange: (value: Value) => void;
  error?: string;
}

/** Makes a version of a field that reads and writes one value of a form. */
function connect<Value, Props extends object>(Field: ComponentType<Props & FieldState<Value>>) {
  return function FormField<Form extends FieldValues, Output>({
    control,
    name,
    onChanged,
    ...props
  }: Props & {
    control: Control<Form, unknown, Output>;
    name: FieldPathByValue<Form, Value>;
    /** For when another field depends on this one. */
    onChanged?: (value: Value) => void;
  }) {
    const { field, fieldState } = useController({ control, name });
    const errorText = useErrorText();
    return (
      <Field
        {...(props as unknown as Props)}
        value={field.value as Value}
        onChange={(value) => {
          field.onChange(value);
          onChanged?.(value);
        }}
        error={errorText(fieldState.error?.message)}
      />
    );
  };
}

type PropsOf<Field> = Field extends (props: infer Props) => unknown
  ? Omit<Props, keyof FieldState<unknown>>
  : never;

export const FormText = connect<string, PropsOf<typeof TextField>>(TextField);
export const FormMoney = connect<number | null, PropsOf<typeof MoneyField>>(MoneyField);
export const FormQuantity = connect<number | null, PropsOf<typeof QuantityField>>(QuantityField);
export const FormDate = connect<string, PropsOf<typeof DateField>>(DateField);
export const FormTime = connect<string, PropsOf<typeof TimeField>>(TimeField);
export const FormSelect = connect<string | null, PropsOf<typeof SelectField>>(SelectField);
export const FormSwitch = connect<boolean, PropsOf<typeof SwitchRow>>(SwitchRow);
export const FormPhotos = connect<string[], PropsOf<typeof PhotoField>>(PhotoField);
export const FormChips = connect<string, PropsOf<typeof Chips<string>>>(Chips);

/** One optional photo. */
export const FormPhoto = connect<string | null, { label: string }>(({ label, value, onChange }) => (
  <PhotoField
    label={label}
    value={value ? [value] : []}
    onChange={(photos) => onChange(photos[0] ?? null)}
  />
));

export function SaveButton({ busy, submit }: { busy: boolean; submit: () => void }) {
  const { t } = useTranslation();
  return <Button label={t('common.save')} busy={busy} onPress={submit} />;
}
