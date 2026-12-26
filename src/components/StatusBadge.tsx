import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { CreationStatus } from '@/features/creations/types';
import type { OrderStatus } from '@/features/orders/types';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

const icons: Record<CreationStatus | OrderStatus, IconName> = {
  pending: 'clock',
  in_progress: 'spool',
  ready: 'package-check',
  delivered: 'circle-check',
  cancelled: 'x',
  available: 'store',
  sold: 'circle-check',
};

/** An icon and a word, so the status never depends on a color alone. */
export function StatusBadge({ status }: { status: CreationStatus | OrderStatus }) {
  const { t } = useTranslation();
  const highlighted = status === 'ready' || status === 'available';
  return (
    <View style={[styles.badge, highlighted && styles.highlighted]}>
      <Icon name={icons[status]} size={16} color={highlighted ? 'white' : 'burgundy'} />
      <AppText variant="caption" color={highlighted ? 'white' : 'brown'}>
        {t(`status.${status}`)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.beige,
  },
  highlighted: { backgroundColor: colors.burgundy },
});
