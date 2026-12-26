import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';

import { AppText } from './AppText';

export function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View style={styles.section}>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </View>
  );
}

interface FactProps {
  label: string;
  value: string;
  detail?: string | null;
  /** For the line that matters most. */
  strong?: boolean;
}

/** A label with its value at the other end of the line. */
export function Fact({ label, value, detail, strong = false }: FactProps) {
  return (
    <View style={styles.fact}>
      <AppText variant={strong ? 'heading' : 'body'} style={styles.label}>
        {label}
      </AppText>
      <View style={styles.value}>
        <AppText variant={strong ? 'heading' : 'label'} color="burgundy" align="end">
          {value}
        </AppText>
        {detail ? (
          <AppText variant="caption" align="end">
            {detail}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

export const Divider = () => <View style={styles.divider} />;

const styles = StyleSheet.create({
  section: { gap: spacing.md, marginTop: spacing.sm },
  fact: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  label: { flex: 1 },
  value: { maxWidth: '60%' },
  divider: { height: 1, marginVertical: spacing.sm, backgroundColor: colors.beige },
});
