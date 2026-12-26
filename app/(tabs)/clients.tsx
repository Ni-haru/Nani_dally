import { useTranslation } from 'react-i18next';

import { AddButton } from '@/components/AddButton';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export default function ClientsScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Screen title={t('clients.title')}>
        <EmptyState icon="users" title={t('clients.emptyTitle')} text={t('clients.emptyText')} />
      </Screen>
      <AddButton />
    </>
  );
}
