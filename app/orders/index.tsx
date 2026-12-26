import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export default function OrdersScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('orders.title')} showBack>
      <EmptyState icon="clipboard-list" title={t('orders.emptyTitle')} text={t('orders.emptyText')} />
    </Screen>
  );
}
