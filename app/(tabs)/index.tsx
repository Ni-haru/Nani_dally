import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ActionTile } from '@/components/ActionTile';
import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Icon, type IconName } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Loaded } from '@/components/Loaded';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { StitchedCard } from '@/components/StitchedCard';
import { useLanguage } from '@/hooks/useLanguage';
import { useLoad } from '@/hooks/useLoad';
import { useFormat } from '@/hooks/useFormat';
import type { DashboardSummary, SpendingSummary } from '@/services/dashboardService';
import { colors, radius, spacing } from '@/theme';
import { formatFullDate } from '@/utils/date';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { profile, services } = useApp();
  const router = useRouter();
  const summary = useLoad(useCallback(() => services.dashboard.getSummary(new Date()), [services]));

  return (
    <Screen
      title={
        profile.ownerName ? t('home.welcomeName', { name: profile.ownerName }) : t('home.welcome')
      }
      subtitle={formatFullDate(new Date(), language)}
      action={
        <IconButton
          icon="settings"
          label={t('settings.title')}
          onPress={() => router.push('/settings')}
        />
      }
    >
      <Loaded state={summary}>{(data) => <Summary summary={data} />}</Loaded>

      <Section title={t('home.quickActions')}>
        <View style={styles.tiles}>
          <ActionTile
            icon="shopping-basket"
            label={t('expenses.add')}
            onPress={() => router.push('/expenses/edit')}
          />
          <ActionTile
            icon="user-plus"
            label={t('clients.add')}
            onPress={() => router.push('/clients/edit')}
          />
          <ActionTile
            icon="scissors"
            label={t('creations.add')}
            onPress={() => router.push('/creations/edit')}
          />
          <ActionTile
            icon="clipboard-list"
            label={t('orders.view')}
            onPress={() => router.push('/orders')}
          />
        </View>
      </Section>
    </Screen>
  );
}

function Summary({ summary }: { summary: DashboardSummary }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <>
      <StitchedCard>
        <Spending title={t('home.personalToday')} spending={summary.personal} />
      </StitchedCard>
      <View style={styles.business}>
        <Spending title={t('home.businessToday')} spending={summary.business} light />
      </View>
      <View style={styles.tiles}>
        <OrderCount
          icon="spool"
          count={summary.activeOrders}
          label={t('home.activeOrders')}
          onPress={() => router.push('/orders?show=active')}
        />
        <OrderCount
          icon="package-check"
          count={summary.readyOrders}
          label={t('home.readyOrders')}
          onPress={() => router.push('/orders?show=ready')}
        />
      </View>
    </>
  );
}

interface SpendingProps {
  title: string;
  spending: SpendingSummary;
  /** On a light card instead of the burgundy one. */
  light?: boolean;
}

function Spending({ title, spending, light = false }: SpendingProps) {
  const { t } = useTranslation();
  const { money, ryal } = useFormat();
  const main = light ? 'burgundy' : 'white';
  const soft = light ? 'brown' : 'beige';
  const todayRyal = ryal(spending.todayMinor);
  const monthRyal = ryal(spending.monthMinor);
  return (
    <>
      <AppText variant="label" color={soft}>
        {title}
      </AppText>
      <AppText
        variant={light ? 'title' : 'amount'}
        color={main}
        adjustsFontSizeToFit
        numberOfLines={1}
      >
        {money(spending.todayMinor)}
      </AppText>
      {todayRyal ? <AppText color={soft}>{todayRyal}</AppText> : null}
      <View style={[styles.month, light && styles.monthLight]}>
        <AppText color={soft} style={styles.flex}>
          {t('home.monthExpenses')}
        </AppText>
        <View>
          <AppText variant="heading" color={main} align="end">
            {money(spending.monthMinor)}
          </AppText>
          {monthRyal ? (
            <AppText variant="caption" color={soft} align="end">
              {monthRyal}
            </AppText>
          ) : null}
        </View>
      </View>
    </>
  );
}

interface OrderCountProps {
  icon: IconName;
  count: number;
  label: string;
  onPress: () => void;
}

function OrderCount({ icon, count, label, onPress }: OrderCountProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.count}>
      <View style={styles.countRow}>
        <AppText variant="amount" color="burgundy" style={styles.flex}>
          {count}
        </AppText>
        <Icon name={icon} size={28} color="dustyRose" />
      </View>
      <AppText>{label}</AppText>
    </Pressable>
  );
}

const card = {
  backgroundColor: colors.white,
  borderRadius: radius.lg,
  borderWidth: 1,
  borderColor: colors.beige,
  padding: spacing.lg,
} as const;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  business: { ...card, paddingHorizontal: spacing.xl },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  count: { ...card, flexGrow: 1, flexBasis: '45%' },
  countRow: { flexDirection: 'row', alignItems: 'center' },
  month: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.burgundyLight,
  },
  monthLight: { borderTopColor: colors.beige },
});
