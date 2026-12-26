import { parseQuantity } from '@/utils/numbers';

import { NumberField, type NumberFieldProps } from './NumberField';

export function QuantityField(props: NumberFieldProps) {
  return (
    <NumberField
      {...props}
      parse={parseQuantity}
      toText={(value) => (value === null ? '' : String(value))}
    />
  );
}
