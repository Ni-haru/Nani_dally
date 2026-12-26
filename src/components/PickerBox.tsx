import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing, touchTarget } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface PickerBoxProps {
  label: string;
  text: string;
  onPress: () => void;
  icon?: IconName;
  /** Nothing is chosen yet, so `text` is only a suggestion. */
  empty?: boolean;
  error?: string;
}

/** Looks like a text field, but opens a panel to choose from. */
export function PickerBox({ label, text, onPress, icon, empty, error }: PickerBoxProps) {
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${text}`}
        onPress={onPress}
        style={({ pressed }) => [
          pickerBoxStyle,
          pressed && styles.pressed,
          error ? styles.invalid : null,
        ]}
      >
        {icon ? <Icon name={icon} size={22} color="dustyRose" /> : null}
        <AppText style={styles.text} color={empty ? 'textSecondary' : 'brown'}>
          {text}
        </AppText>
        <Icon name="chevron-down" size={22} color="dustyRose" />
      </Pressable>
      {error ? (
        <AppText variant="caption" color="burgundy" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  box: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.beige,
    borderRadius: radius.md,
    backgroundColor: colors.white,
  },
  pressed: { borderColor: colors.dustyRose },
  invalid: { borderColor: colors.burgundy },
  text: { flex: 1 },
});

export const pickerBoxStyle = styles.box;
