import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAction } from '@/hooks/useAction';

import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';

interface DeleteButtonProps {
  label: string;
  /** What will be lost. */
  message: string;
  onDelete: () => Promise<void>;
  onDeleted: () => void;
}

/** Always asks before deleting. */
export function DeleteButton({ label, message, onDelete, onDeleted }: DeleteButtonProps) {
  const { t } = useTranslation();
  const { run, busy } = useAction();
  const [asking, setAsking] = useState(false);
  const confirm = async () => {
    setAsking(false);
    if (await run(onDelete, t('common.deleted'))) onDeleted();
  };
  return (
    <>
      <Button
        variant="secondary"
        icon="trash-2"
        label={label}
        busy={busy}
        onPress={() => setAsking(true)}
      />
      <ConfirmDialog
        visible={asking}
        title={label}
        message={message}
        confirmLabel={t('common.confirmDelete')}
        onConfirm={() => void confirm()}
        onCancel={() => setAsking(false)}
      />
    </>
  );
}
