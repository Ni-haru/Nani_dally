import { useRouter, type Href } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { DeleteButton } from './DeleteButton';
import { Section } from './Section';

interface RecordActionsProps {
  editLabel: string;
  editHref: Href;
  deleteLabel: string;
  deleteText: string;
  onDelete: () => Promise<void>;
}

/** The end of a detail page: change it, delete it, or something of its own. */
export function RecordActions({
  editLabel,
  editHref,
  deleteLabel,
  deleteText,
  onDelete,
  children,
}: PropsWithChildren<RecordActionsProps>) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Section title={t('common.more')}>
      {children}
      <Button
        icon="pencil"
        variant="secondary"
        label={editLabel}
        onPress={() => router.push(editHref)}
      />
      <DeleteButton
        label={deleteLabel}
        message={deleteText}
        onDelete={onDelete}
        onDeleted={() => router.back()}
      />
    </Section>
  );
}
