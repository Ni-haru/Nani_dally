import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useLanguage } from '@/hooks/useLanguage';
import { colors, radius, spacing, textStyle, touchTarget } from '@/theme';

import { AppText } from './AppText';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  hint?: string;
  error?: string;
}

export function TextField({ label, hint, error, onBlur, onFocus, ...props }: TextFieldProps) {
  const { isRTL } = useLanguage();
  const [focused, setFocused] = useState(false);
  const { fontFamily, fontSize } = textStyle('body', isRTL);
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        maxFontSizeMultiplier={1.4}
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.dustyRose}
        {...props}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          { fontFamily, fontSize, textAlign: 'start' },
          focused && styles.focused,
          error ? styles.invalid : null,
        ]}
      />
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
  input: {
    minHeight: touchTarget,
    borderWidth: 1.5,
    borderColor: colors.beige,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    color: colors.brown,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  focused: { borderColor: colors.dustyRose },
  invalid: { borderColor: colors.burgundy },
});
