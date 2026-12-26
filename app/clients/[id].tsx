import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';

import { useApp } from '@/components/AppProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DataScreen } from '@/components/DataScreen';
import { OrderRow } from '@/components/OrderRow';
import { PhotoGallery } from '@/components/PhotoGallery';
import { RecordActions } from '@/components/RecordActions';
import { Row } from '@/components/Row';
import { Fact, Section } from '@/components/Section';
import { useAction } from '@/hooks/useAction';
import { useFormat } from '@/hooks/useFormat';
import { toDayKey } from '@/utils/date';

export default function ClientScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const { services } = useApp();
  const router = useRouter();
  const { run } = useAction();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => {
    const client = await services.clients.get(id);
    if (!client) return null;
    const [sessions, orders] = await Promise.all([
      services.measurements.listForClient(id),
      services.orders.list({ clientId: id }),
    ]);
    return { client, sessions, orders };
  }, [services, id]);

  return (
    <DataScreen title={({ client }) => client.fullName} load={load}>
      {({ client, sessions, orders }) => (
        <>
          <PhotoGallery photos={[client.photoPath]} />
          {client.phone ? (
            <Button
              icon="phone"
              variant="secondary"
              // Keeps the number in order inside Arabic text.
              label={`${t('clients.call')} \u2066${client.phone}\u2069`}
              onPress={() =>
                void run(() => Linking.openURL(`tel:${client.phone?.replace(/[^\d+]/g, '')}`))
              }
            />
          ) : null}
          <Card>
            <Fact
              label={t('clients.since')}
              value={format.date(toDayKey(new Date(client.createdAt)))}
            />
            {client.notes ? <AppText>{client.notes}</AppText> : null}
          </Card>

          <Section title={t('measurements.title')}>
            {sessions[0] ? (
              <Card>
                <AppText variant="caption">
                  {t('measurements.latest', { date: format.date(sessions[0].measuredOn) })}
                </AppText>
                {sessions[0].measurements.map((item) => (
                  <Fact
                    key={item.standardType ?? item.customTypeId}
                    label={format.measurement(item)}
                    value={format.quantity(item.value, item.unit)}
                    detail={item.notes}
                  />
                ))}
              </Card>
            ) : (
              <AppText>{t('measurements.none')}</AppText>
            )}
            <Button
              icon="ruler"
              label={t('measurements.add')}
              onPress={() => router.push(`/clients/measure?clientId=${id}`)}
            />
            {sessions.length > 1 ? (
              <Button
                icon="git-compare"
                variant="secondary"
                label={t('measurements.compare')}
                onPress={() => router.push(`/clients/compare?clientId=${id}`)}
              />
            ) : null}
            {sessions.map((session) => (
              <Row
                key={session.id}
                icon="ruler"
                title={format.date(session.measuredOn)}
                detail={session.notes}
                onPress={() =>
                  router.push(`/clients/measure?clientId=${id}&sessionId=${session.id}`)
                }
              />
            ))}
          </Section>

          <Section title={t('orders.title')}>
            {orders.length === 0 ? <AppText>{t('orders.emptyTitle')}</AppText> : null}
            {orders.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
            <Button
              icon="plus"
              variant="secondary"
              label={t('orders.add')}
              onPress={() => router.push(`/orders/edit?clientId=${id}`)}
            />
          </Section>

          <RecordActions
            editLabel={t('clients.edit')}
            editHref={`/clients/edit?id=${id}`}
            deleteLabel={t('clients.delete')}
            deleteText={t('clients.deleteText')}
            onDelete={() => services.clients.remove(id)}
          />
        </>
      )}
    </DataScreen>
  );
}
