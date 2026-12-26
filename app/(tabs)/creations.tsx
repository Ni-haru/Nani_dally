import { useTranslation } from 'react-i18next';

import { AddButton } from '@/components/AddButton';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export default function CreationsScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Screen title={t('creations.title')}>
        <EmptyState icon="shirt" title={t('creations.emptyTitle')} text={t('creations.emptyText')} />
      </Screen>
      <AddButton />
    </>
  );
}
