import { useTranslation } from 'react-i18next';

import { AddButton } from '@/components/AddButton';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export default function ExpensesScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Screen title={t('expenses.title')}>
        <EmptyState icon="wallet" title={t('expenses.emptyTitle')} text={t('expenses.emptyText')} />
      </Screen>
      <AddButton />
    </>
  );
}
