import { getDocumentAsync } from 'expo-document-picker';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { Fact, Section } from '@/components/Section';
import { Sheet } from '@/components/Sheet';
import { useToast } from '@/components/Toast';
import { useAction } from '@/hooks/useAction';
import { useFormat } from '@/hooks/useFormat';
import { useLoad } from '@/hooks/useLoad';
import { BackupError, type PreparedRestore } from '@/services/backupService';
import { canSaveToFolder, saveToFolder, shareFile } from '@/storage/sharing';
import { toDayKey } from '@/utils/date';

const ZIP = 'application/zip';

export default function DataScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const { services, reloadSettings } = useApp();
  const showToast = useToast();
  const saving = useAction();
  const restoring = useAction();
  const [prepared, setPrepared] = useState<PreparedRestore | null>(null);
  const last = useLoad(useCallback(() => services.settings.lastBackupOn(), [services]));
  const lastBackupOn = last.status === 'ready' ? last.data : null;

  const backUp = (destination: 'share' | 'folder') =>
    saving.run(async () => {
      const now = new Date();
      const { uri, fileName } = await services.backup.create(now);
      if (destination === 'share') await shareFile(uri, ZIP, fileName);
      else if (!(await saveToFolder(uri, ZIP, fileName))) return;
      await services.settings.saveLastBackupOn(toDayKey(now));
      if (last.status === 'ready') last.reload();
      if (destination === 'folder') showToast(t('backup.savedToFolder'));
    });

  const chooseFile = () =>
    restoring.run(async () => {
      // Some apps give a ZIP another type, so any file can be picked and is then checked.
      const picked = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (picked.canceled) return;
      try {
        setPrepared(await services.backup.prepareRestore(picked.assets[0].uri));
      } catch (error) {
        if (!(error instanceof BackupError)) throw error;
        console.warn('Backup refused', error.problem);
        showToast(t(`backup.${error.problem}`), 'error');
      }
    });

  const cancel = () => {
    void prepared?.cancel();
    setPrepared(null);
  };
  const restore = async () => {
    if (!prepared) return;
    const done = await restoring.run(async () => {
      await prepared.restore();
      await reloadSettings();
    }, t('backup.restored'));
    if (done && last.status === 'ready') last.reload();
    setPrepared(null);
  };

  return (
    <Screen title={t('backup.title')} showBack>
      <AppText>{t('backup.intro')}</AppText>
      <Section title={t('backup.make')}>
        <Card>
          <Fact
            label={t('backup.lastLabel')}
            value={lastBackupOn ? format.date(lastBackupOn) : t('backup.never')}
          />
        </Card>
        <Button
          icon="share-2"
          label={t('backup.share')}
          busy={saving.busy}
          onPress={() => void backUp('share')}
        />
        {canSaveToFolder ? (
          <Button
            icon="folder-down"
            variant="secondary"
            label={t('backup.saveToFolder')}
            busy={saving.busy}
            onPress={() => void backUp('folder')}
          />
        ) : null}
        <AppText variant="caption">{t('backup.private')}</AppText>
      </Section>

      <Section title={t('backup.restoreTitle')}>
        <AppText>{t('backup.restoreText')}</AppText>
        <Button
          icon="archive-restore"
          variant="secondary"
          label={t('backup.chooseFile')}
          busy={restoring.busy}
          onPress={() => void chooseFile()}
        />
      </Section>

      <Section title={t('backup.newPhone')}>
        <AppText>{t('backup.newPhoneText')}</AppText>
      </Section>

      <Sheet visible={prepared !== null} title={t('backup.confirmTitle')} onClose={cancel}>
        {prepared ? (
          <>
            <Card>
              <AppText variant="heading">{format.fullDate(toDayKey(prepared.createdAt))}</AppText>
              <Fact label={t('clients.title')} value={String(prepared.clients)} />
              <Fact label={t('orders.title')} value={String(prepared.orders)} />
              <Fact label={t('creations.title')} value={String(prepared.creations)} />
              <Fact label={t('expenses.title')} value={String(prepared.expenses)} />
              <Fact label={t('photos.many')} value={String(prepared.photos)} />
            </Card>
            <AppText>{t('backup.confirmText')}</AppText>
            <Button
              label={t('backup.confirm')}
              busy={restoring.busy}
              onPress={() => void restore()}
            />
            <Button variant="secondary" label={t('common.cancel')} onPress={cancel} />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
