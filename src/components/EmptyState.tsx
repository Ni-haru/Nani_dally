import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  text: string;
}

export function EmptyState({ icon, title, text, children }: PropsWithChildren<EmptyStateProps>) {
  return (
    <View style={styles.container}>
      <View style={styles.patch}>
        <Icon name={icon} size={48} />
      </View>
      <AppText variant="title" align="center">
        {title}
      </AppText>
      <AppText align="center">{text}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
  },
  patch: {
    width: 120,
    height: 120,
    marginBottom: spacing.sm,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dustyRose,
  },
});
