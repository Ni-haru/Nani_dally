import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { Button } from './Button';
import { Sheet } from './Sheet';

/** The floating button on the tab pages, for adding anything from anywhere. */
export function AddButton() {
  const { t } = useTranslation();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const go = (href: Href) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <View style={styles.position} pointerEvents="box-none">
        <Button icon="plus" label={t('common.add')} onPress={() => setOpen(true)} />
      </View>
      <Sheet visible={open} title={t('common.add')} onClose={() => setOpen(false)}>
        <Button
          icon="shopping-basket"
          variant="secondary"
          label={t('actions.addExpense')}
          onPress={() => go('/coming-soon?page=addExpense')}
        />
        <Button
          icon="user-plus"
          variant="secondary"
          label={t('actions.addClient')}
          onPress={() => go('/coming-soon?page=addClient')}
        />
        <Button
          icon="scissors"
          variant="secondary"
          label={t('actions.addCreation')}
          onPress={() => go('/coming-soon?page=addCreation')}
        />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  position: { position: 'absolute', end: spacing.lg, bottom: spacing.lg },
});
