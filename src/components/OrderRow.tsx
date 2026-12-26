import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { isFullyPaid, isLate, remainingBalance } from '@/features/orders/balance';
import type { OrderSummary } from '@/features/orders/types';
import { useFormat } from '@/hooks/useFormat';
import { colors, radius, spacing } from '@/theme';
import { toDayKey } from '@/utils/date';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';

export function OrderRow({ order }: { order: OrderSummary }) {
  const { t } = useTranslation();
  const { money, date } = useFormat();
  const router = useRouter();
  const late = isLate(order, toDayKey(new Date()));
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/orders/${order.id}`)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.line}>
        <View style={styles.fill}>
          <AppText variant="heading">{order.clientName}</AppText>
          <AppText numberOfLines={2}>{order.creationName ?? order.description}</AppText>
        </View>
        <StatusBadge status={order.status} />
      </View>
      {order.dueOn ? (
        <View style={styles.date}>
          <Icon name={late ? 'circle-alert' : 'calendar'} size={18} color="burgundy" />
          <AppText variant={late ? 'label' : 'body'} color={late ? 'burgundy' : 'brown'}>
            {`${late ? t('orders.late') : t('orders.due')} ${date(order.dueOn)}`}
          </AppText>
        </View>
      ) : null}
      {order.status === 'cancelled' ? null : (
        <AppText color="burgundy">
          {isFullyPaid(order)
            ? t('orders.paid')
            : `${t('orders.remaining')} ${money(remainingBalance(order))}`}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.beige,
    backgroundColor: colors.white,
  },
  pressed: { backgroundColor: colors.beige },
  line: { flexDirection: 'row', gap: spacing.md },
  fill: { flex: 1 },
  date: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
