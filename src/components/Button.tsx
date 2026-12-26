import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { colors, radius, spacing, touchTarget, type ColorName } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  busy = false,
  disabled = false,
}: ButtonProps) {
  const isPrimary = variant === 'primary';
  const contentColor: ColorName = isPrimary ? 'white' : 'burgundy';
  const inactive = busy || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isPrimary ? styles.primary : styles.secondary,
        pressed && (isPrimary ? styles.primaryPressed : styles.secondaryPressed),
        inactive && styles.inactive,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={colors[contentColor]} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={22} color={contentColor} /> : null}
          <AppText variant="label" color={contentColor} align="center" style={styles.label}>
            {label}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  primary: { backgroundColor: colors.burgundy, borderColor: colors.burgundy },
  primaryPressed: { backgroundColor: colors.burgundyLight },
  secondary: { backgroundColor: colors.white, borderColor: colors.dustyRose },
  secondaryPressed: { backgroundColor: colors.beige },
  inactive: { opacity: 0.55 },
  label: { flexShrink: 1 },
});
