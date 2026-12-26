import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export default function ReportsScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('reports.title')}>
      <EmptyState icon="chart-pie" title={t('reports.emptyTitle')} text={t('reports.emptyText')} />
    </Screen>
  );
}
