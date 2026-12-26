import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { DataScreen } from '@/components/DataScreen';
import { DateField } from '@/components/DateField';
import {
  FormDate,
  FormMoney,
  FormPhotos,
  FormSelect,
  FormText,
  SaveButton,
} from '@/components/form';
import type { Client } from '@/features/clients/types';
import type { CreationSummary } from '@/features/creations/types';
import { orderSchema } from '@/features/orders/schema';
import type { Order } from '@/features/orders/types';
import { useFormat } from '@/hooks/useFormat';
import { useLoad } from '@/hooks/useLoad';
import { useSaveForm } from '@/hooks/useSaveForm';
import { toDayKey } from '@/utils/date';

interface OrderFormProps {
  order: Order | null;
  clients: Client[];
  creations: CreationSummary[];
  /** Filled in when she came from a client or a creation. */
  clientId?: string;
  creationId?: string;
}

export default function EditOrderScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { services } = useApp();
  const { id, ...from } = useLocalSearchParams<{
    id?: string;
    clientId?: string;
    creationId?: string;
  }>();
  const load = useCallback(async () => {
    const [order, clients, creations] = await Promise.all([
      id ? services.orders.get(id) : null,
      services.clients.list(),
      services.creations.list(),
    ]);
    return id && !order ? null : { order, clients, creations };
  }, [services, id]);
  return (
    <DataScreen title={id ? t('orders.edit') : t('orders.add')} load={load}>
      {(data) =>
        data.clients.length > 0 ? (
          <OrderForm {...data} clientId={from.clientId} creationId={from.creationId} />
        ) : (
          <>
            <AppText>{t('orders.needClient')}</AppText>
            <Button
              icon="user-plus"
              label={t('clients.add')}
              onPress={() => router.push('/clients/edit')}
            />
          </>
        )
      }
    </DataScreen>
  );
}

function OrderForm({ order, clients, creations, clientId, creationId }: OrderFormProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const today = toDayKey(new Date());
  const priceOf = (id: string | null | undefined) =>
    creations.find((creation) => creation.id === id)?.priceMinor ?? null;

  const { control, setValue, getValues, ...form } = useSaveForm(
    orderSchema,
    {
      clientId: order?.clientId ?? clientId ?? null,
      creationId: order?.creationId ?? creationId ?? null,
      description: order?.description ?? '',
      photos: order?.photos ?? [],
      measurementSessionId: order?.measurementSessionId ?? null,
      agreedPriceMinor: order?.agreedPriceMinor ?? priceOf(creationId),
      depositMinor: null,
      orderedOn: order?.orderedOn ?? today,
      dueOn: order?.dueOn ?? null,
      status: order?.status ?? 'pending',
      notes: order?.notes ?? '',
    },
    ({ depositMinor, ...draft }) => {
      if (order) return services.orders.update(order.id, draft, today);
      const deposit = depositMinor
        ? { amountMinor: depositMinor, paidOn: draft.orderedOn, notes: null }
        : null;
      return services.orders.create(draft, deposit, today);
    },
  );
  const chosenClient = useWatch({ control, name: 'clientId' });
  const sessions = useLoad(
    useCallback(
      async () => (chosenClient ? services.measurements.listForClient(chosenClient) : []),
      [services, chosenClient],
    ),
  );

  return (
    <>
      <FormSelect
        control={control}
        name="clientId"
        icon="user"
        label={t('orders.client')}
        placeholder={t('common.choose')}
        options={clients.map(({ id, fullName, phone }) => ({ id, title: fullName, detail: phone }))}
        // Measurements belong to one client only.
        onChanged={() => setValue('measurementSessionId', null)}
      />
      {creations.length > 0 ? (
        <FormSelect
          control={control}
          name="creationId"
          icon="shirt"
          label={t('orders.creation')}
          placeholder={t('orders.customDesign')}
          emptyOption={t('orders.customDesign')}
          options={creations.map(({ id, name, priceMinor }) => ({
            id,
            title: name,
            detail: priceMinor === null ? null : format.money(priceMinor),
          }))}
          onChanged={(id) => {
            if (getValues('agreedPriceMinor') === null && priceOf(id) !== null) {
              setValue('agreedPriceMinor', priceOf(id), { shouldValidate: true });
            }
          }}
        />
      ) : null}
      <FormText
        control={control}
        name="description"
        label={t('orders.description')}
        hint={t('orders.descriptionHint')}
        multiline
      />
      <FormPhotos control={control} name="photos" label={t('orders.photos')} multiple />
      {sessions.status === 'ready' && sessions.data.length > 0 ? (
        <FormSelect
          control={control}
          name="measurementSessionId"
          icon="ruler"
          label={t('orders.measurements')}
          placeholder={t('common.choose')}
          emptyOption={t('common.none')}
          options={sessions.data.map(({ id, measuredOn, notes }) => ({
            id,
            title: format.date(measuredOn),
            detail: notes,
          }))}
        />
      ) : null}
      <FormMoney control={control} name="agreedPriceMinor" label={t('orders.agreedPrice')} />
      {order ? null : (
        <FormMoney
          control={control}
          name="depositMinor"
          label={t('orders.deposit')}
          hint={t('orders.depositHint')}
        />
      )}
      <FormDate control={control} name="orderedOn" label={t('orders.orderedOn')} />
      <Controller
        control={control}
        name="dueOn"
        render={({ field }) =>
          field.value ? (
            <DateField label={t('orders.dueOn')} value={field.value} onChange={field.onChange} />
          ) : (
            <Button
              icon="calendar"
              variant="secondary"
              label={t('orders.addDueDate')}
              onPress={() => {
                const date = new Date();
                date.setDate(date.getDate() + 7);
                field.onChange(toDayKey(date));
              }}
            />
          )
        }
      />
      <FormText control={control} name="notes" label={t('common.notes')} multiline />
      <SaveButton {...form} />
    </>
  );
}
