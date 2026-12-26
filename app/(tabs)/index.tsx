import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ActionTile } from '@/components/ActionTile';
import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Loading } from '@/components/Loading';
import { Screen } from '@/components/Screen';
import { StitchedCard } from '@/components/StitchedCard';
import { useDashboard } from '@/hooks/useDashboard';
import { useLanguage } from '@/hooks/useLanguage';
import type { DashboardSummary } from '@/services/dashboardService';
import { colors, spacing } from '@/theme';
import { formatFullDate } from '@/utils/date';
import { formatMoney } from '@/utils/money';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { ownerName } = useApp();
  const router = useRouter();
  const { summary, failed, reload } = useDashboard();

  return (
    <Screen
      title={ownerName ? t('home.welcomeName', { name: ownerName }) : t('home.welcome')}
      subtitle={formatFullDate(new Date(), language)}
      action={
        <IconButton
          icon="settings"
          label={t('settings.title')}
          onPress={() => router.push('/settings')}
        />
      }
    >
      {failed ? (
        <Card style={styles.gap}>
          <AppText>{t('errors.loadFailed')}</AppText>
          <Button label={t('common.retry')} onPress={() => void reload()} />
        </Card>
      ) : summary ? (
        <Summary summary={summary} />
      ) : (
        <Loading />
      )}

      <AppText variant="heading" accessibilityRole="header" style={styles.section}>
        {t('home.quickActions')}
      </AppText>
      <View style={styles.tiles}>
        <ActionTile
          icon="shopping-basket"
          label={t('actions.addExpense')}
          onPress={() => router.push('/coming-soon?page=addExpense')}
        />
        <ActionTile
          icon="user-plus"
          label={t('actions.addClient')}
          onPress={() => router.push('/coming-soon?page=addClient')}
        />
        <ActionTile
          icon="scissors"
          label={t('actions.addCreation')}
          onPress={() => router.push('/coming-soon?page=addCreation')}
        />
        <ActionTile
          icon="clipboard-list"
          label={t('actions.viewOrders')}
          onPress={() => router.push('/orders')}
        />
      </View>
    </Screen>
  );
}

function Summary({ summary }: { summary: DashboardSummary }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return (
    <>
      <StitchedCard>
        <AppText variant="label" color="beige">
          {t('home.todayExpenses')}
        </AppText>
        <AppText variant="amount" color="white" adjustsFontSizeToFit numberOfLines={1}>
          {formatMoney(summary.todayExpenses, language)}
        </AppText>
        <View style={styles.month}>
          <AppText color="beige" style={styles.flex}>
            {t('home.monthExpenses')}
          </AppText>
          <AppText variant="heading" color="white">
            {formatMoney(summary.monthExpenses, language)}
          </AppText>
        </View>
      </StitchedCard>
      <View style={styles.tiles}>
        <OrderCount icon="spool" count={summary.activeOrders} label={t('home.activeOrders')} />
        <OrderCount icon="package-check" count={summary.readyOrders} label={t('home.readyOrders')} />
      </View>
    </>
  );
}

function OrderCount({ icon, count, label }: { icon: IconName; count: number; label: string }) {
  return (
    <Card style={styles.count}>
      <View style={styles.countRow}>
        <AppText variant="amount" color="burgundy" style={styles.flex}>
          {count}
        </AppText>
        <Icon name={icon} size={28} color="dustyRose" />
      </View>
      <AppText>{label}</AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: spacing.md },
  section: { marginTop: spacing.sm },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  count: { flexGrow: 1, flexBasis: '45%' },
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
});
