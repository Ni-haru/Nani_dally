import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

const pages = ['addExpense', 'addClient', 'addCreation'] as const;

/** Stands in for forms that later phases will build. Remove it with the last one. */
export default function ComingSoonScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ page?: string }>();
  const page = pages.find((name) => name === params.page);
  return (
    <Screen title={page ? t(`actions.${page}`) : t('comingSoon.title')} showBack>
      <EmptyState icon="spool" title={t('comingSoon.title')} text={t('comingSoon.text')} />
    </Screen>
  );
}
