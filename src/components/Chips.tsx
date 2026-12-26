import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';

interface ChipsProps<Value extends string> {
  options: readonly { value: Value; label: string }[];
  /** `null` when nothing is chosen yet. */
  value: Value | null;
  onChange: (value: Value) => void;
  /** Read aloud before the options. */
  label: string;
}

/** Pick one of a few choices, all visible at once. */
export function Chips<Value extends string>({
  options,
  value,
  onChange,
  label,
}: ChipsProps<Value>) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            style={[styles.chip, selected && styles.selected]}
          >
            <AppText variant="label" align="center" color={selected ? 'white' : 'brown'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    flexGrow: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.beige,
    backgroundColor: colors.white,
  },
  selected: { backgroundColor: colors.burgundy, borderColor: colors.burgundy },
});
