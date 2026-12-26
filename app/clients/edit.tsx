import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { DataScreen } from '@/components/DataScreen';
import { FormPhoto, FormText, SaveButton } from '@/components/form';
import { clientSchema } from '@/features/clients/schema';
import type { Client } from '@/features/clients/types';
import { useSaveForm } from '@/hooks/useSaveForm';

export default function EditClientScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = useCallback(async () => (id ? services.clients.get(id) : undefined), [services, id]);
  return (
    <DataScreen title={id ? t('clients.edit') : t('clients.add')} load={load}>
      {(client) => <ClientForm client={client} />}
    </DataScreen>
  );
}

function ClientForm({ client }: { client?: Client }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { services } = useApp();
  const { control, ...form } = useSaveForm(
    clientSchema,
    {
      fullName: client?.fullName ?? '',
      phone: client?.phone ?? '',
      photoPath: client?.photoPath ?? null,
      notes: client?.notes ?? '',
    },
    async (values) => {
      if (client) await services.clients.update(client.id, values);
      // Straight to her page, where the measurements are added next.
      else router.replace(`/clients/${await services.clients.create(values)}`);
    },
    client ? undefined : () => {},
  );
  return (
    <>
      <FormText
        control={control}
        name="fullName"
        label={t('clients.name')}
        autoCapitalize="words"
      />
      <FormText control={control} name="phone" label={t('clients.phone')} inputMode="tel" />
      <FormPhoto control={control} name="photoPath" label={t('photos.one')} />
      <FormText control={control} name="notes" label={t('common.notes')} multiline />
      <SaveButton {...form} />
    </>
  );
}
