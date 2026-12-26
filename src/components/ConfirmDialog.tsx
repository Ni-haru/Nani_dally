import { useTranslation } from 'react-i18next';

import { AppText } from './AppText';
import { Button } from './Button';
import { Sheet } from './Sheet';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  /** Say what will happen ("Yes, delete"), not just "OK". */
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  return (
    <Sheet visible={visible} title={title} onClose={onCancel}>
      <AppText>{message}</AppText>
      <Button label={confirmLabel} onPress={onConfirm} />
      <Button label={t('common.cancel')} variant="secondary" onPress={onCancel} />
    </Sheet>
  );
}
