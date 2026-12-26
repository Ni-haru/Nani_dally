import { Redirect } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DateField } from '@/components/DateField';
import { Loading } from '@/components/Loading';
import { Screen } from '@/components/Screen';
import { SearchBar } from '@/components/SearchBar';
import { useToast } from '@/components/Toast';
import { toDayKey } from '@/utils/date';

/**
 * Development only: tries the shared components that no page uses yet, in every
 * language and direction. It is not reachable in the installed app.
 */
export default function ComponentsScreen() {
  const { t } = useTranslation();
  const showToast = useToast();
  const [query, setQuery] = useState('');
  const [day, setDay] = useState(() => toDayKey(new Date()));
  const [confirming, setConfirming] = useState(false);

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <Screen title={t('settings.components')} showBack>
      <SearchBar value={query} onChangeText={setQuery} placeholder={t('demo.search')} />
      <DateField label={t('common.chooseDate')} value={day} onChange={setDay} />
      <Card>
        <AppText>{t('expenses.emptyText')}</AppText>
      </Card>
      <Button icon="plus" label={t('common.add')} onPress={() => showToast(t('common.saved'))} />
      <Button
        variant="secondary"
        icon="trash-2"
        label={t('demo.confirmTitle')}
        onPress={() => setConfirming(true)}
      />
      <Loading />
      <ConfirmDialog
        visible={confirming}
        title={t('demo.confirmTitle')}
        message={t('demo.confirmText')}
        confirmLabel={t('demo.confirm')}
        onConfirm={() => {
          setConfirming(false);
          showToast(t('common.saved'));
        }}
        onCancel={() => setConfirming(false)}
      />
    </Screen>
  );
}
