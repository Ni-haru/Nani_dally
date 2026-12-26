import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AmountFact } from '@/components/Amount';
import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chips } from '@/components/Chips';
import { DataScreen } from '@/components/DataScreen';
import { DeleteButton } from '@/components/DeleteButton';
import { FormDate, FormMoney, FormText, SaveButton } from '@/components/form';
import { PhotoGallery } from '@/components/PhotoGallery';
import { RecordActions } from '@/components/RecordActions';
import { Row } from '@/components/Row';
import { Divider, Fact, Section } from '@/components/Section';
import { Sheet } from '@/components/Sheet';
import { isFullyPaid, isLate, remainingBalance } from '@/features/orders/balance';
import { paymentSchema } from '@/features/orders/schema';
import { orderStatuses, type Order, type Payment } from '@/features/orders/types';
import { useAction } from '@/hooks/useAction';
import { useFormat } from '@/hooks/useFormat';
import { useSaveForm } from '@/hooks/useSaveForm';
import { toDayKey } from '@/utils/date';

export default function OrderScreen() {
  const { t } = useTranslation();
  const { services } = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => services.orders.get(id), [services, id]);
  return (
    <DataScreen title={({ reference }) => t('orders.one', { reference })} load={load}>
      {(order, reload) => <OrderDetails order={order} reload={reload} />}
    </DataScreen>
  );
}

function OrderDetails({ order, reload }: { order: Order; reload: () => void }) {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const router = useRouter();
  const { run } = useAction();
  const [paying, setPaying] = useState(false);
  const [opened, setOpened] = useState<Payment | null>(null);
  const remaining = remainingBalance(order);
  const today = toDayKey(new Date());

  return (
    <>
      <Row
        icon="user"
        title={order.clientName}
        detail={t('orders.openClient')}
        onPress={() => router.push(`/clients/${order.clientId}`)}
      />
      <Section title={t('orders.status')}>
        <Chips
          label={t('orders.status')}
          value={order.status}
          options={orderStatuses.map((value) => ({ value, label: t(`status.${value}`) }))}
          onChange={(status) =>
            void run(async () => {
              await services.orders.setStatus(order.id, status, today);
              reload();
            }, t('common.saved'))
          }
        />
      </Section>

      <Section title={t('payments.title')}>
        <Card>
          <AmountFact label={t('orders.agreedPrice')} amount={order.agreedPriceMinor} />
          <AmountFact label={t('payments.received')} amount={order.paidMinor} />
          <Divider />
          {isFullyPaid(order) ? (
            <AppText variant="heading" color="burgundy">
              {t('orders.paid')}
            </AppText>
          ) : (
            <AmountFact strong label={t('orders.remaining')} amount={remaining} />
          )}
        </Card>
        {order.payments.map((payment) => (
          <Row
            key={payment.id}
            icon="hand-coins"
            title={payment.kind === 'deposit' ? t('payments.deposit') : t('payments.payment')}
            detail={format.date(payment.paidOn)}
            value={format.money(payment.amountMinor)}
            valueDetail={format.ryal(payment.amountMinor)}
            onPress={() => setOpened(payment)}
          />
        ))}
        {remaining > 0 && order.status !== 'cancelled' ? (
          <Button icon="hand-coins" label={t('payments.add')} onPress={() => setPaying(true)} />
        ) : null}
      </Section>

      <Section title={t('orders.details')}>
        <Card>
          {order.creationName ? (
            <Fact label={t('orders.creation')} value={order.creationName} />
          ) : null}
          {order.description ? <AppText>{order.description}</AppText> : null}
          <Fact label={t('orders.orderedOn')} value={format.date(order.orderedOn)} />
          {order.dueOn ? (
            <Fact
              label={t('orders.dueOn')}
              value={format.date(order.dueOn)}
              detail={isLate(order, today) ? t('orders.isLate') : null}
            />
          ) : null}
          {order.deliveredOn ? (
            <Fact label={t('orders.deliveredOn')} value={format.date(order.deliveredOn)} />
          ) : null}
          {order.notes ? <AppText>{order.notes}</AppText> : null}
        </Card>
        {order.creationId ? (
          <Row
            icon="shirt"
            title={order.creationName ?? ''}
            detail={t('orders.openCreation')}
            onPress={() => router.push(`/creations/${order.creationId}`)}
          />
        ) : null}
        {order.measurementSessionId ? (
          <Row
            icon="ruler"
            title={t('orders.measurements')}
            onPress={() =>
              router.push(
                `/clients/measure?clientId=${order.clientId}&sessionId=${order.measurementSessionId}`,
              )
            }
          />
        ) : null}
        <PhotoGallery photos={order.photos} />
      </Section>

      <RecordActions
        editLabel={t('orders.edit')}
        editHref={`/orders/edit?id=${order.id}`}
        deleteLabel={t('orders.delete')}
        deleteText={t('orders.deleteText')}
        onDelete={() => services.orders.remove(order.id)}
      />

      <Sheet visible={paying} title={t('payments.add')} onClose={() => setPaying(false)}>
        <PaymentForm
          order={order}
          onSaved={() => {
            setPaying(false);
            reload();
          }}
        />
      </Sheet>
      <Sheet
        visible={opened !== null}
        title={t('payments.payment')}
        onClose={() => setOpened(null)}
      >
        {opened ? (
          <>
            <AmountFact strong label={format.date(opened.paidOn)} amount={opened.amountMinor} />
            {opened.notes ? <AppText>{opened.notes}</AppText> : null}
            <DeleteButton
              label={t('payments.delete')}
              message={t('payments.deleteText')}
              onDelete={() => services.orders.removePayment(opened.id)}
              onDeleted={() => {
                setOpened(null);
                reload();
              }}
            />
          </>
        ) : null}
      </Sheet>
    </>
  );
}

function PaymentForm({ order, onSaved }: { order: Order; onSaved: () => void }) {
  const { t } = useTranslation();
  const { money } = useFormat();
  const { services } = useApp();
  const { control, setValue, ...form } = useSaveForm(
    paymentSchema,
    { amountMinor: null, paidOn: toDayKey(new Date()), notes: '' },
    (payment) => services.orders.addPayment(order.id, payment),
    onSaved,
  );
  const remaining = remainingBalance(order);
  return (
    <>
      <FormMoney control={control} name="amountMinor" label={t('payments.amount')} />
      <Button
        variant="secondary"
        label={`${t('payments.all')} (${money(remaining)})`}
        onPress={() => setValue('amountMinor', remaining, { shouldValidate: true })}
      />
      <FormDate control={control} name="paidOn" label={t('common.date')} />
      <FormText control={control} name="notes" label={t('common.notes')} />
      <SaveButton {...form} />
    </>
  );
}
