import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useLanguage } from '@/hooks/useLanguage';
import { colors, radius, spacing, textStyle, touchTarget } from '@/theme';

import { AppText } from './AppText';

interface TextFieldProps extends Omit<TextInputProps, 'style' | 'onChange' | 'onChangeText'> {
  label: string;
  value: string;
  onChange: (text: string) => void;
  hint?: string;
  error?: string;
  /** Placed inside the box, after the text. */
  footer?: ReactNode;
}

export function TextField({ label, hint, error, footer, onChange, ...props }: TextFieldProps) {
  const { isRTL } = useLanguage();
  const [focused, setFocused] = useState(false);
  const { fontFamily, fontSize } = textStyle('body', isRTL);
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View style={[styles.box, focused && styles.focused, error ? styles.invalid : null]}>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={hint}
          maxFontSizeMultiplier={1.4}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.dustyRose}
          {...props}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            styles.input,
            props.multiline && styles.multiline,
            { fontFamily, fontSize, textAlign: 'start' },
          ]}
        />
        {footer}
      </View>
      {error ? (
        <AppText variant="caption" color="burgundy" accessibilityRole="alert">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color="textSecondary">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    borderWidth: 1.5,
    borderColor: colors.beige,
    borderRadius: radius.md,
    backgroundColor: colors.white,
  },
  input: {
    flexGrow: 1,
    flexBasis: 110,
    minWidth: 0,
    minHeight: touchTarget,
    borderRadius: radius.md,
    color: colors.brown,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  focused: { borderColor: colors.dustyRose },
  invalid: { borderColor: colors.burgundy },
});
