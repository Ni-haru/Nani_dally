import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { DataScreen } from '@/components/DataScreen';
import { FormChips, FormDate, FormPhotos, FormText, SaveButton } from '@/components/form';
import { takePriceDraft } from '@/features/creations/priceDraft';
import { PriceEditor } from '@/features/creations/PriceEditor';
import { creationSchema, emptyPrice, type PriceForm } from '@/features/creations/schema';
import { creationStatuses, type Creation, type PriceInput } from '@/features/creations/types';
import { useSaveForm } from '@/hooks/useSaveForm';
import { toDayKey } from '@/utils/date';

export default function EditCreationScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = useCallback(
    async () => (id ? services.creations.get(id) : undefined),
    [services, id],
  );
  return (
    <DataScreen title={id ? t('creations.edit') : t('creations.add')} load={load}>
      {(creation) => <CreationForm creation={creation} />}
    </DataScreen>
  );
}

/** Costs that were left empty are saved as 0, and are shown as empty again. */
const savedPrice = (creation: Creation): PriceForm => ({
  ...creation,
  laborMinor: creation.laborMinor || null,
  discountMinor: creation.discountMinor || null,
  deliveryMinor: creation.deliveryMinor || null,
});

function CreationForm({ creation }: { creation?: Creation }) {
  const { t } = useTranslation();
  const { services } = useApp();
  const today = toDayKey(new Date());
  const [price] = useState(() =>
    creation ? savedPrice(creation) : (takePriceDraft() ?? emptyPrice),
  );
  const form = useSaveForm(
    creationSchema,
    {
      ...price,
      name: creation?.name ?? '',
      description: creation?.description ?? '',
      createdOn: creation?.createdOn ?? today,
      status: creation?.status ?? 'in_progress',
      soldOn: creation?.soldOn ?? today,
      notes: creation?.notes ?? '',
      photos: creation?.photos ?? [],
    },
    (values) =>
      creation ? services.creations.update(creation.id, values) : services.creations.create(values),
  );
  const { control } = form;
  const status = useWatch({ control, name: 'status' });

  return (
    <>
      <FormPhotos control={control} name="photos" label={t('photos.many')} multiple />
      <FormText control={control} name="name" label={t('creations.name')} />
      <FormText
        control={control}
        name="description"
        label={t('creations.description')}
        hint={t('creations.descriptionHint')}
        multiline
      />
      <AppText variant="heading">{t('creations.status')}</AppText>
      <FormChips
        control={control}
        name="status"
        label={t('creations.status')}
        options={creationStatuses.map((value) => ({ value, label: t(`status.${value}`) }))}
      />
      {status === 'sold' ? (
        <FormDate control={control} name="soldOn" label={t('creations.soldOn')} />
      ) : null}
      <FormDate control={control} name="createdOn" label={t('creations.createdOn')} />
      {/* The price is one part of this form, and the editor only touches that part. */}
      <PriceEditor {...(form as unknown as UseFormReturn<PriceForm, unknown, PriceInput>)} />
      <FormText
        control={control}
        name="notes"
        label={t('common.notes')}
        hint={t('creations.notesHint')}
        multiline
      />
      {Object.keys(form.formState.errors).length > 0 ? (
        <AppText color="burgundy" accessibilityRole="alert">
          {t('errors.checkForm')}
        </AppText>
      ) : null}
      <SaveButton {...form} />
    </>
  );
}
