import { StyleSheet, View } from 'react-native';

import { useFormat } from '@/hooks/useFormat';
import { colors, radius, spacing } from '@/theme';
import type { MinorUnits } from '@/utils/money';

import { AppText } from './AppText';

interface BarListProps {
  items: { key: string; label: string; amount: MinorUnits }[];
}

/** A simple chart: every bar carries its name and amount, so nothing is guessed. */
export function BarList({ items }: BarListProps) {
  const { money, ryal } = useFormat();
  const largest = Math.max(1, ...items.map(({ amount }) => amount));
  return (
    <View style={styles.list}>
      {items.map(({ key, label, amount }) => (
        <View key={key} accessible accessibilityLabel={`${label}, ${money(amount)}`}>
          <View style={styles.text}>
            <AppText style={styles.label}>{label}</AppText>
            <AppText variant="label" align="end">
              {money(amount)}
            </AppText>
          </View>
          {ryal(amount) ? (
            <AppText variant="caption" align="end">
              {ryal(amount)}
            </AppText>
          ) : null}
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${(amount / largest) * 100}%` }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.lg },
  text: { flexDirection: 'row', gap: spacing.md },
  label: { flex: 1 },
  track: {
    height: 12,
    marginTop: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.cream,
  },
  bar: {
    height: 12,
    minWidth: 4,
    borderStartStartRadius: 0,
    borderStartEndRadius: 4,
    borderEndEndRadius: 4,
    backgroundColor: colors.dustyRose,
  },
});
