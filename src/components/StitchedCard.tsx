import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

/** The app's signature: a burgundy patch with a line of stitches around it. */
export function StitchedCard({ children }: PropsWithChildren) {
  return (
    <View style={styles.patch}>
      <View style={styles.stitches}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  patch: { backgroundColor: colors.burgundy, borderRadius: radius.lg, padding: spacing.sm },
  stitches: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dustyRose,
    borderRadius: radius.lg - spacing.sm,
    padding: spacing.lg,
  },
});
