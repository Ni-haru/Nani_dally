import { useState, type ReactNode } from 'react';

import { TextField } from './TextField';

export interface NumberFieldProps {
  label: string;
  /** `null` when empty, `NaN` when what was typed is not a number. */
  value: number | null;
  onChange: (value: number | null) => void;
  hint?: string;
  error?: string;
  footer?: ReactNode;
}

interface Conversion {
  toText: (value: number | null) => string;
  parse: (text: string) => number | null;
}

/** Keeps the text as typed ("12,") while giving the form a real number. */
export function NumberField({
  value,
  onChange,
  toText,
  parse,
  ...props
}: NumberFieldProps & Conversion) {
  const [text, setText] = useState(() => toText(value));
  const [lastValue, setLastValue] = useState(value);
  // The value was changed by a calculation, not by typing: show the new one.
  if (!Object.is(value, lastValue)) {
    setLastValue(value);
    setText(value !== null && Number.isNaN(value) ? text : toText(value));
  }
  return (
    <TextField
      {...props}
      value={text}
      inputMode="decimal"
      onChange={(next) => {
        const parsed = next.trim() ? (parse(next) ?? NaN) : null;
        setText(next);
        setLastValue(parsed);
        onChange(parsed);
      }}
    />
  );
}
